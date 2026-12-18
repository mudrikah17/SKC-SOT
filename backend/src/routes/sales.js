import { Router } from "express";
import { requireRoles } from "../middleware/auth.js";
export function createSalesRouter({controller,requireAuth}){
  const router=Router();const readers=requireRoles("Admin Utama","Admin Operasional","Staf Keuangan","Pimpinan");const managers=requireRoles("Admin Utama","Admin Operasional");const documentReaders=requireRoles("Admin Utama","Admin Operasional","Pimpinan");const billers=requireRoles("Admin Utama","Staf Keuangan");
  router.get("/sales",requireAuth,readers,controller.list);
  router.post("/sales",requireAuth,managers,controller.create);
  router.get("/sales/:id",requireAuth,readers,controller.get);
  router.patch("/sales/:id",requireAuth,managers,controller.update);
  router.post("/sales/:id/confirm",requireAuth,managers,controller.confirm);
  router.post("/sales/:id/cancel",requireAuth,managers,controller.cancel);
  router.get("/sales/:id/documents",requireAuth,documentReaders,controller.documents);
  router.get("/sales/:id/payments",requireAuth,billers,controller.payments);
  router.post("/sales/:id/payments",requireAuth,billers,controller.receivePayment);
  router.get("/billing",requireAuth,billers,controller.billing);
  return router;
}
