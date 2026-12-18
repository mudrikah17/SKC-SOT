import { HttpError } from "../utils/errors.js";
const money = (value) => Number(value ?? 0);
const periodClause = "(? IS NULL OR sale_date >= ?) AND (? IS NULL OR sale_date <= ?)";
const dateRange = (from, to) => [from ?? null, from ?? null, to ?? null, to ?? null];

export function createDashboardRepository(pool) {
  return {
    async summary({ from, to, today, trendFrom }) {
      const bounds = dateRange(from, to);
      const [[sales]] = await pool.execute(`SELECT COALESCE(SUM(total_amount),0) AS total FROM sales WHERE transaction_status='confirmed' AND ${periodClause}`, bounds);
      const [[purchases]] = await pool.execute(`SELECT COALESCE(SUM(total_amount),0) AS total FROM purchases WHERE transaction_status='confirmed' AND (? IS NULL OR purchase_date >= ?) AND (? IS NULL OR purchase_date <= ?)`, bounds);
      const [[expenses]] = await pool.execute(`SELECT COALESCE(SUM(amount),0) AS total FROM expenses WHERE transaction_status='posted' AND (? IS NULL OR expense_date >= ?) AND (? IS NULL OR expense_date <= ?)`, bounds);
      const [[cash]] = await pool.execute("SELECT COALESCE(SUM(ca.opening_balance + COALESCE(ct.balance,0)),0) AS total FROM cash_accounts ca LEFT JOIN (SELECT account_id, SUM(CASE WHEN direction='in' THEN amount ELSE -amount END) AS balance FROM cash_transactions GROUP BY account_id) ct ON ct.account_id=ca.id");
      const [receivables] = await pool.execute(`SELECT s.id, s.invoice_number AS number, s.customer_name_snapshot AS customer, s.sale_date AS date, s.due_date AS dueDate, s.total_amount - COALESCE(p.paid,0) AS remaining FROM sales s LEFT JOIN (SELECT sale_id, SUM(amount) AS paid FROM sale_payments GROUP BY sale_id) p ON p.sale_id=s.id WHERE s.transaction_status='confirmed' AND s.total_amount > COALESCE(p.paid,0) AND ${periodClause.replaceAll('sale_date','s.sale_date')} ORDER BY s.due_date, s.invoice_number`, bounds);
      const overdue = receivables.filter((row) => String(row.dueDate).slice(0,10) < today);
      const [latest] = await pool.execute("SELECT s.id, s.invoice_number AS number, s.customer_name_snapshot AS customer, s.sale_date AS date, s.total_amount AS total, s.due_date AS dueDate, COALESCE(p.paid,0) AS paid FROM sales s LEFT JOIN (SELECT sale_id, SUM(amount) AS paid FROM sale_payments GROUP BY sale_id) p ON p.sale_id=s.id WHERE s.transaction_status='confirmed' ORDER BY s.sale_date DESC, s.id DESC LIMIT 4");
      const [lowStock] = await pool.execute("SELECT p.id AS productId, p.product_code AS code, p.product_name AS name, COALESCE(SUM(im.quantity_delta),0) AS stock, p.minimum_stock AS minimum FROM products p LEFT JOIN inventory_movements im ON im.product_id=p.id WHERE p.is_archived=FALSE GROUP BY p.id,p.product_code,p.product_name,p.minimum_stock HAVING COALESCE(SUM(im.quantity_delta),0) <= p.minimum_stock ORDER BY p.product_name");
      const [saleTrend] = await pool.execute("SELECT DATE_FORMAT(sale_date,'%Y-%m') AS month, SUM(total_amount) AS total FROM sales WHERE transaction_status='confirmed' AND sale_date >= ? AND sale_date <= ? GROUP BY DATE_FORMAT(sale_date,'%Y-%m')", [trendFrom,today]);
      const [expenseTrend] = await pool.execute("SELECT DATE_FORMAT(expense_date,'%Y-%m') AS month, SUM(amount) AS total FROM expenses WHERE transaction_status='posted' AND expense_date >= ? AND expense_date <= ? GROUP BY DATE_FORMAT(expense_date,'%Y-%m')", [trendFrom,today]);
      const latestRows = latest.map((x) => { const paid = money(x.paid); const total = money(x.total); const dueDate = String(x.dueDate).slice(0,10); const status = paid >= total ? "Lunas" : paid > 0 ? "Cicilan" : "Menunggu Pembayaran"; const overdue = paid < total && dueDate < today; return {...x,total,paid,status,overdue}; });
      return { sales: money(sales.total), purchases: money(purchases.total), expenses: money(expenses.total), cash: money(cash.total), receivables: receivables.map((x) => ({...x, remaining: money(x.remaining)})), overdue: overdue.map((x) => ({...x, remaining: money(x.remaining)})), latest: latestRows, lowStock: lowStock.map((x) => ({...x, stock: money(x.stock), minimum: money(x.minimum)})), saleTrend: saleTrend.map((x) => ({month:x.month,total:money(x.total)})), expenseTrend: expenseTrend.map((x) => ({month:x.month,total:money(x.total)})) };
    },
    async activities(role, limit) {
      const byRole = {
        "Admin Utama": "SELECT * FROM (SELECT 'penjualan' AS type, sale_date AS date, invoice_number AS reference, customer_name_snapshot AS description, total_amount AS amount FROM sales WHERE transaction_status='confirmed' UNION ALL SELECT 'pembelian',purchase_date,purchase_number,supplier_name_snapshot,total_amount FROM purchases WHERE transaction_status='confirmed' UNION ALL SELECT 'biaya',expense_date,id,category_name,amount FROM expenses WHERE transaction_status='posted' UNION ALL SELECT 'persediaan',movement_date,id,reason,quantity_delta FROM inventory_movements) e ORDER BY date DESC LIMIT ?",
        "Admin Operasional": "SELECT * FROM (SELECT 'penjualan' AS type,sale_date AS date,invoice_number AS reference,customer_name_snapshot AS description,total_amount AS amount FROM sales WHERE transaction_status='confirmed' UNION ALL SELECT 'pembelian',purchase_date,purchase_number,supplier_name_snapshot,total_amount FROM purchases WHERE transaction_status='confirmed') e ORDER BY date DESC LIMIT ?",
        "Staf Gudang": "SELECT * FROM (SELECT 'penerimaan' AS type,receipt_date AS date,id AS reference,COALESCE(note,'Penerimaan barang') AS description,arrived_quantity-damaged_quantity AS amount FROM purchase_receipts UNION ALL SELECT 'persediaan',movement_date,id,reason,quantity_delta FROM inventory_movements) e ORDER BY date DESC LIMIT ?",
        "Staf Keuangan": "SELECT * FROM (SELECT 'penerimaan_penjualan' AS type,payment_date AS date,id AS reference,note AS description,amount FROM sale_payments UNION ALL SELECT 'pembayaran_pemasok',payment_date,id,'Pembayaran pemasok',amount FROM purchase_payments UNION ALL SELECT 'biaya',expense_date,id,category_name,amount FROM expenses WHERE transaction_status='posted') e ORDER BY date DESC LIMIT ?",
        "Pimpinan": "SELECT * FROM (SELECT 'penjualan' AS type,sale_date AS date,invoice_number AS reference,customer_name_snapshot AS description,total_amount AS amount FROM sales WHERE transaction_status='confirmed' UNION ALL SELECT 'pembelian',purchase_date,purchase_number,supplier_name_snapshot,total_amount FROM purchases WHERE transaction_status='confirmed' UNION ALL SELECT 'biaya',expense_date,id,category_name,amount FROM expenses WHERE transaction_status='posted' UNION ALL SELECT 'persediaan',movement_date,id,reason,quantity_delta FROM inventory_movements) e ORDER BY date DESC LIMIT ?",
      };
      const sql = byRole[role];
      if (!sql) throw new HttpError(403, "FORBIDDEN", "Peran tidak memiliki akses");
      const [rows] = await pool.execute(sql, [limit]);
      return rows;
    },
  };
}

const ALL = ["sales","purchases","expenses","cash","receivables","overdue","latest","lowStock","saleTrend","expenseTrend"];
const ROLE_FIELDS = {
  "Admin Utama": ALL,
  "Admin Operasional": ["sales","purchases","receivables","overdue","latest","lowStock"],
  "Staf Gudang": ["lowStock"],
  "Staf Keuangan": ["sales","expenses","cash","receivables","overdue","latest","expenseTrend"],
  "Pimpinan": ALL,
};
export function projectDashboard(role, raw) {
  const allowed = ROLE_FIELDS[role];
  if (!allowed) throw new HttpError(403, "FORBIDDEN", "Peran tidak memiliki akses");
  return Object.fromEntries(allowed.map((key) => [key, raw[key]]));
}
export function parseDashboardQuery(query, today = new Date().toISOString().slice(0,10)) {
  const valid = (value) => { if(value===undefined)return true; if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false; const parsed=new Date(`${value}T00:00:00Z`); return !Number.isNaN(parsed.getTime())&&parsed.toISOString().slice(0,10)===value; };
  if (!valid(query.from) || !valid(query.to) || (query.from && query.to && query.from > query.to)) throw new HttpError(400,"VALIDATION_ERROR","Rentang tanggal tidak valid");
  const [year,month] = today.split("-").map(Number);
  const trendFrom = `${new Date(Date.UTC(year,month-6,1)).toISOString().slice(0,7)}-01`;
  return { from: query.from, to: query.to, today, trendFrom };
}
export function parseActivityLimit(value) {
  if (value === undefined) return 10;
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new HttpError(400,"VALIDATION_ERROR","limit harus antara 1 dan 50");
  return limit;
}





