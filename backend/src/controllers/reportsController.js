import { envelope } from "../utils/response.js";
export function createReportsController(service){return {get:async(req,res,next)=>{try{const r=await service.get(req.user.role,req.params.kind,req.query);return res.json(envelope(true,"Laporan berhasil dimuat",r.data,{...r.meta,totals:r.totals}));}catch(e){return next(e);}}};}
