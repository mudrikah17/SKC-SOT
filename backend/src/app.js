import express from "express";
import { requestId } from "./middleware/requestId.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { createHealthRouter } from "./routes/health.js";
import { createAuthRepository } from "./repositories/authRepository.js";
import { createUsersRepository } from "./repositories/usersRepository.js";
import { createDashboardRepository } from "./repositories/dashboardRepository.js";
import { createAuthService } from "./services/authService.js";
import { createUsersService } from "./services/usersService.js";
import { createDashboardService } from "./services/dashboardService.js";
import { createRequireAuth, requireRoles } from "./middleware/auth.js";
import { createAuthRouter } from "./routes/auth.js";
import { createAuthController } from "./controllers/authController.js";
import { createUsersRouter } from "./routes/users.js";
import { createUsersController } from "./controllers/usersController.js";
import { createDashboardRouter } from "./routes/dashboard.js";
import { createDashboardController } from "./controllers/dashboardController.js";
import { createProductRepository } from "./repositories/productRepository.js";
import { createCustomerRepository } from "./repositories/customerRepository.js";
import { createSupplierRepository } from "./repositories/supplierRepository.js";
import { createMasterService } from "./services/masterService.js";
import { createMasterController } from "./controllers/masterController.js";
import { createMasterRouter } from "./routes/master.js";
import { createProcurementRepository } from "./repositories/procurementRepository.js";
import { createPurchasesService } from "./services/purchasesService.js";
import { createInventoryService } from "./services/inventoryService.js";
import { createPurchasesController } from "./controllers/purchasesController.js";
import { createInventoryController } from "./controllers/inventoryController.js";
import { createPurchasesRouter } from "./routes/purchases.js";
import { createInventoryRouter } from "./routes/inventory.js";
import { createSalesRepository } from "./repositories/salesRepository.js";
import { createSalesService } from "./services/salesService.js";
import { createSalesController } from "./controllers/salesController.js";
import { createSalesRouter } from "./routes/sales.js";
import { createFinanceRepository } from "./repositories/financeRepository.js";
import { createFinanceService } from "./services/financeService.js";
import { createFinanceController } from "./controllers/financeController.js";
import { createFinanceRouter } from "./routes/finance.js";
import { createReportsRepository } from "./repositories/reportsRepository.js";
import { createReportsService } from "./services/reportsService.js";
import { createReportsController } from "./controllers/reportsController.js";
import { createReportsRouter } from "./routes/reports.js";
import { createSettingsRepository } from "./repositories/settingsRepository.js";
import { createSettingsService } from "./services/settingsService.js";
import { createSettingsController } from "./controllers/settingsController.js";
import { createSettingsRouter } from "./routes/settings.js";
import { createRateLimit } from "./middleware/rateLimit.js";
import { securityHeaders } from "./middleware/securityHeaders.js";

export function createApp({ pool, authConfig }) {
  const app = express();
  app.disable("x-powered-by");
  app.use(securityHeaders);
  app.use(requestId);
  app.use(express.json({ limit: "1mb", strict: true }));
  app.use("/api/v1", createHealthRouter(() => pool.execute("SELECT 1 AS ready")));
  if (authConfig) {
    const authRepository = createAuthRepository(pool);
    const authService = createAuthService({ repository: authRepository, auth: authConfig });
    const requireAuth = createRequireAuth(authService);
    const authController=createAuthController(authService);
    app.use("/api/v1", createAuthRouter({ controller: {...authController,loginLimit:createRateLimit()}, requireAuth }));
    app.use("/api/v1", createDashboardRouter({ controller: createDashboardController(createDashboardService(createDashboardRepository(pool))), requireAuth }));
    app.use("/api/v1", createUsersRouter({ controller: createUsersController(createUsersService(createUsersRepository(pool))), requireAuth, requireAdmin: requireRoles("Admin Utama") }));
    const masterServices = createMasterService({
      products: createProductRepository(pool),
      customers: createCustomerRepository(pool),
      suppliers: createSupplierRepository(pool),
    });
    const masterControllers = Object.fromEntries(["products", "customers", "suppliers"].map((kind) => [kind, createMasterController(masterServices, kind)]));
    app.use("/api/v1", createMasterRouter({ controllers: masterControllers, requireAuth }));
    const procurementRepository = createProcurementRepository(pool);
    app.use("/api/v1", createPurchasesRouter({ controller: createPurchasesController(createPurchasesService(procurementRepository)), requireAuth }));
    app.use("/api/v1", createInventoryRouter({ controller: createInventoryController(createInventoryService(procurementRepository)), requireAuth }));
    app.use("/api/v1", createSalesRouter({ controller: createSalesController(createSalesService(createSalesRepository(pool))), requireAuth }));
    const financeRepository=createFinanceRepository(pool);
    app.use("/api/v1",createFinanceRouter({controller:createFinanceController(createFinanceService(financeRepository,procurementRepository)),requireAuth}));
    app.use("/api/v1",createReportsRouter({controller:createReportsController(createReportsService(createReportsRepository(pool))),requireAuth}));
    app.use("/api/v1",createSettingsRouter({controller:createSettingsController(createSettingsService(createSettingsRepository(pool))),requireAuth}));
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

