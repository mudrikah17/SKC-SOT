import test from "node:test";
import assert from "node:assert/strict";
import { createDashboardService } from "../src/services/dashboardService.js";
test("dashboard service melengkapi enam bulan kosong tanpa mengarang transaksi",async()=>{const service=createDashboardService({summary:async()=>({saleTrend:[{month:"2026-12",total:500}],expenseTrend:[]})},()=>new Date("2026-12-08T00:00:00Z"));const value=await service.summary("Admin Utama",{});assert.deepEqual(value.saleTrend,[{month:"2026-07",total:0},{month:"2026-08",total:0},{month:"2026-09",total:0},{month:"2026-10",total:0},{month:"2026-11",total:0},{month:"2026-12",total:500}]);assert.equal(value.expenseTrend.length,6);});
