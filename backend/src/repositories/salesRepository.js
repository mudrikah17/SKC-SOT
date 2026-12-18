const n = (value) => Number(value ?? 0);
const headerProjection = `s.id,s.invoice_number AS invoiceNumber,s.shipment_number AS shipmentNumber,s.customer_id AS customerId,s.customer_name_snapshot AS customer,s.sale_date AS date,s.due_date AS dueDate,s.transaction_status AS transactionStatus,s.discount_amount AS discount,s.tax_rate AS taxRate,s.total_amount AS total,COALESCE(pay.paid,0) AS paid`;
const headerFrom = `FROM sales s LEFT JOIN (SELECT sale_id,SUM(amount) AS paid FROM sale_payments GROUP BY sale_id) pay ON pay.sale_id=s.id`;
function mapHeader(row) {
  const total=n(row.total),paid=n(row.paid);
  return { id:row.id,invoiceNumber:row.invoiceNumber,shipmentNumber:row.shipmentNumber,customerId:row.customerId,customer:row.customer,date:String(row.date).slice(0,10),dueDate:String(row.dueDate).slice(0,10),transactionStatus:row.transactionStatus,discount:n(row.discount),taxRate:n(row.taxRate),total,paid,remaining:Math.max(0,total-paid),paymentStatus:row.transactionStatus==="draft"?"Draf":row.transactionStatus==="cancelled"?"Dibatalkan":paid>=total?"Lunas":paid>0?"Cicilan":"Menunggu Pembayaran" };
}
function mapLine(row) { return { id:row.id,productId:row.productId,productName:row.productName,quantity:n(row.quantity),unitPrice:n(row.unitPrice),unitCost:n(row.unitCost) }; }
function readJson(value) { return typeof value === "string" ? JSON.parse(value) : value; }

export function createSalesRepository(pool) {
  async function getLines(ids,executor=pool) {
    if(!ids.length)return [];
    const marks=ids.map(()=>"?").join(",");
    const [rows]=await executor.execute(`SELECT id,sale_id AS saleId,product_id AS productId,product_name_snapshot AS productName,quantity,unit_price AS unitPrice,unit_cost_snapshot AS unitCost FROM sale_items WHERE sale_id IN (${marks}) ORDER BY sale_id,id`,ids);
    return rows.map(mapLine);
  }
  const txApi=(conn)=>({
    async lockSale(id) {
      const [locks]=await conn.execute("SELECT id FROM sales WHERE id=? FOR UPDATE",[id]); if(!locks[0])return null;
      const [rows]=await conn.execute(`SELECT ${headerProjection} ${headerFrom} WHERE s.id=? LIMIT 1`,[id]);
      const lines=await getLines([id],conn); return {...mapHeader(rows[0]),lines};
    },
    async lockCustomer(id) { const [rows]=await conn.execute("SELECT id,customer_name AS name,is_archived AS archived FROM customers WHERE id=? FOR UPDATE",[id]); return rows[0]??null; },
    async lockProducts(ids) {
      if(!ids.length)return [];
      const marks=ids.map(()=>"?").join(",");
      const [rows]=await conn.execute(`SELECT id,product_name AS name,buy_price AS buyPrice,sell_price AS sellPrice,is_archived AS archived FROM products WHERE id IN (${marks}) ORDER BY id FOR UPDATE`,ids);
      return rows.map((row)=>({...row,buyPrice:n(row.buyPrice),sellPrice:n(row.sellPrice)}));
    },
    async stocks(ids) {
      if(!ids.length)return new Map(); const marks=ids.map(()=>"?").join(",");
      const [rows]=await conn.execute(`SELECT product_id AS productId,quantity_delta AS quantity FROM inventory_movements WHERE product_id IN (${marks}) FOR UPDATE`,ids);
      const stock=new Map(ids.map((id)=>[id,0]));for(const row of rows)stock.set(row.productId,(stock.get(row.productId)??0)+n(row.quantity));return stock;
    },
    async settings() {
      const [rows]=await conn.execute("SELECT setting_key AS settingKey,setting_value AS settingValue FROM app_settings WHERE setting_key IN ('default_tax_rate','document_prefixes') ORDER BY setting_key FOR UPDATE");
      const values=Object.fromEntries(rows.map((row)=>[row.settingKey,readJson(row.settingValue)]));
      const prefixes=values.document_prefixes; const tax=values.default_tax_rate;
      if(!prefixes||typeof prefixes.invoice!=="string"||typeof prefixes.shipment!=="string"||!tax||!Number.isFinite(Number(tax.value)))throw new Error("Pengaturan dokumen atau pajak tidak valid");
      return {invoicePrefix:prefixes.invoice.trim(),shipmentPrefix:prefixes.shipment.trim(),defaultTaxRate:Number(tax.value)};
    },
    async allocateNumbers(settings) {
      const [rows]=await conn.execute("SELECT invoice_number AS invoiceNumber,shipment_number AS shipmentNumber FROM sales FOR UPDATE");
      let sequence=rows.length+1;
      const hasPair=(number)=>rows.some((row)=>row.invoiceNumber===number.invoiceNumber||row.shipmentNumber===number.shipmentNumber);
      let candidate={invoiceNumber:`${settings.invoicePrefix}/${String(sequence).padStart(5,"0")}`,shipmentNumber:`${settings.shipmentPrefix}/${String(sequence).padStart(5,"0")}`};
      while(hasPair(candidate)) { sequence++; if(!Number.isSafeInteger(sequence))throw new Error("Nomor dokumen penjualan di luar batas aman"); candidate={invoiceNumber:`${settings.invoicePrefix}/${String(sequence).padStart(5,"0")}`,shipmentNumber:`${settings.shipmentPrefix}/${String(sequence).padStart(5,"0")}`}; }
      return candidate;
    },
    async insertDraft(sale) {
      await conn.execute("INSERT INTO sales (id,invoice_number,shipment_number,customer_id,customer_name_snapshot,sale_date,due_date,transaction_status,discount_amount,tax_rate,total_amount) VALUES (?,?,?,?,?,?,?,'draft',?,?,?)",[sale.id,sale.invoiceNumber,sale.shipmentNumber,sale.customerId,sale.customer,sale.date,sale.dueDate,sale.discount,sale.taxRate,sale.total]);
      for(const line of sale.lines) await conn.execute("INSERT INTO sale_items (id,sale_id,product_id,product_name_snapshot,quantity,unit_price,unit_cost_snapshot) VALUES (?,?,?,?,?,?,?)",[line.id,sale.id,line.productId,line.productName,line.quantity,line.unitPrice,line.unitCost]);
    },
    async replaceDraft(id,sale) {
      await conn.execute("UPDATE sales SET customer_id=?,customer_name_snapshot=?,sale_date=?,due_date=?,discount_amount=?,tax_rate=?,total_amount=? WHERE id=?",[sale.customerId,sale.customer,sale.date,sale.dueDate,sale.discount,sale.taxRate,sale.total,id]);
      await conn.execute("DELETE FROM sale_items WHERE sale_id=?",[id]);
      for(const line of sale.lines) await conn.execute("INSERT INTO sale_items (id,sale_id,product_id,product_name_snapshot,quantity,unit_price,unit_cost_snapshot) VALUES (?,?,?,?,?,?,?)",[line.id,id,line.productId,line.productName,line.quantity,line.unitPrice,line.unitCost]);
    },
    async setStatus(id,status) { await conn.execute("UPDATE sales SET transaction_status=? WHERE id=?",[status,id]); },
    async paid(saleId) { const [rows]=await conn.execute("SELECT COALESCE(SUM(amount),0) AS paid FROM sale_payments WHERE sale_id=?",[saleId]); return n(rows[0].paid); },
    async insertMovement(movement) { await conn.execute("INSERT INTO inventory_movements (id,product_id,movement_date,movement_type,quantity_delta,reference_id,reason) VALUES (?,?,?,?,?,?,?)",[movement.id,movement.productId,movement.date,movement.type,movement.quantity,movement.referenceId,movement.reason]); },
    async lockAccount(id) { const [rows]=await conn.execute("SELECT id,account_name AS name,is_active AS active FROM cash_accounts WHERE id=? FOR UPDATE",[id]); return rows[0]??null; },
    async insertPayment(payment) {
      await conn.execute("INSERT INTO sale_payments (id,sale_id,account_id,payment_date,amount,note) VALUES (?,?,?,?,?,?)",[payment.id,payment.saleId,payment.accountId,payment.date,payment.amount,payment.note]);
      await conn.execute("INSERT INTO cash_transactions (id,account_id,transaction_date,transaction_type,direction,amount,reference_id,pair_id,category_name,description) VALUES (?,?,?,'sale_receipt','in',?,?,NULL,'Penerimaan penjualan',?)",[payment.cashTransactionId,payment.accountId,payment.date,payment.amount,payment.id,payment.description]);
    },
  });
  return {
    async transaction(work) { const conn=await pool.getConnection(); try { await conn.beginTransaction(); const result=await work(txApi(conn)); await conn.commit(); return result; } catch(error) { await conn.rollback(); throw error; } finally { conn.release(); } },
    async list(filter) {
      const where=[];const params=[];
      if(filter.transactionStatus){where.push("s.transaction_status=?");params.push(filter.transactionStatus);}
      if(filter.customerId){where.push("s.customer_id=?");params.push(filter.customerId);}
      if(filter.from){where.push("s.sale_date>=?");params.push(filter.from);}
      if(filter.to){where.push("s.sale_date<=?");params.push(filter.to);}
      if(filter.search){where.push("LOCATE(LOWER(?),LOWER(CONCAT_WS(' ',s.invoice_number,s.shipment_number,s.customer_name_snapshot)))>0");params.push(filter.search);}
      if(filter.paymentStatus){const expr="CASE WHEN s.transaction_status='draft' THEN 'draft' WHEN s.transaction_status='cancelled' THEN 'cancelled' WHEN COALESCE(pay.paid,0)>=s.total_amount THEN 'paid' WHEN COALESCE(pay.paid,0)>0 THEN 'partial' ELSE 'unpaid' END";where.push(`${expr}=?`);params.push(filter.paymentStatus);}
      if(filter.overdue!==undefined){const expr="(s.transaction_status='confirmed' AND s.due_date<? AND s.total_amount>COALESCE(pay.paid,0))";where.push(filter.overdue?expr:`NOT ${expr}`);params.push(filter.today);}
      const clause=where.length?`WHERE ${where.join(" AND ")}`:"";
      const [totals]=await pool.execute(`SELECT COUNT(*) AS total ${headerFrom} ${clause}`,params);
      const columns={date:"s.sale_date",invoiceNumber:"s.invoice_number",shipmentNumber:"s.shipment_number",customer:"s.customer_name_snapshot",dueDate:"s.due_date",total:"s.total_amount"};
      const [rows]=await pool.execute(`SELECT ${headerProjection} ${headerFrom} ${clause} ORDER BY ${columns[filter.sortBy]} ${filter.sortOrder},s.id DESC LIMIT ? OFFSET ?`,[...params,filter.limit,(filter.page-1)*filter.limit]);
      const ids=rows.map((row)=>row.id);const lines=await getLines(ids);const bySale=new Map(ids.map((id)=>[id,[]]));for(const line of lines)bySale.get(line.saleId).push(line);
      return { rows:rows.map((row)=>({...mapHeader(row),overdue:row.transactionStatus==="confirmed"&&n(row.paid)<n(row.total)&&String(row.dueDate).slice(0,10)<filter.today,lines:bySale.get(row.id)})),total:n(totals[0].total) };
    },
    async get(id) {
      const [rows]=await pool.execute(`SELECT ${headerProjection} ${headerFrom} WHERE s.id=? LIMIT 1`,[id]);if(!rows[0])return null;
      return {...mapHeader(rows[0]),lines:await getLines([id]),overdue:rows[0].transactionStatus==="confirmed"&&n(rows[0].paid)<n(rows[0].total)&&String(rows[0].dueDate).slice(0,10)<new Date().toISOString().slice(0,10)};
    },
    async payments(saleId) {
      const [rows]=await pool.execute("SELECT p.id,p.sale_id AS saleId,p.payment_date AS date,p.account_id AS accountId,a.account_name AS accountName,p.amount,p.note FROM sale_payments p JOIN cash_accounts a ON a.id=p.account_id WHERE p.sale_id=? ORDER BY p.payment_date,p.id",[saleId]);
      return rows.map((row)=>({...row,date:String(row.date).slice(0,10),amount:n(row.amount)}));
    },
    async documents(id) {
      const sale=await this.get(id);if(!sale)return null;
      const [companyRows]=await pool.execute("SELECT setting_value FROM app_settings WHERE setting_key='company' LIMIT 1");
      let company=companyRows[0]?.setting_value??{};if(typeof company==="string")company=JSON.parse(company);
      return {company,sale,documents:[{type:"shipment",number:sale.shipmentNumber,date:sale.date,customer:sale.customer,lines:sale.lines},{type:"invoice",number:sale.invoiceNumber,date:sale.date,dueDate:sale.dueDate,customer:sale.customer,lines:sale.lines,discount:sale.discount,taxRate:sale.taxRate,total:sale.total,paid:sale.paid,remaining:sale.remaining}]};
    },
    async billing(filter) {
      const where=["s.transaction_status='confirmed'","s.total_amount>COALESCE(pay.paid,0)"];const params=[];
      if(filter.customerId){where.push("s.customer_id=?");params.push(filter.customerId);}
      if(filter.from){where.push("s.due_date>=?");params.push(filter.from);}
      if(filter.to){where.push("s.due_date<=?");params.push(filter.to);}
      if(filter.search){where.push("LOCATE(LOWER(?),LOWER(CONCAT_WS(' ',s.invoice_number,s.shipment_number,s.customer_name_snapshot)))>0");params.push(filter.search);}
      const clause=`WHERE ${where.join(" AND ")}`;
      const [total]=await pool.execute(`SELECT COUNT(*) AS total ${headerFrom} ${clause}`,params);
      const [rows]=await pool.execute(`SELECT ${headerProjection} ${headerFrom} ${clause} ORDER BY s.due_date,s.invoice_number LIMIT ? OFFSET ?`,[...params,filter.limit,(filter.page-1)*filter.limit]);
      return {rows:rows.map((row)=>({...mapHeader(row),overdue:String(row.dueDate).slice(0,10)<filter.today})),total:n(total[0].total)};
    },
  };
}
