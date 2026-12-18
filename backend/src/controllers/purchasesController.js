import { envelope } from "../utils/response.js";
export function createPurchasesController(service) {
  return {
    list: async (req,res,next) => { try { const result = await service.list(req.user.role,req.query); return res.json(envelope(true,"Daftar pembelian",result.data,result.meta)); } catch (e) { return next(e); } },
    get: async (req,res,next) => { try { return res.json(envelope(true,"Detail pembelian",await service.get(req.user.role,req.params.id))); } catch (e) { return next(e); } },
    create: async (req,res,next) => { try { return res.status(201).json(envelope(true,"Draf pembelian dibuat",await service.create(req.user.role,req.body ?? {}))); } catch (e) { return next(e); } },
    update: async (req,res,next) => { try { return res.json(envelope(true,"Draf pembelian diperbarui",await service.update(req.user.role,req.params.id,req.body ?? {}))); } catch (e) { return next(e); } },
    confirm: async (req,res,next) => { try { return res.json(envelope(true,"Pembelian dikonfirmasi",await service.confirm(req.user.role,req.params.id))); } catch (e) { return next(e); } },
    cancel: async (req,res,next) => { try { return res.json(envelope(true,"Pembelian dibatalkan",await service.cancel(req.user.role,req.params.id))); } catch (e) { return next(e); } },
    receive: async (req,res,next) => { try { return res.status(201).json(envelope(true,"Penerimaan barang dicatat",await service.receive(req.user.role,req.user,req.params.id,req.body ?? {}))); } catch (e) { return next(e); } },
  };
}
