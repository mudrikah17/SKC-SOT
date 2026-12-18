import { Router } from "express";
import { requireRoles } from "../middleware/auth.js";
export function createSettingsRouter({controller,requireAuth}){const r=Router(),admin=requireRoles("Admin Utama");r.get("/settings",requireAuth,admin,controller.get);r.patch("/settings",requireAuth,admin,controller.update);r.get("/settings/export",requireAuth,admin,controller.exportBusiness);return r;}
