import { envelope } from "../utils/response.js";
export function createDashboardController(service) {
  return {
    summary: async(req,res,next)=>{try{return res.json(envelope(true,"Ringkasan dashboard",await service.summary(req.user.role,req.query)));}catch(e){return next(e);}},
    activities: async(req,res,next)=>{try{return res.json(envelope(true,"Aktivitas terbaru",await service.activities(req.user.role,req.query)));}catch(e){return next(e);}},
  };
}
