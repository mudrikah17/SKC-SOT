import { envelope } from "../utils/response.js";
export function createUsersController(service) {
  return {
    list: async(_req,res,next)=>{try{return res.json(envelope(true,"Daftar pengguna",await service.list()));}catch(e){return next(e);}},
    create: async(req,res,next)=>{try{return res.status(201).json(envelope(true,"Profil pengguna dibuat; kredensial server belum diprovisikan",await service.create(req.body??{})));}catch(e){return next(e);}},
    get: async(req,res,next)=>{try{return res.json(envelope(true,"Detail pengguna",await service.get(req.params.id)));}catch(e){return next(e);}},
    update: async(req,res,next)=>{try{return res.json(envelope(true,"Profil pengguna diperbarui",await service.update(req.params.id,req.body??{})));}catch(e){return next(e);}},
    disable: async(req,res,next)=>{try{return res.json(envelope(true,"Pengguna dinonaktifkan",await service.setActive(req.params.id,false)));}catch(e){return next(e);}},
    enable: async(req,res,next)=>{try{return res.json(envelope(true,"Pengguna diaktifkan",await service.setActive(req.params.id,true)));}catch(e){return next(e);}},
  };
}

