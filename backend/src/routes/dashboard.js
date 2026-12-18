import { Router } from "express";
export function createDashboardRouter({ controller, requireAuth }) {
  const router=Router();
  router.get("/dashboard/summary",requireAuth,controller.summary);
  router.get("/dashboard/activities",requireAuth,controller.activities);
  return router;
}
