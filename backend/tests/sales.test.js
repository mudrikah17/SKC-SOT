import test from "node:test";
import assert from "node:assert/strict";
import { createSalesService } from "../src/services/salesService.js";
import { createSalesRepository } from "../src/repositories/salesRepository.js";
import { createSalesController } from "../src/controllers/salesController.js";
import { createSalesRouter } from "../src/routes/sales.js";
import express from "express";
import { once } from "node:events";

const product50={id:"prd-50",name:"LPG 50 kg",buyPrice:950000,sellPrice:1180000,archived:0};
const customer={id:"cus-gas",name:"PT Gas Makmur",archived:0};
function sale(status="draft",paid=0){return {id:"sale-x",invoiceNumber:"INV/SKC/00006",shipmentNumber:"SJ/SKC/00006",customerId:"cus-gas",customer:"PT Gas Makmur",date:"2026-11-04",dueDate:"2026-12-04",transactionStatus:status,discount:0,taxRate:0,total:4500000,paid,remaining:4500000-paid,paymentStatus:paid?"partial":"unpaid",lines:[{id:"line-x",productId:"prd-50",productName:"LPG 50 kg",quantity:45,unitPrice:100000,unitCost:950000}]};}
function fakeRepository(current,{stock=64,paid=0,accountActive=1}={}){
  const log=[];const state={created:null,updated:null,status:null,payment:null,movements:[]};
  const tx={
    lockSale:async()=>current,
    lockCustomer:async()=>customer,
    lockProducts:async()=>[product50],
    stocks:async()=>new Map([["prd-50",stock]]),
    settings:async()=>({invoicePrefix:"INV/SKC",shipmentPrefix:"SJ/SKC",defaultTaxRate:11}),
    allocateNumbers:async()=>({invoiceNumber:"INV/SKC/00006",shipmentNumber:"SJ/SKC/00006"}),
    insertDraft:async(value)=>{state.created=value;log.push(["insertDraft",value]);},
    replaceDraft:async(id,value)=>{state.updated=value;log.push(["replaceDraft",id,value]);},
    setStatus:async(id,value)=>{state.status=value;log.push(["setStatus",id,value]);},
    paid:async()=>paid,
    insertMovement:async(value)=>{state.movements.push(value);log.push(["movement",value]);},
    lockAccount:async()=>({id:"acc-bank",name:"Bank Operasional",active:accountActive}),
    insertPayment:async(value)=>{state.payment=value;log.push(["payment",value]);},
  };
  const repo={transaction:(work)=>work(tx),get:async()=>state.created?{...state.created,transactionStatus:"draft",paid:0,remaining:state.created.total,paymentStatus:"unpaid",lines:state.created.lines}:state.updated?{...current,...state.updated}:current,documents:async()=>({sale:current,documents:[]}),payments:async()=>[{id:"pay-x"}],list:async()=>({rows:[current],total:1}),billing:async()=>({rows:[current],total:1})};
  return {repo,tx,state,log};
}

test("sale draft uses calendar-month due date, stable snapshots, discount/tax rounding and paired numbers",async()=>{
  const state=fakeRepository(null);const service=createSalesService(state.repo,{today:()=>"2026-11-04"});
  const created=await service.create("Admin Operasional",{customerId:"cus-gas",date:"2026-01-31",lines:[{productId:"prd-50",quantity:45,unitPrice:100000}],discount:50000,taxRate:11});
  const stored=state.state.created;
  assert.equal(stored.dueDate,"2026-02-28");assert.equal(stored.invoiceNumber,"INV/SKC/00006");assert.equal(stored.shipmentNumber,"SJ/SKC/00006");assert.equal(stored.total,4939500);assert.equal(stored.lines[0].unitCost,950000);assert.equal(stored.lines[0].productName,"LPG 50 kg");assert.equal(created.transactionStatus,"draft");
});

test("sale drafts reject duplicate products, invalid calendar dates, excessive discount and unauthorized roles",async()=>{
  const service=createSalesService(fakeRepository(null).repo);
  const base={customerId:"cus-gas",date:"2026-11-04",lines:[{productId:"prd-50",quantity:1,unitPrice:100000}]};
  await assert.rejects(service.create("Staf Gudang",base),(e)=>e.status===403);
  await assert.rejects(service.create("Admin Utama",{...base,lines:[...base.lines,{...base.lines[0],productId:" prd-50 "}]}),(e)=>e.code==="DUPLICATE_PRODUCT");
  await assert.rejects(service.create("Admin Utama",{...base,date:"2026-02-30"}),(e)=>e.code==="VALIDATION_ERROR");
  await assert.rejects(service.create("Admin Utama",{...base,discount:100001}),(e)=>e.code==="VALIDATION_ERROR");
});

test("sale confirmation locks stock, reduces ledger once, and blocks repeated confirm/oversell",async()=>{
  const state=fakeRepository(sale("draft"),{stock:45});const service=createSalesService(state.repo);
  const result=await service.confirm("Admin Utama","sale-x");assert.equal(result.transactionStatus,"draft");
  assert.equal(state.state.movements.length,1);assert.equal(state.state.movements[0].quantity,-45);assert.equal(state.state.movements[0].type,"sale");
  const noStock=createSalesService(fakeRepository(sale("draft"),{stock:44}).repo);
  await assert.rejects(noStock.confirm("Admin Operasional","sale-x"),(e)=>e.code==="INSUFFICIENT_STOCK");
  await assert.rejects(createSalesService(fakeRepository(sale("confirmed")).repo).confirm("Admin Utama","sale-x"),(e)=>e.code==="INVALID_STATE");
});

test("sale cancellation reverses stock but requires prior payment reversal",async()=>{
  const state=fakeRepository(sale("confirmed"));const service=createSalesService(state.repo,{today:()=>"2026-11-06"});
  await service.cancel("Admin Utama","sale-x");assert.equal(state.state.movements[0].type,"cancellation");assert.equal(state.state.movements[0].quantity,45);assert.equal(state.state.movements[0].date,"2026-11-06");assert.equal(state.state.status,"cancelled");
  await assert.rejects(createSalesService(fakeRepository(sale("confirmed",100000),{paid:100000}).repo).cancel("Admin Utama","sale-x"),(e)=>e.code==="PAYMENT_REVERSAL_REQUIRED");
  await assert.rejects(createSalesService(fakeRepository(sale("cancelled")).repo).cancel("Admin Utama","sale-x"),(e)=>e.code==="INVALID_STATE");
});

test("partial payment is atomic and cannot exceed remaining balance or use inactive account",async()=>{
  const state=fakeRepository(sale("confirmed",1000000),{paid:1000000});const service=createSalesService(state.repo);
  const paid=await service.receivePayment("Staf Keuangan","sale-x",{accountId:"acc-bank",date:"2026-11-05",amount:1000000,note:"Cicilan"});
  assert.equal(state.state.payment.amount,1000000);assert.equal(state.state.payment.cashTransactionId.length>0,true);assert.equal(paid.saleId,"sale-x");
  await assert.rejects(service.receivePayment("Staf Keuangan","sale-x",{accountId:"acc-bank",date:"2026-11-05",amount:4500000}),(e)=>e.code==="PAYMENT_EXCEEDS_BALANCE");
  await assert.rejects(createSalesService(fakeRepository(sale("confirmed"),{accountActive:0}).repo).receivePayment("Admin Utama","sale-x",{accountId:"acc-bank",date:"2026-11-05",amount:1}),(e)=>e.code==="INACTIVE_ACCOUNT");
  await assert.rejects(service.receivePayment("Admin Operasional","sale-x",{accountId:"acc-bank",date:"2026-11-05",amount:1}),(e)=>e.status===403);
});

test("sales and billing queries validate allowlists and return pagination metadata",async()=>{
  const service=createSalesService(fakeRepository(sale("confirmed")).repo,{today:()=>"2026-11-05"});
  const list=await service.list("Pimpinan",{page:"1",limit:"10",paymentStatus:"unpaid",overdue:"true"});assert.equal(list.meta.totalItems,1);
  assert.equal((await service.billing("Staf Keuangan",{})).meta.totalPages,1);
  await assert.rejects(service.list("Pimpinan",{sortBy:"date DESC;DROP TABLE sales"}),(e)=>e.status===400);
  await assert.rejects(service.billing("Admin Operasional",{}),(e)=>e.status===403);
});

test("sales HTTP routes preserve role-specific mutation, billing and print access",async(t)=>{
  let role="Admin Operasional";const requireAuth=(req,_res,next)=>{req.user={id:"u",name:"Petugas",role};next();};
  const ok=(_req,res)=>res.json({success:true});const created=(_req,res)=>res.status(201).json({success:true});
  const controller={list:ok,get:ok,create:created,update:ok,confirm:ok,cancel:ok,documents:ok,payments:ok,receivePayment:created,billing:ok};
  const app=express();app.use("/api/v1",createSalesRouter({controller,requireAuth}));const server=app.listen(0);await once(server,"listening");t.after(()=>server.close());const base=`http://127.0.0.1:${server.address().port}/api/v1`;
  assert.equal((await fetch(`${base}/sales`)).status,200);assert.equal((await fetch(`${base}/sales`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"})).status,201);assert.equal((await fetch(`${base}/sales/sale-x/payments`)).status,403);assert.equal((await fetch(`${base}/billing`)).status,403);assert.equal((await fetch(`${base}/sales/sale-x/documents`)).status,200);
  role="Staf Keuangan";assert.equal((await fetch(`${base}/sales`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"})).status,403);assert.equal((await fetch(`${base}/sales/sale-x/payments`)).status,200);assert.equal((await fetch(`${base}/billing`)).status,200);
  role="Staf Gudang";assert.equal((await fetch(`${base}/sales`)).status,403);
});

test("sales repository uses row locks, parameterized writes, and paired cash receipt",async()=>{
  const calls=[];const conn={beginTransaction:async()=>calls.push("BEGIN"),commit:async()=>calls.push("COMMIT"),rollback:async()=>calls.push("ROLLBACK"),release:()=>calls.push("RELEASE"),execute:async(sql,params)=>{calls.push({sql,params});if(sql.startsWith("SELECT id FROM sales"))return [[{id:"sale-x"}]];if(sql.startsWith("SELECT s.id"))return [[{id:"sale-x",invoiceNumber:"INV/SKC/00006",shipmentNumber:"SJ/SKC/00006",customerId:"cus-gas",customer:"PT Gas Makmur",date:"2026-11-04",dueDate:"2026-12-04",transactionStatus:"confirmed",discount:"0",taxRate:"0.000",total:"4500000",paid:"0"}]];if(sql.startsWith("SELECT id,sale_id AS saleId"))return [[{id:"line-x",saleId:"sale-x",productId:"prd-50",productName:"LPG 50 kg",quantity:"45.000",unitPrice:"100000",unitCost:"950000"}]];if(sql.startsWith("SELECT id,account_name"))return [[{id:"acc-bank",name:"Bank",active:1}]];if(sql.startsWith("SELECT COALESCE(SUM(amount)"))return [[{paid:"0"}]];return [{affectedRows:1}];}};
  const repo=createSalesRepository({getConnection:async()=>conn});
  await repo.transaction(async(tx)=>{const locked=await tx.lockSale("sale-x");assert.equal(locked.lines[0].quantity,45);await tx.lockAccount("acc-bank");await tx.insertPayment({id:"pay-x",saleId:"sale-x",accountId:"acc-bank",date:"2026-11-05",amount:500000,note:null,cashTransactionId:"ct-x",description:"Pembayaran INV"});});
  const statements=calls.filter((item)=>typeof item==="object");assert.ok(statements.some((x)=>x.sql==="SELECT id FROM sales WHERE id=? FOR UPDATE"));assert.ok(statements.some((x)=>x.sql.includes("INSERT INTO sale_payments")));assert.ok(statements.some((x)=>x.sql.includes("INSERT INTO cash_transactions")&&x.sql.includes("'sale_receipt','in'")));assert.deepEqual(calls.slice(-2),["COMMIT","RELEASE"]);
});
