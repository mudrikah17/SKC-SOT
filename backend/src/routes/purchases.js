import { Router } from "express";
import { requireRoles } from "../middleware/auth.js";
export function createPurchasesRouter({ controller, requireAuth }) {
  const router = Router();
  const purchaseReaders = requireRoles("Admin Utama","Admin Operasional","Staf Gudang","Staf Keuangan","Pimpinan");
  const purchaseManagers = requireRoles("Admin Utama","Admin Operasional");
  const warehouse = requireRoles("Staf Gudang");
  router.get("/purchases",requireAuth,purchaseReaders,controller.list);
  router.get("/purchases/:id",requireAuth,purchaseReaders,controller.get);
  router.post("/purchases",requireAuth,purchaseManagers,controller.create);
  router.patch("/purchases/:id",requireAuth,purchaseManagers,controller.update);
  router.post("/purchases/:id/confirm",requireAuth,purchaseManagers,controller.confirm);
  router.post("/purchases/:id/cancel",requireAuth,purchaseManagers,controller.cancel);
  router.post("/purchases/:id/receipts",requireAuth,warehouse,controller.receive);
  return router;
}
