import { envelope } from "../utils/response.js";
export function createInventoryController(service) {
  return {
    summary: async (req,res,next) => { try { return res.json(envelope(true,"Ringkasan persediaan",await service.summary(req.user.role))); } catch (e) { return next(e); } },
    movements: async (req,res,next) => { try { const result = await service.movements(req.user.role,req.query); return res.json(envelope(true,"Riwayat pergerakan persediaan",result.data,result.meta)); } catch (e) { return next(e); } },
    card: async (req,res,next) => { try { const result = await service.card(req.user.role,req.params.id,req.query); return res.json(envelope(true,"Kartu stok produk",{ product: result.product, movements: result.movements },result.meta)); } catch (e) { return next(e); } },
    adjust: async (req,res,next) => { try { return res.status(201).json(envelope(true,"Penyesuaian stok dicatat",await service.adjust(req.user.role,req.body ?? {}))); } catch (e) { return next(e); } },
  };
}
