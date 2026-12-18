import { Router } from "express";
import { envelope } from "../utils/response.js";

export function createHealthRouter(checkReady) {
  const router = Router();
  router.get("/health", async (req, res) => {
    try {
      await checkReady();
      return res.status(200).json(envelope(true, "Service siap", { status: "ok", database: "up", version: "v1" }));
    } catch {
      return res.status(503).json(envelope(false, "Service belum siap", { status: "unavailable", database: "down", version: "v1" }, { code: "DATABASE_UNAVAILABLE", requestId: req.id }));
    }
  });
  return router;
}
