import test from "node:test";
import assert from "node:assert/strict";
import { createPurchasesService } from "../src/services/purchasesService.js";
import { createInventoryService } from "../src/services/inventoryService.js";
import { createProcurementRepository } from "../src/repositories/procurementRepository.js";
import { HttpError } from "../src/utils/errors.js";
import { createPurchasesRouter } from "../src/routes/purchases.js";
import { createInventoryRouter } from "../src/routes/inventory.js";
import { createPurchasesController } from "../src/controllers/purchasesController.js";
import { createInventoryController } from "../src/controllers/inventoryController.js";
import express from "express";
import { once } from "node:events";

const admin = "Admin Operasional";
const warehouse = { id: "usr-wh", name: "Petugas Gudang", role: "Staf Gudang" };
const product = { id: "prd-50", name: "LPG 50 kg", buyPrice: 950000, archived: 0 };
function purchase(status = "confirmed", arrivedQuantity = 0) {
  return { id: "pur-1", number: "PO-SKC-0263", status, supplierId: "sup-lpg", supplierName: "PT Gas", total: 4500000, lines: [{ id: "pol-1", productId: "prd-50", productName: "LPG 50 kg", quantity: 45, unitCost: 100000, arrivedQuantity, saleableReceivedQuantity: arrivedQuantity }] };
}
function txFor(current, { dependencies = false, stock = 18 } = {}) {
  const state = { writes: [], created: null };
  return { ...state, get writes() { return state.writes; }, get created() { return state.created; }, tx: {
    lockPurchase: async () => current,
    lockSupplier: async () => ({ id: "sup-lpg", name: "PT Gas", archived: 0 }),
    lockProducts: async () => [product],
    allocatePurchaseNumber: async () => "PO-SKC-0263",
    insertPurchase: async (row) => { state.writes.push(["create",row]); state.created = { ...row, status:"draft", paid:0, lines:row.lines.map((line)=>({...line,arrivedQuantity:0,saleableReceivedQuantity:0})) }; },
    replaceDraft: async (id,row) => state.writes.push(["update",id,row]),
    setPurchaseStatus: async (id,status) => state.writes.push(["status",id,status]),
    hasPurchaseDependencies: async () => dependencies,
    insertReceipt: async (row) => state.writes.push(["receipt",row]),
    stock: async () => stock,
    insertAdjustment: async (row) => state.writes.push(["adjustment",row]),
  } };
}
function repoMock(current, options) {
  const state = txFor(current,options); return { ...state, repository: { transaction: (work) => work(state.tx), getPurchase: async () => state.created ?? current, ...options?.repository } };
}

test("purchase draft validates active references, total, duplicate lines, and role; numbering and snapshots are preserved", async () => {
  const state = repoMock(null); const service = createPurchasesService(state.repository);
  const input = { supplierId: "sup-lpg", date: "2026-11-02", lines: [{ productId: "prd-50", quantity: 45, unitPrice: 100000 }] };
  const result = await service.create(admin,input);
  assert.equal(result.id,state.writes[0][1].id); assert.equal(result.status,"draft");
  assert.equal(state.writes[0][0],"create"); assert.equal(state.writes[0][1].number,"PO-SKC-0263"); assert.equal(state.writes[0][1].total,4500000);
  assert.deepEqual(state.writes[0][1].lines.map(({ productId,productName,unitCost,quantity }) => ({productId,productName,unitCost,quantity})),[{productId:"prd-50",productName:"LPG 50 kg",unitCost:100000,quantity:45}]);
  await assert.rejects(service.create("Staf Gudang",input),(e) => e.status===403);
  await assert.rejects(service.create(admin,{...input,lines:[...input.lines,{...input.lines[0],productId:" prd-50 "}]}),(e) => e.code==="DUPLICATE_PRODUCT");
  await assert.rejects(service.create(admin,{...input,date:"2026-02-30"}),(e) => e.code==="VALIDATION_ERROR");
});

test("only draft purchase can be edited/confirmed; cancellation respects receipt and payment dependencies", async () => {
  const draftState = repoMock(purchase("draft")); const draftService = createPurchasesService(draftState.repository);
  const draftInput = { supplierId:"sup-lpg", date:"2026-11-03", lines:[{productId:"prd-50",quantity:2,unitPrice:100000}] };
  await draftService.update(admin,"pur-1",draftInput); assert.equal(draftState.writes[0][0],"update");
  await draftService.confirm(admin,"pur-1"); assert.deepEqual(draftState.writes[1],["status","pur-1","confirmed"]);
  const confirmed = createPurchasesService(repoMock(purchase("confirmed")).repository);
  await assert.rejects(confirmed.confirm(admin,"pur-1"),(e) => e.code==="INVALID_STATE");
  const dependent = createPurchasesService(repoMock(purchase("confirmed"),{dependencies:true}).repository);
  await assert.rejects(dependent.cancel(admin,"pur-1"),(e) => e.code==="PURCHASE_HAS_DEPENDENCIES");
  const cancellableState=repoMock(purchase("confirmed")); await createPurchasesService(cancellableState.repository).cancel(admin,"pur-1");
  assert.deepEqual(cancellableState.writes[0],["status","pur-1","cancelled"]);
});

test("receipt converts 45 arrived minus 2 damaged to 43 ledger units and snapshots the authenticated receiver", async () => {
  const state = repoMock(purchase()); const service = createInventoryService(state.repository);
  const result = await service.receive(warehouse.role,warehouse,"pur-1",{date:"2026-11-04",items:[{purchaseItemId:"pol-1",arrivedQuantity:45,damagedQuantity:2,note:"Dua tabung bocor"}]});
  const receipt = state.writes[0][1]; assert.equal(receipt.arrivedQuantity,45); assert.equal(receipt.damagedQuantity,2); assert.equal(receipt.saleableQuantity,43);
  assert.equal(receipt.receiverId,warehouse.id); assert.equal(receipt.receiverName,warehouse.name); assert.equal(receipt.date,"2026-11-04"); assert.equal(result.receiptIds[0],receipt.id);
});

test("receipt rejects over-receipt, missing damage note, wrong purchase item and non-warehouse actor", async () => {
  const service = createInventoryService(repoMock(purchase("confirmed",40)).repository);
  const base={date:"2026-11-04",items:[{purchaseItemId:"pol-1",arrivedQuantity:6,damagedQuantity:0}]};
  await assert.rejects(service.receive(warehouse.role,warehouse,"pur-1",base),(e) => e.code==="OVER_RECEIPT");
  await assert.rejects(service.receive(warehouse.role,warehouse,"pur-1",{...base,items:[{purchaseItemId:"pol-1",arrivedQuantity:1,damagedQuantity:1}]}),(e) => e.code==="DAMAGE_NOTE_REQUIRED");
  await assert.rejects(service.receive(warehouse.role,warehouse,"pur-1",{...base,items:[{purchaseItemId:"foreign",arrivedQuantity:1,damagedQuantity:0}]}),(e) => e.code==="INVALID_PURCHASE_ITEM");
  await assert.rejects(service.receive(admin,{...warehouse,role:admin},"pur-1",base),(e) => e.status===403);
});

test("inventory adjustment prevents negative stock and enforces role and reason", async () => {
  const state=repoMock(null,{stock:18}); const service=createInventoryService(state.repository);
  const entry=await service.adjust("Staf Gudang",{productId:"prd-50",date:"2026-11-05",quantity:-18,reason:"Koreksi hitung fisik"});
  assert.equal(entry.type,"adjustment"); assert.equal(state.writes[0][1].quantity,-18);
  await assert.rejects(service.adjust("Staf Gudang",{productId:"prd-50",date:"2026-11-05",quantity:-19,reason:"Koreksi hitung fisik"}),(e) => e.code==="NEGATIVE_STOCK");
  await assert.rejects(service.adjust("Staf Keuangan",{productId:"prd-50",date:"2026-11-05",quantity:1,reason:"Hitung fisik"}),(e) => e.status===403);
  await assert.rejects(service.adjust("Admin Utama",{productId:"prd-50",date:"2026-11-05",quantity:1,reason:"  "}),(e) => e.code==="VALIDATION_ERROR");
});

test("inventory list and purchase query use values as parameters and return pagination meta", async () => {
  const queryRepo={ listPurchases:async (f)=>({rows:[{id:"pur-1"}],total:3}), inventorySummary:async()=>[{productId:"prd-50",stock:18,minimum:20,lowStock:true}], listMovements:async(f)=>({rows:[],total:0}), stockCard:async()=>({product:{id:"prd-50",stock:18},movements:[],total:0}) };
  const purchases=createPurchasesService(queryRepo); const listed=await purchases.list("Pimpinan",{page:"2",limit:"1",search:"%_' OR 1=1",sortBy:"date"});
  assert.equal(listed.meta.totalPages,3); assert.equal(listed.data[0].id,"pur-1");
  await assert.rejects(purchases.list("Pimpinan",{sortBy:"date DESC; DROP TABLE purchases"}),(e)=>e.status===400);
  const inventory=createInventoryService(queryRepo); assert.equal((await inventory.summary("Staf Gudang"))[0].stock,18);
  await assert.rejects(inventory.movements("Staf Keuangan",{}),(e)=>e.status===403);
  await assert.rejects(inventory.movements("Staf Gudang",{type:"x' OR 1=1 --"}),(e)=>e.status===400);
});

test("transaction wrapper commits success and rolls back failures", async () => {
  const log=[]; const conn={beginTransaction:async()=>log.push("begin"),commit:async()=>log.push("commit"),rollback:async()=>log.push("rollback"),release:()=>log.push("release"),execute:async()=>[[]]};
  const repository=createProcurementRepository({getConnection:async()=>conn});
  await repository.transaction(async()=>"ok"); assert.deepEqual(log,["begin","commit","release"]);
  log.length=0; await assert.rejects(repository.transaction(async()=>{throw new Error("fail");}),/fail/); assert.deepEqual(log,["begin","rollback","release"]);
});

test("repository purchase list binds filters/limit and maps SQL decimal/date fields", async()=>{
  const calls=[]; const pool={execute:async(sql,params)=>{calls.push({sql,params}); if(sql.startsWith("SELECT COUNT"))return [[{total:"1"}]]; if(sql.includes("AS number"))return [[{id:"pur-1",number:"PO-SKC-0263",supplierId:"sup-lpg",supplierName:"PT Gas",date:"2026-11-02",status:"confirmed",total:"4500000.00",paid:"500000.00"}]]; return [[{id:"pol-1",purchaseId:"pur-1",productId:"prd-50",productName:"LPG 50 kg",quantity:"45.000",unitCost:"100000.00",arrivedQuantity:"10.000",saleableReceivedQuantity:"9.000"}]];}};
  const result=await createProcurementRepository(pool).listPurchases({page:2,limit:1,status:"confirmed",search:"%' OR 1=1",from:"2026-11-01",to:undefined,sortBy:"date",sortOrder:"DESC"});
  assert.equal(result.rows[0].total,4500000); assert.equal(result.rows[0].lines[0].quantity,45); assert.equal(result.rows[0].date,"2026-11-02");
  assert.ok(calls.every(({sql})=>!sql.includes("%' OR 1=1"))); assert.deepEqual(calls[0].params,["confirmed","%' OR 1=1","2026-11-01"]); assert.deepEqual(calls[1].params,["confirmed","%' OR 1=1","2026-11-01",1,1]);
});

test("repository transaction locks PO/product and persists receipt counters and ledger atomically", async()=>{
  const calls=[]; const conn={
    beginTransaction:async()=>calls.push("BEGIN"),commit:async()=>calls.push("COMMIT"),rollback:async()=>calls.push("ROLLBACK"),release:()=>calls.push("RELEASE"),
    execute:async(sql,params)=>{calls.push({sql,params});
      if(sql.startsWith("SELECT id FROM purchases WHERE id=?"))return [[{id:"pur-1"}]];
      if(sql.startsWith("SELECT p.id"))return [[{id:"pur-1",number:"PO-SKC-0263",supplierId:"sup-lpg",supplierName:"PT Gas",date:"2026-11-02",status:"confirmed",total:"4500000.00",paid:"0"}]];
      if(sql.startsWith("SELECT id, purchase_id"))return [[{id:"pol-1",purchaseId:"pur-1",productId:"prd-50",productName:"LPG 50 kg",quantity:"45",unitCost:"100000",arrivedQuantity:"0",saleableReceivedQuantity:"0"}]];
      if(sql.startsWith("SELECT id, product_name"))return [[product]];
      if(sql.startsWith("SELECT COALESCE(SUM"))return [[{stock:"18"}]];
      if(sql.startsWith("SELECT is_archived"))return [[{archived:0}]];
      return [{affectedRows:1}];
    },
  };
  const repository=createProcurementRepository({getConnection:async()=>conn});
  await repository.transaction(async(tx)=>{const current=await tx.lockPurchase("pur-1");assert.equal(current.lines[0].quantity,45);const products=await tx.lockProducts(["prd-50"]);assert.equal(products[0].id,"prd-50");await tx.insertReceipt({id:"r-1",purchaseId:"pur-1",purchaseItemId:"pol-1",productId:"prd-50",date:"2026-11-04",arrivedQuantity:45,damagedQuantity:2,saleableQuantity:43,note:"rusak",receiverId:"usr-wh",receiverName:"Petugas",movementId:"m-1",reason:"receipt"});});
  const statements=calls.filter((item)=>typeof item==="object").map((item)=>item.sql);
  assert.ok(statements.some((sql)=>sql==="SELECT id FROM purchases WHERE id=? FOR UPDATE"));
  assert.ok(statements.some((sql)=>sql.includes("FROM products WHERE id IN")&&sql.includes("FOR UPDATE")));
  assert.ok(statements.some((sql)=>sql.startsWith("INSERT INTO purchase_receipts")));
  assert.ok(statements.some((sql)=>sql.startsWith("UPDATE purchase_items SET arrived_quantity=arrived_quantity+?")));
  assert.ok(statements.some((sql)=>sql.includes("'purchase_receipt'")));
  assert.equal(calls.at(-2),"COMMIT"); assert.equal(calls.at(-1),"RELEASE");
});

test("inventory summary, movements, and stock card are all ledger-derived",async()=>{
  const calls=[];let index=0;const responses=[[[{productId:"prd-50",stock:"18.000",minimum:"20.000"}]],[[{total:"1"}]],[[{id:"m-1",productId:"prd-50",productCode:"LPG-050",productName:"LPG 50 kg",date:"2026-11-04",type:"purchase_receipt",quantity:"43.000",referenceId:"pur-1",reason:"Receipt"}]],[[{productId:"prd-50",code:"LPG-050",name:"LPG 50 kg",unit:"tabung",minimum:"20.000"}]],[[{id:"m-1",date:"2026-11-04",type:"purchase_receipt",quantity:"43.000",referenceId:"pur-1",reason:"Receipt"}]],[[{total:"1"}]],[[{stock:"18.000"}]]];const pool={execute:async(sql,params)=>{calls.push({sql,params});return responses[index++];}};
  const repo=createProcurementRepository(pool);assert.equal((await repo.inventorySummary())[0].lowStock,true);assert.equal((await repo.listMovements({page:1,limit:10,productId:"prd-50",from:undefined,to:undefined,type:"purchase_receipt"})).rows[0].quantity,43);
  const card=await repo.stockCard("prd-50",{page:1,limit:10});assert.equal(card.product.stock,18);assert.equal(card.movements[0].quantity,43);assert.ok(calls.every(({sql})=>sql.includes("inventory_movements")||sql.includes("FROM products")));
});

test("purchase and inventory route role gates are enforced over HTTP", async(t)=>{
  let role="Staf Gudang";
  const requireAuth=(req,_res,next)=>{req.user={id:"usr-wh",name:"Petugas",role};next();};
  const pc={list:(_q,res)=>res.json({success:true}),get:(_q,res)=>res.json({success:true}),create:(_q,res)=>res.status(201).json({success:true}),update:(_q,res)=>res.json({success:true}),confirm:(_q,res)=>res.json({success:true}),cancel:(_q,res)=>res.json({success:true}),receive:(_q,res)=>res.status(201).json({success:true})};
  const ic={summary:(_q,res)=>res.json({success:true}),movements:(_q,res)=>res.json({success:true}),card:(_q,res)=>res.json({success:true}),adjust:(_q,res)=>res.status(201).json({success:true})};
  const app=express(); app.use("/api/v1",createPurchasesRouter({controller:pc,requireAuth})); app.use("/api/v1",createInventoryRouter({controller:ic,requireAuth}));
  const server=app.listen(0); await once(server,"listening"); t.after(()=>server.close()); const base=`http://127.0.0.1:${server.address().port}/api/v1`;
  assert.equal((await fetch(`${base}/purchases`)).status,200); assert.equal((await fetch(`${base}/purchases`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"})).status,403);
  assert.equal((await fetch(`${base}/purchases/pur-1/receipts`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"})).status,201);
  assert.equal((await fetch(`${base}/inventory/summary`)).status,200); assert.equal((await fetch(`${base}/inventory/adjustments`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"})).status,201);
  role="Staf Keuangan"; assert.equal((await fetch(`${base}/inventory/summary`)).status,403); assert.equal((await fetch(`${base}/purchases`)).status,200);
});
