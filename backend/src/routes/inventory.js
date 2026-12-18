import { Router } from "express";
import { requireRoles } from "../middleware/auth.js";
export function createInventoryRouter({ controller, requireAuth }) {
  const router = Router();
  const readers = requireRoles("Admin Utama","Admin Operasional","Staf Gudang","Pimpinan");
  const adjusters = requireRoles("Admin Utama","Staf Gudang");
  router.get("/inventory/summary",requireAuth,readers,controller.summary);
  router.get("/inventory/movements",requireAuth,readers,controller.movements);
  router.get("/inventory/products/:id/card",requireAuth,readers,controller.card);
  router.post("/inventory/adjustments",requireAuth,adjusters,controller.adjust);
  return router;
}
