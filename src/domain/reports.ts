import type {AppData,CashMutation,Expense,Purchase,Sale} from './types';
import {purchasePaid,purchaseOutstanding} from './finance';
import {saleDue,saleIsOverdue,salePaid,salePaymentStatus} from './sales';

export type PeriodFilter={from?:string;to?:string};
const inPeriod=(date:string,{from,to}:PeriodFilter)=>((!from||date>=from)&&(!to||date<=to));
export function salesReport(data:AppData,filter:PeriodFilter={},today=new Date().toISOString().slice(0,10)){
 const rows=data.sales.filter(s=>s.status!=='Draf'&&s.status!=='Dibatalkan'&&inPeriod(s.date,filter)).map(s=>({date:s.date,number:s.number,shipmentNumber:s.shipmentNumber,customer:s.customer,dueDate:s.dueDate,total:s.total,paid:salePaid(data,s.id),due:saleDue(data,s),status:salePaymentStatus(data,s),overdue:saleIsOverdue(data,s,today)}));return {rows,total:rows.reduce((n,x)=>n+x.total,0),paid:rows.reduce((n,x)=>n+x.paid,0),due:rows.reduce((n,x)=>n+x.due,0)};
}
export function purchaseReport(data:AppData,filter:PeriodFilter={}){
 const rows=data.purchases.filter(p=>p.status==='Dikonfirmasi'&&inPeriod(p.date,filter)).map(p=>({date:p.date,number:p.number,supplier:p.supplierName,total:p.total,paid:purchasePaid(data,p.id),due:purchaseOutstanding(p,purchasePaid(data,p.id))}));return {rows,total:rows.reduce((n,x)=>n+x.total,0),paid:rows.reduce((n,x)=>n+x.paid,0),due:rows.reduce((n,x)=>n+x.due,0)};
}
export function expenseReport(data:AppData,filter:PeriodFilter={}){
 const rows=data.expenses.filter(e=>e.status==='Diposting'&&inPeriod(e.date,filter)).map(e=>({date:e.date,category:e.category,note:e.note??e.category,account:data.accounts.find(a=>a.id===e.accountId)?.name??'Belum tercatat',amount:e.amount}));return {rows,total:rows.reduce((n,x)=>n+x.amount,0)};
}
export function cashFlowReport(data:AppData,filter:PeriodFilter={}){
 const rows=data.cashMutations.filter(x=>inPeriod(x.date,filter)).map(x=>({date:x.date,account:data.accounts.find(a=>a.id===x.accountId)?.name??'Akun migrasi',kind:x.kind,description:x.description,inflow:Math.max(0,x.amount),outflow:Math.max(0,-x.amount),amount:x.amount}));return {rows,inflow:rows.reduce((n,x)=>n+x.inflow,0),outflow:rows.reduce((n,x)=>n+x.outflow,0),net:rows.reduce((n,x)=>n+x.amount,0)};
}
export function receivableReport(data:AppData,today=new Date().toISOString().slice(0,10),filter:PeriodFilter={}){
 return data.sales.filter(s=>s.status!=='Draf'&&s.status!=='Dibatalkan'&&saleDue(data,s)>0&&inPeriod(s.date,filter)).map(s=>({date:s.date,number:s.number,customer:s.customer,dueDate:s.dueDate,remaining:saleDue(data,s),status:salePaymentStatus(data,s),overdue:saleIsOverdue(data,s,today)}));
}
export function payableReport(data:AppData,filter:PeriodFilter={}){
 return data.purchases.filter(p=>p.status==='Dikonfirmasi'&&purchaseOutstanding(p,purchasePaid(data,p.id))>0&&inPeriod(p.date,filter)).map(p=>({date:p.date,number:p.number,supplier:p.supplierName,total:p.total,paid:purchasePaid(data,p.id),remaining:purchaseOutstanding(p,purchasePaid(data,p.id))}));
}
export function grossProfitReport(data:AppData,filter:PeriodFilter={}){
 const rows=data.sales.filter(s=>s.status!=='Draf'&&s.status!=='Dibatalkan'&&inPeriod(s.date,filter)).map(s=>{const base=s.lines.reduce((n,l)=>n+l.quantity*l.unitPrice,0)-s.discount;const cost=s.lines.reduce((n,l)=>n+l.quantity*l.unitCost,0);return {date:s.date,number:s.number,customer:s.customer,revenueExTax:base,cost,estimatedProfit:base-cost}});return {rows,revenueExTax:rows.reduce((n,x)=>n+x.revenueExTax,0),cost:rows.reduce((n,x)=>n+x.cost,0),estimatedProfit:rows.reduce((n,x)=>n+x.estimatedProfit,0)};
}

export function inventoryReport(data:AppData,_filter:PeriodFilter={}){
 const rows=data.products.filter(p=>!p.archived).map(p=>({code:p.code,name:p.name,stock:p.stock,minimum:p.minimum,unit:p.unit,status:p.stock<=p.minimum?'Stok rendah':'Aman'}));return {rows,totalProducts:rows.length,lowStock:rows.filter(x=>x.status==='Stok rendah').length,units:rows.reduce((n,x)=>n+x.stock,0)};
}
export function dashboard(data:AppData,today=new Date().toISOString().slice(0,10)){
 const sales=salesReport(data),purchases=purchaseReport(data),expenses=expenseReport(data),receivables=receivableReport(data,today);const [year,month]=today.split('-').map(Number);const trend=Array.from({length:6},(_,i)=>{const d=new Date(year,month-1-(5-i),1),period=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;return {month:d.toLocaleDateString('id-ID',{month:'short'}),sales:Math.round(salesReport(data,{from:`${period}-01`,to:`${period}-31`}).total/1000000),expense:Math.round(expenseReport(data,{from:`${period}-01`,to:`${period}-31`}).total/1000000)}});return {sales:sales.total,purchases:purchases.total,expenses:expenses.total,cash:data.accounts.reduce((n,a)=>n+a.openingBalance+data.cashMutations.filter(x=>x.accountId===a.id).reduce((v,x)=>v+x.amount,0),0),receivable:receivables.reduce((n,x)=>n+x.remaining,0),overdue:receivables.filter(x=>x.overdue),latest:[...data.sales].filter(x=>x.status!=='Draf'&&x.status!=='Dibatalkan').sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4).map(x=>({...x,status:salePaymentStatus(data,x)})),lowStock:data.products.filter(p=>!p.archived&&p.stock<=p.minimum),trend};
}
export type ReportTableRow=ReturnType<typeof salesReport>['rows'][number]|ReturnType<typeof purchaseReport>['rows'][number]|ReturnType<typeof expenseReport>['rows'][number]|ReturnType<typeof cashFlowReport>['rows'][number]|ReturnType<typeof receivableReport>[number]|ReturnType<typeof payableReport>[number]|ReturnType<typeof grossProfitReport>['rows'][number];
export function csvText(headers:string[],rows:Array<Array<string|number|boolean>>){const cell=(x:string|number|boolean)=>`"${String(x).replaceAll('"','""')}"`;return '\uFEFF'+[headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n');}
export function downloadCsv(fileName:string,headers:string[],rows:Array<Array<string|number|boolean>>){const blob=new Blob([csvText(headers,rows)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download=fileName;anchor.click();URL.revokeObjectURL(url);}
export function mutationInPeriod(row:CashMutation,filter:PeriodFilter){return inPeriod(row.date,filter)}
export type ReportRecord=Sale|Purchase|Expense;
