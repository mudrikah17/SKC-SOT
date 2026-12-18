import { envelope } from "../utils/response.js";
export function createSalesController(service){
  return {
    list:async(req,res,next)=>{try{const result=await service.list(req.user.role,req.query);return res.json(envelope(true,"Daftar penjualan",result.data,result.meta));}catch(e){return next(e);}},
    get:async(req,res,next)=>{try{return res.json(envelope(true,"Detail penjualan",await service.get(req.user.role,req.params.id)));}catch(e){return next(e);}},
    create:async(req,res,next)=>{try{return res.status(201).json(envelope(true,"Draf penjualan dibuat",await service.create(req.user.role,req.body??{})));}catch(e){return next(e);}},
    update:async(req,res,next)=>{try{return res.json(envelope(true,"Draf penjualan diperbarui",await service.update(req.user.role,req.params.id,req.body??{})));}catch(e){return next(e);}},
    confirm:async(req,res,next)=>{try{return res.json(envelope(true,"Pengiriman dikonfirmasi",await service.confirm(req.user.role,req.params.id)));}catch(e){return next(e);}},
    cancel:async(req,res,next)=>{try{return res.json(envelope(true,"Penjualan dibatalkan",await service.cancel(req.user.role,req.params.id)));}catch(e){return next(e);}},
    documents:async(req,res,next)=>{try{return res.json(envelope(true,"Dokumen invoice dan surat jalan",await service.documents(req.user.role,req.params.id)));}catch(e){return next(e);}},
    payments:async(req,res,next)=>{try{return res.json(envelope(true,"Riwayat pembayaran",await service.payments(req.user.role,req.params.id)));}catch(e){return next(e);}},
    receivePayment:async(req,res,next)=>{try{return res.status(201).json(envelope(true,"Pembayaran diterima",await service.receivePayment(req.user.role,req.params.id,req.body??{})));}catch(e){return next(e);}},
    billing:async(req,res,next)=>{try{const result=await service.billing(req.user.role,req.query);return res.json(envelope(true,"Daftar piutang penjualan",result.data,result.meta));}catch(e){return next(e);}},
  };
}
