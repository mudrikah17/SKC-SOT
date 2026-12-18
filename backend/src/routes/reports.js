import { Router } from "express";
import { requireRoles } from "../middleware/auth.js";
export function createReportsRouter({controller,requireAuth}){const r=Router();r.get("/reports/:kind",requireAuth,requireRoles("Admin Utama","Admin Operasional","Staf Keuangan","Pimpinan"),controller.get);return r;}
