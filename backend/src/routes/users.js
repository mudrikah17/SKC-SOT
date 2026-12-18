import { Router } from "express";
export function createUsersRouter({ controller, requireAuth, requireAdmin }) {
  const router=Router(); router.use(requireAuth,requireAdmin);
  router.get("/users",controller.list); router.post("/users",controller.create);
  router.get("/users/:id",controller.get); router.patch("/users/:id",controller.update);
  router.post("/users/:id/disable",controller.disable); router.post("/users/:id/enable",controller.enable);
  return router;
}
