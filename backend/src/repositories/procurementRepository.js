const number = (value) => Number(value ?? 0);
const headerProjection = `p.id, p.purchase_number AS number, p.supplier_id AS supplierId, p.supplier_name_snapshot AS supplierName, p.purchase_date AS date, p.transaction_status AS status, p.total_amount AS total, COALESCE(pay.paid,0) AS paid, p.created_at AS createdAt, p.updated_at AS updatedAt`;
const headerFrom = `FROM purchases p LEFT JOIN (SELECT purchase_id, SUM(amount) AS paid FROM purchase_payments GROUP BY purchase_id) pay ON pay.purchase_id=p.id`;
function mapHeader(row) { return { ...row, date: String(row.date).slice(0,10), total: number(row.total), paid: number(row.paid) }; }
function mapItem(row) { return { ...row, quantity: number(row.quantity), unitCost: number(row.unitCost), arrivedQuantity: number(row.arrivedQuantity), saleableReceivedQuantity: number(row.saleableReceivedQuantity) }; }
function mapReceipt(row) { return { ...row, date: String(row.date).slice(0,10), arrivedQuantity: number(row.arrivedQuantity), damagedQuantity: number(row.damagedQuantity) }; }

export function createProcurementRepository(pool) {
  async function readItems(ids, executor = pool) {
    if (!ids.length) return [];
    const marks = ids.map(() => "?").join(",");
    const [rows] = await executor.execute(`SELECT id, purchase_id AS purchaseId, product_id AS productId, product_name_snapshot AS productName, ordered_quantity AS quantity, unit_cost AS unitCost, arrived_quantity AS arrivedQuantity, saleable_received_quantity AS saleableReceivedQuantity FROM purchase_items WHERE purchase_id IN (${marks}) ORDER BY purchase_id, id`, ids);
    return rows.map(mapItem);
  }
  const txMethods = (conn) => ({
    async lockPurchase(id) {
      const [locked] = await conn.execute("SELECT id FROM purchases WHERE id=? FOR UPDATE", [id]);
      if (!locked[0]) return null;
      const [rows] = await conn.execute(`SELECT ${headerProjection} ${headerFrom} WHERE p.id=? LIMIT 1`, [id]);
      return { ...mapHeader(rows[0]), lines: await readItems([id], conn) };
    },
    async lockSupplier(id) {
      const [rows] = await conn.execute("SELECT id, supplier_name AS name, is_archived AS archived FROM suppliers WHERE id=? FOR UPDATE", [id]);
      return rows[0] ?? null;
    },
    async lockProducts(ids) {
      if (!ids.length) return [];
      const marks = ids.map(() => "?").join(",");
      const [rows] = await conn.execute(`SELECT id, product_name AS name, buy_price AS buyPrice, is_archived AS archived FROM products WHERE id IN (${marks}) ORDER BY id FOR UPDATE`, ids);
      return rows.map((row) => ({ ...row, buyPrice: number(row.buyPrice) }));
    },
    async allocatePurchaseNumber() {
      const [settings] = await conn.execute("SELECT setting_value FROM app_settings WHERE setting_key='document_prefixes' FOR UPDATE");
      if (!settings[0]) throw new Error("Pengaturan prefix pembelian tidak tersedia");
      let prefixes = settings[0].setting_value;
      if (typeof prefixes === "string") prefixes = JSON.parse(prefixes);
      const prefix = prefixes?.purchase;
      if (typeof prefix !== "string" || !prefix.trim()) throw new Error("Prefix pembelian tidak valid");
      const [rows] = await conn.execute("SELECT purchase_number AS number FROM purchases WHERE purchase_number LIKE ? FOR UPDATE", [`${prefix.trim()}-%`]);
      const escapedPrefix = `${prefix.trim()}-`;
      let max = 0;
      for (const row of rows) {
        const candidate = String(row.number);
        if (!candidate.startsWith(escapedPrefix)) continue;
        const suffix = candidate.slice(escapedPrefix.length);
        if (/^\d+$/.test(suffix)) max = Math.max(max, Number(suffix));
      }
      if (max >= Number.MAX_SAFE_INTEGER) throw new Error("Nomor pembelian di luar batas aman");
      return `${escapedPrefix}${String(max + 1).padStart(4,"0")}`;
    },
    async insertPurchase(purchase) {
      await conn.execute("INSERT INTO purchases (id,purchase_number,supplier_id,supplier_name_snapshot,purchase_date,transaction_status,total_amount) VALUES (?,?,?,?,?,'draft',?)", [purchase.id,purchase.number,purchase.supplierId,purchase.supplierName,purchase.date,purchase.total]);
      for (const line of purchase.lines) await conn.execute("INSERT INTO purchase_items (id,purchase_id,product_id,product_name_snapshot,ordered_quantity,unit_cost,arrived_quantity,saleable_received_quantity) VALUES (?,?,?,?,?,?,0,0)", [line.id,purchase.id,line.productId,line.productName,line.quantity,line.unitCost]);
    },
    async replaceDraft(purchaseId, fields) {
      await conn.execute("UPDATE purchases SET supplier_id=?,supplier_name_snapshot=?,purchase_date=?,total_amount=? WHERE id=?", [fields.supplierId,fields.supplierName,fields.date,fields.total,purchaseId]);
      await conn.execute("DELETE FROM purchase_items WHERE purchase_id=?", [purchaseId]);
      for (const line of fields.lines) await conn.execute("INSERT INTO purchase_items (id,purchase_id,product_id,product_name_snapshot,ordered_quantity,unit_cost,arrived_quantity,saleable_received_quantity) VALUES (?,?,?,?,?,?,0,0)", [line.id,purchaseId,line.productId,line.productName,line.quantity,line.unitCost]);
    },
    async setPurchaseStatus(id, status) { await conn.execute("UPDATE purchases SET transaction_status=? WHERE id=?", [status,id]); },
    async hasPurchaseDependencies(id) {
      const [rows] = await conn.execute("SELECT (SELECT COUNT(*) FROM purchase_receipts WHERE purchase_id=?) + (SELECT COUNT(*) FROM purchase_payments WHERE purchase_id=?) AS total", [id,id]);
      return number(rows[0].total) > 0;
    },
    async insertReceipt(receipt) {
      await conn.execute("INSERT INTO purchase_receipts (id,purchase_id,purchase_item_id,receipt_date,arrived_quantity,damaged_quantity,note,receiver_user_id,receiver_name_snapshot) VALUES (?,?,?,?,?,?,?,?,?)", [receipt.id,receipt.purchaseId,receipt.purchaseItemId,receipt.date,receipt.arrivedQuantity,receipt.damagedQuantity,receipt.note,receipt.receiverId,receipt.receiverName]);
      await conn.execute("UPDATE purchase_items SET arrived_quantity=arrived_quantity+?, saleable_received_quantity=saleable_received_quantity+? WHERE id=?", [receipt.arrivedQuantity,receipt.saleableQuantity,receipt.purchaseItemId]);
      if (receipt.saleableQuantity > 0) await conn.execute("INSERT INTO inventory_movements (id,product_id,movement_date,movement_type,quantity_delta,reference_id,reason) VALUES (?,?,?,'purchase_receipt',?,?,?)", [receipt.movementId,receipt.productId,receipt.date,receipt.saleableQuantity,receipt.purchaseId,receipt.reason]);
    },
    async stock(productId) {
      const [rows] = await conn.execute("SELECT COALESCE(SUM(quantity_delta),0) AS stock FROM inventory_movements WHERE product_id=?", [productId]);
      return number(rows[0].stock);
    },
    async insertAdjustment(movement) {
      await conn.execute("INSERT INTO inventory_movements (id,product_id,movement_date,movement_type,quantity_delta,reference_id,reason) VALUES (?,?,?,'adjustment',?,?,?)", [movement.id,movement.productId,movement.date,movement.quantity,movement.id,movement.reason]);
    },
  });
  return {
    async transaction(work) {
      const conn = await pool.getConnection();
      try { await conn.beginTransaction(); const result = await work(txMethods(conn)); await conn.commit(); return result; }
      catch (error) { await conn.rollback(); throw error; }
      finally { conn.release(); }
    },
    async listPurchases(filter) {
      const where = []; const params = [];
      if (filter.status) { where.push("p.transaction_status=?"); params.push(filter.status); }
      if (filter.search) { where.push("LOCATE(LOWER(?),LOWER(CONCAT_WS(' ',p.purchase_number,p.supplier_name_snapshot)))>0"); params.push(filter.search); }
      if (filter.from) { where.push("p.purchase_date>=?"); params.push(filter.from); }
      if (filter.to) { where.push("p.purchase_date<=?"); params.push(filter.to); }
      const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [totals] = await pool.execute(`SELECT COUNT(*) AS total ${headerFrom} ${clause}`, params);
      const columns = { date: "p.purchase_date", number: "p.purchase_number", total: "p.total_amount", status: "p.transaction_status" };
      const [rows] = await pool.execute(`SELECT ${headerProjection} ${headerFrom} ${clause} ORDER BY ${columns[filter.sortBy]} ${filter.sortOrder},p.id LIMIT ? OFFSET ?`, [...params,filter.limit,(filter.page-1)*filter.limit]);
      const ids = rows.map((row) => row.id); const items = await readItems(ids);
      const byPurchase = new Map(ids.map((id) => [id, []]));
      for (const item of items) byPurchase.get(item.purchaseId).push(item);
      return { rows: rows.map((row) => ({ ...mapHeader(row), lines: byPurchase.get(row.id) })), total: number(totals[0].total) };
    },
    async getPurchase(id) {
      const [rows] = await pool.execute(`SELECT ${headerProjection} ${headerFrom} WHERE p.id=? LIMIT 1`, [id]);
      if (!rows[0]) return null;
      const lines = await readItems([id]);
      const [receipts] = await pool.execute("SELECT id,purchase_item_id AS purchaseItemId,receipt_date AS date,arrived_quantity AS arrivedQuantity,damaged_quantity AS damagedQuantity,note,receiver_user_id AS receiverId,receiver_name_snapshot AS receiverName FROM purchase_receipts WHERE purchase_id=? ORDER BY receipt_date,id", [id]);
      return { ...mapHeader(rows[0]), lines, receipts: receipts.map(mapReceipt) };
    },
    async inventorySummary() {
      const [rows] = await pool.execute("SELECT p.id AS productId,p.product_code AS code,p.product_name AS name,p.unit_name AS unit,p.minimum_stock AS minimum,COALESCE(SUM(m.quantity_delta),0) AS stock FROM products p LEFT JOIN inventory_movements m ON m.product_id=p.id WHERE p.is_archived=FALSE GROUP BY p.id,p.product_code,p.product_name,p.unit_name,p.minimum_stock ORDER BY p.product_name,p.id");
      return rows.map((row) => { const stock = number(row.stock); const minimum = number(row.minimum); return { ...row, stock, minimum, lowStock: stock <= minimum }; });
    },
    async listMovements(filter) {
      const where = []; const params = [];
      if (filter.productId) { where.push("m.product_id=?"); params.push(filter.productId); }
      if (filter.from) { where.push("m.movement_date>=?"); params.push(filter.from); }
      if (filter.to) { where.push("m.movement_date<=?"); params.push(filter.to); }
      if (filter.type) { where.push("m.movement_type=?"); params.push(filter.type); }
      const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [total] = await pool.execute(`SELECT COUNT(*) AS total FROM inventory_movements m ${clause}`, params);
      const [rows] = await pool.execute(`SELECT m.id,m.product_id AS productId,p.product_code AS productCode,p.product_name AS productName,m.movement_date AS date,m.movement_type AS type,m.quantity_delta AS quantity,m.reference_id AS referenceId,m.reason FROM inventory_movements m JOIN products p ON p.id=m.product_id ${clause} ORDER BY m.movement_date DESC,m.id DESC LIMIT ? OFFSET ?`, [...params,filter.limit,(filter.page-1)*filter.limit]);
      return { rows: rows.map((row) => ({ ...row, date: String(row.date).slice(0,10), quantity: number(row.quantity) })), total: number(total[0].total) };
    },
    async stockCard(productId, filter) {
      const [products] = await pool.execute("SELECT id AS productId,product_code AS code,product_name AS name,unit_name AS unit,minimum_stock AS minimum FROM products WHERE id=?", [productId]);
      if (!products[0]) return null;
      const [rows] = await pool.execute("SELECT id,movement_date AS date,movement_type AS type,quantity_delta AS quantity,reference_id AS referenceId,reason FROM inventory_movements WHERE product_id=? ORDER BY movement_date DESC,id DESC LIMIT ? OFFSET ?", [productId,filter.limit,(filter.page-1)*filter.limit]);
      const [total] = await pool.execute("SELECT COUNT(*) AS total FROM inventory_movements WHERE product_id=?", [productId]);
      const [stock] = await pool.execute("SELECT COALESCE(SUM(quantity_delta),0) AS stock FROM inventory_movements WHERE product_id=?", [productId]);
      return { product: { ...products[0], minimum: number(products[0].minimum), stock: number(stock[0].stock) }, movements: rows.map((row) => ({ ...row, date: String(row.date).slice(0,10), quantity: number(row.quantity) })), total: number(total[0].total) };
    },
  };
}
