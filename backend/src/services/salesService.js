import { randomUUID } from "node:crypto";
import { HttpError } from "../utils/errors.js";

const managers=["Admin Utama","Admin Operasional"];
const readers=[...managers,"Staf Keuangan","Pimpinan"];
const billers=["Admin Utama","Staf Keuangan"];
const validDate=(value)=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(`${value}T00:00:00Z`))&&new Date(`${value}T00:00:00Z`).toISOString().slice(0,10)===value;
function fail(status,code,message){throw new HttpError(status,code,message)}
function allow(role,roles){if(!roles.includes(role))fail(403,"FORBIDDEN","Peran tidak memiliki akses")}
function dueDateAfterMonth(date){const [year,month,day]=date.split("-").map(Number);const first=new Date(Date.UTC(year,month,1));const lastDay=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();return `${first.getUTCFullYear()}-${String(first.getUTCMonth()+1).padStart(2,"0")}-${String(Math.min(day,lastDay)).padStart(2,"0")}`}
function parseDraft(input){
  if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).some((key)=>!["customerId","date","dueDate","discount","taxRate","lines"].includes(key)))fail(400,"VALIDATION_ERROR","Body penjualan tidak valid");
  if(typeof input.customerId!=="string"||!input.customerId.trim())fail(400,"VALIDATION_ERROR","customerId wajib diisi");
  if(!validDate(input.date))fail(400,"VALIDATION_ERROR","Tanggal penjualan tidak valid");
  const dueDate=input.dueDate===undefined?dueDateAfterMonth(input.date):input.dueDate;
  if(!validDate(dueDate))fail(400,"VALIDATION_ERROR","Tanggal jatuh tempo tidak valid");
  if(!Array.isArray(input.lines)||input.lines.length<1||input.lines.length>100)fail(400,"VALIDATION_ERROR","Penjualan harus memiliki 1 sampai 100 baris");
  const seen=new Set();
  const lines=input.lines.map((line)=>{
    if(!line||typeof line!=="object"||Array.isArray(line)||Object.keys(line).some((key)=>!["productId","quantity","unitPrice"].includes(key)))fail(400,"VALIDATION_ERROR","Baris penjualan tidak valid");
    if(typeof line.productId!=="string"||!line.productId.trim())fail(400,"VALIDATION_ERROR","productId wajib diisi");
    const productId=line.productId.trim();if(seen.has(productId))fail(400,"DUPLICATE_PRODUCT","Produk yang sama hanya boleh muncul satu kali");seen.add(productId);
    if(!Number.isSafeInteger(line.quantity)||line.quantity<1)fail(400,"VALIDATION_ERROR","Jumlah harus bilangan bulat positif");
    if(line.unitPrice!==undefined&&(!Number.isSafeInteger(line.unitPrice)||line.unitPrice<0))fail(400,"VALIDATION_ERROR","Harga jual harus Rupiah bulat non-negatif");
    return {id:randomUUID(),productId,quantity:line.quantity,unitPrice:line.unitPrice};
  });
  const discount=input.discount??0;
  if(!Number.isSafeInteger(discount)||discount<0)fail(400,"VALIDATION_ERROR","Diskon harus Rupiah bulat non-negatif");
  if(input.taxRate!==undefined&&(!Number.isFinite(input.taxRate)||input.taxRate<0||input.taxRate>100||!Number.isInteger(input.taxRate*1000)))fail(400,"VALIDATION_ERROR","Persentase pajak harus 0 sampai 100 dengan maksimal 3 desimal");
  return {customerId:input.customerId.trim(),date:input.date,dueDate,discount,taxRate:input.taxRate,lines};
}
function materializeDraft(draft,settings,customer,products){
  if(!customer||customer.archived)fail(409,"INACTIVE_CUSTOMER","Pelanggan harus masih aktif");
  const byId=new Map(products.map((product)=>[product.id,product]));
  const lines=draft.lines.map((line)=>{const product=byId.get(line.productId);if(!product||product.archived)fail(409,"INACTIVE_PRODUCT","Produk harus masih aktif");return {id:line.id,productId:product.id,productName:product.name,quantity:line.quantity,unitPrice:line.unitPrice??product.sellPrice,unitCost:product.buyPrice};});
  const subtotal=lines.reduce((sum,line)=>sum+line.quantity*line.unitPrice,0);
  if(!Number.isSafeInteger(subtotal))fail(400,"VALIDATION_ERROR","Subtotal di luar batas Rupiah aman");
  if(draft.discount>subtotal)fail(400,"VALIDATION_ERROR","Diskon tidak boleh melebihi subtotal");
  const taxRate=draft.taxRate??settings.defaultTaxRate;
  if(!Number.isFinite(taxRate)||taxRate<0||taxRate>100||!Number.isInteger(taxRate*1000))fail(400,"VALIDATION_ERROR","Persentase pajak bawaan tidak valid");
  const taxable=BigInt(subtotal-draft.discount);const rate=BigInt(Math.round(taxRate*1000));const tax=(taxable*rate+50000n)/100000n;
  const total=BigInt(subtotal-draft.discount)+tax;
  if(total<=0n||total>BigInt(Number.MAX_SAFE_INTEGER))fail(400,"VALIDATION_ERROR","Total penjualan harus lebih dari nol dan dalam batas aman");
  return {customerId:customer.id,customer:customer.name,date:draft.date,dueDate:draft.dueDate,discount:draft.discount,taxRate,total:Number(total),lines};
}
function normalizeList(query,today){
  const allowed=["page","limit","search","sortBy","sortOrder","transactionStatus","paymentStatus","customerId","from","to","overdue"];
  if(Object.keys(query).some((key)=>!allowed.includes(key)))fail(400,"VALIDATION_ERROR","Filter penjualan tidak dikenal");
  for(const key of ["page","limit"])if(query[key]!==undefined&&(typeof query[key]!=="string"||!/^\d+$/.test(query[key])))fail(400,"VALIDATION_ERROR",`${key} harus bilangan bulat`);
  const page=query.page===undefined?1:Number(query.page),limit=query.limit===undefined?20:Number(query.limit);
  if(!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger((page-1)*limit))fail(400,"VALIDATION_ERROR","page tidak valid");
  if(!Number.isSafeInteger(limit)||limit<1||limit>100)fail(400,"VALIDATION_ERROR","limit harus antara 1 dan 100");
  if(query.search!==undefined&&(typeof query.search!=="string"||query.search.length>100))fail(400,"VALIDATION_ERROR","search maksimal 100 karakter");
  if(query.transactionStatus!==undefined&&!["draft","confirmed","cancelled"].includes(query.transactionStatus))fail(400,"VALIDATION_ERROR","Status transaksi tidak valid");
  if(query.paymentStatus!==undefined&&!["unpaid","partial","paid"].includes(query.paymentStatus))fail(400,"VALIDATION_ERROR","Status pembayaran tidak valid");
  if(query.customerId!==undefined&&(typeof query.customerId!=="string"||query.customerId.length>80))fail(400,"VALIDATION_ERROR","customerId tidak valid");
  for(const key of ["from","to"])if(query[key]!==undefined&&!validDate(query[key]))fail(400,"VALIDATION_ERROR",`Filter ${key} tidak valid`);
  if(query.from&&query.to&&query.from>query.to)fail(400,"VALIDATION_ERROR","Rentang tanggal tidak valid");
  if(query.sortBy!==undefined&&!["date","invoiceNumber","shipmentNumber","customer","dueDate","total"].includes(query.sortBy))fail(400,"VALIDATION_ERROR","sortBy tidak diizinkan");
  if(query.sortOrder!==undefined&&(typeof query.sortOrder!=="string"||!["asc","desc"].includes(query.sortOrder.toLowerCase())))fail(400,"VALIDATION_ERROR","sortOrder harus asc atau desc");
  if(query.overdue!==undefined&&!["true","false"].includes(query.overdue))fail(400,"VALIDATION_ERROR","overdue harus true atau false");
  return {page,limit,search:(query.search??"").trim(),sortBy:query.sortBy??"date",sortOrder:(query.sortOrder??"desc").toUpperCase(),transactionStatus:query.transactionStatus,paymentStatus:query.paymentStatus,customerId:query.customerId,from:query.from,to:query.to,overdue:query.overdue,today};
}
function envelopeMeta(result,filter){return {data:result.rows,meta:{page:filter.page,limit:filter.limit,totalItems:result.total,totalPages:Math.ceil(result.total/filter.limit)}}}

export function createSalesService(repository,{today=()=>new Date().toISOString().slice(0,10)}={}){
  return {
    async list(role,query){allow(role,readers);const filter=normalizeList(query,today());const result=await repository.list(filter);return envelopeMeta(result,filter);},
    async get(role,id){allow(role,readers);const sale=await repository.get(id);if(!sale)fail(404,"NOT_FOUND","Penjualan tidak ditemukan");return sale;},
    async create(role,input){
      allow(role,managers);const raw=parseDraft(input);const id=randomUUID();
      await repository.transaction(async(tx)=>{const settings=await tx.settings();const customer=await tx.lockCustomer(raw.customerId);const products=await tx.lockProducts(raw.lines.map((line)=>line.productId));const sale=materializeDraft(raw,settings,customer,products);const numbers=await tx.allocateNumbers(settings);await tx.insertDraft({id,...sale,...numbers});});
      return repository.get(id);
    },
    async update(role,id,input){
      allow(role,managers);const raw=parseDraft(input);
      await repository.transaction(async(tx)=>{const prior=await tx.lockSale(id);if(!prior)fail(404,"NOT_FOUND","Penjualan tidak ditemukan");if(prior.transactionStatus!=="draft")fail(409,"INVALID_STATE","Hanya draf penjualan yang dapat diedit");const settings=await tx.settings();const customer=await tx.lockCustomer(raw.customerId);const products=await tx.lockProducts(raw.lines.map((line)=>line.productId));await tx.replaceDraft(id,materializeDraft(raw,settings,customer,products));});
      return repository.get(id);
    },
    async confirm(role,id){
      allow(role,managers);
      await repository.transaction(async(tx)=>{const sale=await tx.lockSale(id);if(!sale)fail(404,"NOT_FOUND","Penjualan tidak ditemukan");if(sale.transactionStatus!=="draft")fail(409,"INVALID_STATE","Hanya draf penjualan yang dapat dikonfirmasi");const customer=await tx.lockCustomer(sale.customerId);if(!customer||customer.archived)fail(409,"INACTIVE_CUSTOMER","Pelanggan harus masih aktif");const ids=sale.lines.map((line)=>line.productId);if(ids.some((value)=>!value))fail(409,"INACTIVE_PRODUCT","Produk pada draf tidak tersedia");const products=await tx.lockProducts(ids);const byId=new Map(products.map((item)=>[item.id,item]));const stocks=await tx.stocks(ids);for(const line of sale.lines){const product=byId.get(line.productId);if(!product||product.archived)fail(409,"INACTIVE_PRODUCT","Produk harus masih aktif");if((stocks.get(line.productId)??0)<line.quantity)fail(409,"INSUFFICIENT_STOCK",`Stok ${product.name} tidak mencukupi`);}
        for(const line of sale.lines)await tx.insertMovement({id:randomUUID(),productId:line.productId,date:sale.date,type:"sale",quantity:-line.quantity,referenceId:sale.shipmentNumber,reason:`Pengiriman ${sale.shipmentNumber}`});await tx.setStatus(id,"confirmed");});
      return repository.get(id);
    },
    async cancel(role,id){
      allow(role,managers);
      await repository.transaction(async(tx)=>{const sale=await tx.lockSale(id);if(!sale)fail(404,"NOT_FOUND","Penjualan tidak ditemukan");if(sale.transactionStatus==="cancelled")fail(409,"INVALID_STATE","Penjualan sudah dibatalkan");if(sale.transactionStatus==="confirmed"&&(await tx.paid(id))>0)fail(409,"PAYMENT_REVERSAL_REQUIRED","Balikkan pembayaran yang tercatat sebelum membatalkan pengiriman");if(sale.transactionStatus==="confirmed"){const ids=sale.lines.map((line)=>line.productId);if(ids.some((value)=>!value))fail(409,"INACTIVE_PRODUCT","Produk historis tidak tersedia untuk pembalikan stok");const products=await tx.lockProducts(ids);if(products.length!==ids.length)fail(409,"INACTIVE_PRODUCT","Produk historis tidak tersedia untuk pembalikan stok");const date=today();for(const line of sale.lines)await tx.insertMovement({id:randomUUID(),productId:line.productId,date,type:"cancellation",quantity:line.quantity,referenceId:sale.shipmentNumber,reason:`Pembalikan pengiriman ${sale.shipmentNumber}`});}await tx.setStatus(id,"cancelled");});
      return repository.get(id);
    },
    async documents(role,id){allow(role,[...managers,"Pimpinan"]);const result=await repository.documents(id);if(!result)fail(404,"NOT_FOUND","Penjualan tidak ditemukan");if(result.sale.transactionStatus!=="confirmed")fail(409,"DOCUMENT_UNAVAILABLE","Dokumen hanya tersedia untuk penjualan terkonfirmasi");return result;},
    async payments(role,id){allow(role,billers);const sale=await repository.get(id);if(!sale)fail(404,"NOT_FOUND","Penjualan tidak ditemukan");return repository.payments(id);},
    async receivePayment(role,id,input){
      allow(role,billers);if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).some((key)=>!["accountId","date","amount","note"].includes(key)))fail(400,"VALIDATION_ERROR","Body pembayaran tidak valid");
      if(typeof input.accountId!=="string"||!input.accountId.trim()||!validDate(input.date))fail(400,"VALIDATION_ERROR","Akun dan tanggal pembayaran wajib valid");
      if(!Number.isSafeInteger(input.amount)||input.amount<=0)fail(400,"VALIDATION_ERROR","Nominal pembayaran harus Rupiah bulat positif");
      if(input.note!==undefined&&(typeof input.note!=="string"||input.note.length>255))fail(400,"VALIDATION_ERROR","Catatan maksimal 255 karakter");
      const paymentId=randomUUID();
      await repository.transaction(async(tx)=>{const sale=await tx.lockSale(id);if(!sale)fail(404,"NOT_FOUND","Penjualan tidak ditemukan");if(sale.transactionStatus!=="confirmed")fail(409,"INVALID_STATE","Pembayaran hanya untuk pengiriman terkonfirmasi");const account=await tx.lockAccount(input.accountId.trim());if(!account||!account.active)fail(409,"INACTIVE_ACCOUNT","Akun penerimaan aktif wajib dipilih");const paid=await tx.paid(id);const due=sale.total-paid;if(input.amount>due)fail(409,"PAYMENT_EXCEEDS_BALANCE","Pembayaran melebihi sisa tagihan");await tx.insertPayment({id:paymentId,saleId:id,accountId:account.id,date:input.date,amount:input.amount,note:input.note?.trim()||null,cashTransactionId:randomUUID(),description:`Pembayaran ${sale.invoiceNumber}`});});
      const sale=await repository.get(id);return {payment:(await repository.payments(id)).find((payment)=>payment.id===paymentId),saleId:id,paid:sale.paid,remaining:sale.remaining,paymentStatus:sale.paymentStatus};
    },
    async billing(role,query){allow(role,billers);const allowed=["page","limit","search","customerId","from","to"];if(Object.keys(query).some((key)=>!allowed.includes(key)))fail(400,"VALIDATION_ERROR","Filter piutang tidak dikenal");const filter=normalizeList(query,today());const result=await repository.billing(filter);return envelopeMeta(result,filter);},
  };
}
