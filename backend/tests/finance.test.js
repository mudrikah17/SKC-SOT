import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import { createFinanceService } from "../src/services/financeService.js";
import { createFinanceRepository } from "../src/repositories/financeRepository.js";
import { createFinanceController } from "../src/controllers/financeController.js";
import { createFinanceRouter } from "../src/routes/finance.js";

const admin="Admin Utama", finance="Staf Keuangan", leader="Pimpinan", operations="Admin Operasional";
function harness({balance=1000000,purchaseStatus="confirmed",paid=0,expenseStatus="draft",categoryActive=true}={}) {
  const state={balance,paid,purchaseStatus,expenseStatus,writes:[],account:{id:"acc-1",name:"Kas Operasional",type:"cash",openingBalance:balance,active:true,balance},expense:{id:"exp-1",date:"2026-11-01",category:"Transportasi",amount:25000,status:expenseStatus,accountId:"acc-1",note:"Ongkos operasional"}};
  const tx={
    lockAccount:async(id)=>id==="acc-1"?state.account:null,
    lockAccounts:async(ids)=>ids.every((id)=>id==="acc-1")?[state.account]:[],
    balance:async()=>state.balance,
    lockPurchase:async(id)=>id==="pur-1"?{id,number:"PO-1",status:state.purchaseStatus,total:450000}:null,
    purchasePaid:async()=>state.paid,
    lockExpense:async(id)=>id==="exp-1"?state.expense:null,
    lockCategory:async(name)=>name==="Transportasi"?{name,active:categoryActive}:null,
    insertAccount:async(row)=>state.writes.push(["account",row]),updateAccount:async(id,fields)=>state.writes.push(["account-update",id,fields]),
    insertCash:async(row)=>state.writes.push(["cash",row]),insertPurchasePayment:async(row)=>state.writes.push(["purchase-payment",row]),
    insertExpense:async(row)=>state.writes.push(["expense",row]),updateExpense:async(id,row)=>state.writes.push(["expense-update",id,row]),setExpenseStatus:async(id,status,accountId)=>{state.writes.push(["expense-status",id,status,accountId]);state.expense={...state.expense,status,accountId};},
    insertCategory:async(name)=>state.writes.push(["category",name]),
  };
  const repository={transaction:(work)=>work(tx),accountList:async()=>[state.account],getAccount:async()=>state.account,listCash:async()=>({rows:[],total:0}),categories:async()=>[{name:"Transportasi",active:true}],listExpenses:async()=>({rows:[],total:0}),getExpense:async()=>state.expense,listPurchasePayments:async()=>[],...arguments[0]?.repository};
  const procurement={getPurchase:async(id)=>id==="pur-1"?{id}:null};
  return {state,tx,repository,service:createFinanceService(repository,procurement)};
}

test("manual cash records only approved positive amounts and prevents overdraft",async()=>{
  const {state,service}=harness();
  const result=await service.manualCash(finance,{accountId:"acc-1",date:"2026-11-02",direction:"out",amount:200000,category:"Operasional",description:"Belanja tunai"});
  assert.equal(result.signedAmount,-200000);assert.equal(state.writes[0][1].type,"manual_expense");
  await assert.rejects(service.manualCash(finance,{accountId:"acc-1",date:"2026-11-02",direction:"out",amount:1000001,category:"Operasional",description:"Belanja tunai"}),(e)=>e.code==="INSUFFICIENT_BALANCE");
  await assert.rejects(service.manualCash(operations,{accountId:"acc-1",date:"2026-11-02",direction:"in",amount:10,category:"Operasional",description:"Setoran"}),(e)=>e.status===403);
  await assert.rejects(service.manualCash(finance,{accountId:"acc-1",date:"2026-02-30",direction:"in",amount:10,category:"Operasional",description:"Setoran"}),(e)=>e.code==="VALIDATION_ERROR");
});

test("transfer atomically creates two equal opposite ledger legs for separate active accounts",async()=>{
  const {state,service}=harness();let locked;
  state.account={...state.account,id:"acc-2"};
  service;
  const repo={...harness().repository,transaction:async(work)=>work({...harness().tx,lockAccounts:async(ids)=>{locked=ids;return ids.map((id)=>({id,active:true,name:id,openingBalance:500000}));},balance:async()=>500000,insertCash:async(row)=>state.writes.push(["cash",row])})};
  const svc=createFinanceService(repo,{});
  const result=await svc.transfer(finance,{fromAccountId:"acc-1",toAccountId:"acc-2",date:"2026-11-02",amount:125000,description:"Pindah saldo"});
  assert.deepEqual(locked,["acc-1","acc-2"]);assert.equal(state.writes.length,2);assert.equal(state.writes[0][1].direction,"out");assert.equal(state.writes[1][1].direction,"in");assert.equal(state.writes[0][1].amount,state.writes[1][1].amount);assert.equal(state.writes[0][1].pairId,result.pairId);assert.equal(state.writes[1][1].pairId,result.pairId);
  await assert.rejects(svc.transfer(finance,{fromAccountId:"acc-1",toAccountId:"acc-1",date:"2026-11-02",amount:1,description:"Pindah"}),(e)=>e.status===400);
});

test("supplier payment checks confirmed payable and account funds before atomic payment",async()=>{
  const {state,service}=harness({balance:1000000,paid:400000});
  const result=await service.payPurchase(finance,"pur-1",{accountId:"acc-1",date:"2026-11-02",amount:50000});
  assert.equal(result.remaining,0);assert.equal(state.writes[0][0],"purchase-payment");assert.equal(state.writes[0][1].purchaseId,"pur-1");
  await assert.rejects(service.payPurchase(finance,"pur-1",{accountId:"acc-1",date:"2026-11-02",amount:50001}),(e)=>e.code==="PAYMENT_EXCEEDS_PAYABLE");
  const draft=harness({purchaseStatus:"draft"});await assert.rejects(draft.service.payPurchase(finance,"pur-1",{accountId:"acc-1",date:"2026-11-02",amount:1}),(e)=>e.code==="INVALID_STATE");
  const low=harness({balance:10});await assert.rejects(low.service.payPurchase(finance,"pur-1",{accountId:"acc-1",date:"2026-11-02",amount:11}),(e)=>e.code==="INSUFFICIENT_BALANCE");
  await assert.rejects(service.payPurchase(leader,"pur-1",{accountId:"acc-1",date:"2026-11-02",amount:1}),(e)=>e.status===403);
});

test("expense draft lifecycle posts one outflow and cancellation posts reversal; draft cancel has no ledger",async()=>{
  const {state,service}=harness();
  await service.createExpense(finance,{date:"2026-11-02",category:"Transportasi",amount:25000,note:"Ongkos kirim"});assert.equal(state.writes[0][0],"expense");
  await service.postExpense(finance,"exp-1",{accountId:"acc-1"});assert.equal(state.writes.at(-1)[0],"cash");assert.equal(state.writes.at(-1)[1].type,"expense_payment");
  state.expense.status="posted";await service.cancelExpense(finance,"exp-1");assert.equal(state.writes.at(-2)[0],"cash");assert.equal(state.writes.at(-2)[1].type,"expense_reversal");assert.equal(state.writes.at(-2)[1].direction,"in");
  const draft=harness();await draft.service.cancelExpense(finance,"exp-1");assert.equal(draft.state.writes.some(([kind])=>kind==="cash"),false);
  await assert.rejects(service.postExpense(leader,"exp-1",{accountId:"acc-1"}),(e)=>e.status===403);
});

test("finance repository transaction commits or rolls back, and writes use bound parameters",async()=>{
  const log=[];const conn={beginTransaction:async()=>log.push("begin"),commit:async()=>log.push("commit"),rollback:async()=>log.push("rollback"),release:()=>log.push("release"),execute:async(sql,params)=>{log.push({sql,params});return [[],[]];}};
  const repo=createFinanceRepository({getConnection:async()=>conn});
  await repo.transaction(async(tx)=>tx.insertCash({id:"ct-1",accountId:"acc-1",date:"2026-11-02",type:"manual_receipt",direction:"in",amount:100,category:"Setoran",description:"Tunai"}));
  const write=log.find((item)=>typeof item==="object");assert.match(write.sql,/INSERT INTO cash_transactions/);assert.deepEqual(write.params.slice(0,6),["ct-1","acc-1","2026-11-02","manual_receipt","in",100]);assert.deepEqual(log.slice(-2),["commit","release"]);
  log.length=0;await assert.rejects(repo.transaction(async()=>{throw new Error("forced");}),/forced/);assert.deepEqual(log,["begin","rollback","release"]);
});

test("finance endpoints enforce role gates and standard controllers",async(t)=>{
  let role=finance;const requireAuth=(req,_res,next)=>{req.user={role};next();};
  const service={accounts:async()=>[],cashTransactions:async()=>({data:[],meta:{page:1}}),manualCash:async()=>({id:"ct-1"}),transfer:async()=>({pairId:"pair-1"})};
  const controller=createFinanceController(service);const app=express();app.use(express.json());app.use("/api/v1",createFinanceRouter({controller,requireAuth}));const server=app.listen(0);await once(server,"listening");t.after(()=>server.close());const base=`http://127.0.0.1:${server.address().port}/api/v1`;
  const list=await fetch(`${base}/cash-accounts`);assert.equal(list.status,200);assert.deepEqual((await list.json()).data,[]);
  const created=await fetch(`${base}/cash-transactions`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({})});assert.equal(created.status,201);
  role=leader;assert.equal((await fetch(`${base}/cash-accounts`)).status,200);assert.equal((await fetch(`${base}/cash-transactions`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"})).status,403);
  role=operations;assert.equal((await fetch(`${base}/cash-accounts`)).status,403);
});
