import { Router } from "express";
import { requireRoles } from "../middleware/auth.js";
export function createMasterRouter({ controllers, requireAuth }) {
  const router = Router();
  const admin = requireRoles("Admin Utama", "Admin Operasional");
  const productsRead = requireRoles("Admin Utama", "Admin Operasional", "Staf Gudang", "Pimpinan");
  for (const [path, key, read] of [["products", "products", productsRead], ["customers", "customers", admin], ["suppliers", "suppliers", admin]]) {
    const controller = controllers[key];
    router.get(`/${path}`, requireAuth, read, controller.list);
    router.get(`/${path}/:id`, requireAuth, read, controller.get);
    router.post(`/${path}`, requireAuth, admin, controller.create);
    router.patch(`/${path}/:id`, requireAuth, admin, controller.update);
    router.post(`/${path}/:id/archive`, requireAuth, admin, controller.archive);
  }
  return router;
}
