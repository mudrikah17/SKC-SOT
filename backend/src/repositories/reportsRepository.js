const num = (value) => Number(value ?? 0);
const dateRow = (row) => ({ ...row, date: String(row.date).slice(0, 10) });
const salesPaid = "LEFT JOIN (SELECT sale_id,SUM(amount) AS paid FROM sale_payments GROUP BY sale_id) pay ON pay.sale_id=s.id";
const purchasesPaid = "LEFT JOIN (SELECT purchase_id,SUM(amount) AS paid FROM purchase_payments GROUP BY purchase_id) pay ON pay.purchase_id=p.id";
function period(alias, column, filter) {
  const clauses = []; const params = [];
  if (filter.from) { clauses.push(`${alias}.${column}>=?`); params.push(filter.from); }
  if (filter.to) { clauses.push(`${alias}.${column}<=?`); params.push(filter.to); }
  return { clause: clauses.length ? ` AND ${clauses.join(" AND ")}` : "", params };
}
async function paged(pool, countSql, rowsSql, params, filter, rowParams=params) {
  const [[counts], [rows]] = await Promise.all([pool.execute(countSql, params), pool.execute(rowsSql, [...rowParams, filter.limit, (filter.page - 1) * filter.limit])]);
  return { rows, total: num(counts[0]?.total) };
}
export function createReportsRepository(pool) {
  return {
    async sales(f, today) {
      const w=period("s","sale_date",f), base=` FROM sales s ${salesPaid} WHERE s.transaction_status='confirmed'${w.clause}`;
      const result=await paged(pool,"SELECT COUNT(*) total"+base,"SELECT s.sale_date date,s.invoice_number number,s.shipment_number shipmentNumber,s.customer_name_snapshot customer,s.due_date dueDate,s.total_amount total,COALESCE(pay.paid,0) paid,s.total_amount-COALESCE(pay.paid,0) due,CASE WHEN COALESCE(pay.paid,0)>=s.total_amount THEN 'Lunas' WHEN COALESCE(pay.paid,0)>0 THEN 'Cicilan' ELSE 'Menunggu Pembayaran' END status,(s.due_date<? AND s.total_amount>COALESCE(pay.paid,0)) overdue"+base+" ORDER BY s.sale_date,s.id LIMIT ? OFFSET ?",w.params,f,[today,...w.params]);
      const [[t]]=await pool.execute("SELECT COALESCE(SUM(s.total_amount),0) total,COALESCE(SUM(COALESCE(pay.paid,0)),0) paid,COALESCE(SUM(s.total_amount-COALESCE(pay.paid,0)),0) due"+base,w.params);
      result.rows=result.rows.map(r=>({...dateRow(r),dueDate:String(r.dueDate).slice(0,10),total:num(r.total),paid:num(r.paid),due:num(r.due),overdue:Boolean(r.overdue)}));result.totals={total:num(t.total),paid:num(t.paid),due:num(t.due)};return result;
    },
    async purchases(f) {
      const w=period("p","purchase_date",f),base=` FROM purchases p ${purchasesPaid} WHERE p.transaction_status='confirmed'${w.clause}`;
      const result=await paged(pool,"SELECT COUNT(*) total"+base,"SELECT p.purchase_date date,p.purchase_number number,p.supplier_name_snapshot supplier,p.total_amount total,COALESCE(pay.paid,0) paid,p.total_amount-COALESCE(pay.paid,0) due"+base+" ORDER BY p.purchase_date,p.id LIMIT ? OFFSET ?",w.params,f);
      const [[t]]=await pool.execute("SELECT COALESCE(SUM(p.total_amount),0) total,COALESCE(SUM(COALESCE(pay.paid,0)),0) paid,COALESCE(SUM(p.total_amount-COALESCE(pay.paid,0)),0) due"+base,w.params);result.rows=result.rows.map(r=>({...dateRow(r),total:num(r.total),paid:num(r.paid),due:num(r.due)}));result.totals={total:num(t.total),paid:num(t.paid),due:num(t.due)};return result;
    },
    async expenses(f) {
      const w=period("e","expense_date",f),base=` FROM expenses e LEFT JOIN cash_accounts a ON a.id=e.account_id WHERE e.transaction_status='posted'${w.clause}`;
      const result=await paged(pool,"SELECT COUNT(*) total"+base,"SELECT e.expense_date date,e.category_name category,COALESCE(e.note,e.category_name) note,COALESCE(a.account_name,'Belum tercatat') account,e.amount"+base+" ORDER BY e.expense_date,e.id LIMIT ? OFFSET ?",w.params,f);const [[t]]=await pool.execute("SELECT COALESCE(SUM(e.amount),0) total"+base,w.params);result.rows=result.rows.map(r=>({...dateRow(r),amount:num(r.amount)}));result.totals={total:num(t.total)};return result;
    },
    async cashFlow(f) {
      const w=period("t","transaction_date",f),base=` FROM cash_transactions t JOIN cash_accounts a ON a.id=t.account_id WHERE 1=1${w.clause}`;
      const result=await paged(pool,"SELECT COUNT(*) total"+base,"SELECT t.transaction_date date,a.account_name account,t.transaction_type type,t.description,IF(t.direction='in',t.amount,0) inflow,IF(t.direction='out',t.amount,0) outflow,IF(t.direction='in',t.amount,-t.amount) amount"+base+" ORDER BY t.transaction_date,t.id LIMIT ? OFFSET ?",w.params,f);const [[t]]=await pool.execute("SELECT COALESCE(SUM(IF(t.direction='in',t.amount,0)),0) inflow,COALESCE(SUM(IF(t.direction='out',t.amount,0)),0) outflow,COALESCE(SUM(IF(t.direction='in',t.amount,-t.amount)),0) net"+base,w.params);result.rows=result.rows.map(r=>({...dateRow(r),inflow:num(r.inflow),outflow:num(r.outflow),amount:num(r.amount)}));result.totals={inflow:num(t.inflow),outflow:num(t.outflow),net:num(t.net)};return result;
    },
    async receivables(f,today) {
      const w=period("s","sale_date",f),base=` FROM sales s ${salesPaid} WHERE s.transaction_status='confirmed' AND s.total_amount>COALESCE(pay.paid,0)${w.clause}`;
      const result=await paged(pool,"SELECT COUNT(*) total"+base,"SELECT s.sale_date date,s.invoice_number number,s.customer_name_snapshot customer,s.due_date dueDate,s.total_amount-COALESCE(pay.paid,0) remaining,IF(pay.paid>0,'Cicilan','Menunggu Pembayaran') status,(s.due_date<?) overdue"+base+" ORDER BY s.due_date,s.id LIMIT ? OFFSET ?",w.params,f,[today,...w.params]);const [[t]]=await pool.execute("SELECT COALESCE(SUM(s.total_amount-COALESCE(pay.paid,0)),0) total"+base,w.params);result.rows=result.rows.map(r=>({...dateRow(r),dueDate:String(r.dueDate).slice(0,10),remaining:num(r.remaining),overdue:Boolean(r.overdue)}));result.totals={total:num(t.total)};return result;
    },
    async payables(f) {
      const w=period("p","purchase_date",f),base=` FROM purchases p ${purchasesPaid} WHERE p.transaction_status='confirmed' AND p.total_amount>COALESCE(pay.paid,0)${w.clause}`;
      const result=await paged(pool,"SELECT COUNT(*) total"+base,"SELECT p.purchase_date date,p.purchase_number number,p.supplier_name_snapshot supplier,p.total_amount total,COALESCE(pay.paid,0) paid,p.total_amount-COALESCE(pay.paid,0) remaining"+base+" ORDER BY p.purchase_date,p.id LIMIT ? OFFSET ?",w.params,f);const [[t]]=await pool.execute("SELECT COALESCE(SUM(p.total_amount-COALESCE(pay.paid,0)),0) total"+base,w.params);result.rows=result.rows.map(r=>({...dateRow(r),total:num(r.total),paid:num(r.paid),remaining:num(r.remaining)}));result.totals={total:num(t.total)};return result;
    },
    async grossProfit(f) {
      const w=period("s","sale_date",f),agg=" JOIN (SELECT sale_id,SUM(quantity*unit_price) revenue,SUM(quantity*unit_cost_snapshot) cost FROM sale_items GROUP BY sale_id) i ON i.sale_id=s.id",base=` FROM sales s${agg} WHERE s.transaction_status='confirmed'${w.clause}`;
      const result=await paged(pool,"SELECT COUNT(*) total"+base,"SELECT s.sale_date date,s.invoice_number number,s.customer_name_snapshot customer,i.revenue-s.discount_amount revenueExTax,i.cost,i.revenue-s.discount_amount-i.cost estimatedProfit"+base+" ORDER BY s.sale_date,s.id LIMIT ? OFFSET ?",w.params,f);const [[t]]=await pool.execute("SELECT COALESCE(SUM(i.revenue-s.discount_amount),0) revenueExTax,COALESCE(SUM(i.cost),0) cost,COALESCE(SUM(i.revenue-s.discount_amount-i.cost),0) estimatedProfit"+base,w.params);result.rows=result.rows.map(r=>({...dateRow(r),revenueExTax:num(r.revenueExTax),cost:num(r.cost),estimatedProfit:num(r.estimatedProfit)}));result.totals={revenueExTax:num(t.revenueExTax),cost:num(t.cost),estimatedProfit:num(t.estimatedProfit)};return result;
    },
    async inventory(f) {
      const base=" FROM products p LEFT JOIN inventory_movements m ON m.product_id=p.id WHERE p.is_archived=FALSE",rowsSql="SELECT p.product_code code,p.product_name name,COALESCE(SUM(m.quantity_delta),0) stock,p.minimum_stock minimum,p.unit_name unit,IF(COALESCE(SUM(m.quantity_delta),0)<=p.minimum_stock,'Stok rendah','Aman') status"+base+" GROUP BY p.id,p.product_code,p.product_name,p.minimum_stock,p.unit_name ORDER BY p.product_name,p.id LIMIT ? OFFSET ?";
      const result=await paged(pool,"SELECT COUNT(*) total FROM products WHERE is_archived=FALSE",rowsSql,[],f);const [[t]]=await pool.execute("SELECT COUNT(*) totalProducts,COALESCE(SUM(lowStock),0) lowStock,COALESCE(SUM(stock),0) units FROM (SELECT p.id,COALESCE(SUM(m.quantity_delta),0)<=p.minimum_stock lowStock,COALESCE(SUM(m.quantity_delta),0) stock FROM products p LEFT JOIN inventory_movements m ON m.product_id=p.id WHERE p.is_archived=FALSE GROUP BY p.id,p.minimum_stock) q");result.rows=result.rows.map(r=>({...r,stock:num(r.stock),minimum:num(r.minimum)}));result.totals={totalProducts:num(t.totalProducts),lowStock:num(t.lowStock),units:num(t.units)};return result;
    },
  };
}
