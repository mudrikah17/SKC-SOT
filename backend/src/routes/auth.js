import { Router } from "express";
import { HttpError } from "../utils/errors.js";
import { envelope } from "../utils/response.js";
const roleNames=["Admin Utama","Admin Operasional","Staf Gudang","Staf Keuangan","Pimpinan"];
export function createAuthRouter({ controller, requireAuth }) {
  const router=Router();
  router.post("/auth/login",controller.loginLimit??((_req,_res,next)=>next()),controller.login);
  router.post("/auth/logout",requireAuth,controller.logout);
  router.get("/auth/me",requireAuth,controller.me);
  router.get("/roles",requireAuth,(req,res,next)=>req.user.role!=="Admin Utama"?next(new HttpError(403,"FORBIDDEN","Peran tidak memiliki akses")):res.json(envelope(true,"Daftar peran",roleNames)));
  return router;
}

