import { parseActivityLimit, parseDashboardQuery, projectDashboard } from "../repositories/dashboardRepository.js";
function completeTrend(rows,today){
 const [year,month]=today.split("-").map(Number);const totals=new Map(rows.map(row=>[row.month,Number(row.total)]));
 return Array.from({length:6},(_,index)=>{const date=new Date(Date.UTC(year,month-1-(5-index),1));const key=date.toISOString().slice(0,7);return{month:key,total:totals.get(key)??0};});
}
export function createDashboardService(repository,clock=()=>new Date()){
 return{
  async summary(role,query){const today=clock().toISOString().slice(0,10);const filter=parseDashboardQuery(query,today);const raw=await repository.summary(filter);const projected=projectDashboard(role,raw);if(projected.saleTrend)projected.saleTrend=completeTrend(projected.saleTrend,today);if(projected.expenseTrend)projected.expenseTrend=completeTrend(projected.expenseTrend,today);return projected;},
  async activities(role,query){return repository.activities(role,parseActivityLimit(query.limit));},
 };
}
