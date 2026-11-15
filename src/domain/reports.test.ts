import {describe,it,expect} from 'vitest';
import {createSeed} from '../data/seed';
import {cashFlowReport,dashboard,expenseReport,grossProfitReport,payableReport,purchaseReport,receivableReport,salesReport} from './reports';

describe('reports and dashboard',()=>{
 it('applies date range and includes only confirmed business records',()=>{const data=createSeed();const all=salesReport(data);const filtered=salesReport(data,{from:'2026-11-01',to:'2026-11-01'});expect(all.rows.every(x=>x.status!=='Draf')).toBe(true);expect(filtered.rows.every(x=>x.date==='2026-11-01')).toBe(true);expect(filtered.total).toBe(filtered.rows.reduce((n,x)=>n+x.total,0));expect(purchaseReport(data).total).toBeGreaterThan(0);expect(expenseReport(data).rows.every(x=>data.expenses.find(e=>e.note===x.note)?.status==='Diposting')).toBe(true)});
 it('reconciles payment balances, cash movement and gross profit from snapshots',()=>{const data=createSeed();const ar=receivableReport(data,'2026-11-04');const ap=payableReport(data);const flow=cashFlowReport(data);const profit=grossProfitReport(data);expect(ar.every(x=>x.remaining>0)).toBe(true);expect(ap.every(x=>x.remaining>0)).toBe(true);expect(flow.net).toBe(flow.inflow-flow.outflow);expect(profit.rows.every(x=>x.estimatedProfit===x.revenueExTax-x.cost)).toBe(true)});
 it('builds six current-month trend buckets and overdue list from supplied date',()=>{const result=dashboard(createSeed(),'2026-11-04');expect(result.trend).toHaveLength(6);expect(result.overdue.every(x=>x.dueDate<'2026-11-04')).toBe(true);expect(result.sales).toBe(salesReport(createSeed()).total)});
});
