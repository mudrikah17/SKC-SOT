import { Router } from "express";
import { requireRoles } from "../middleware/auth.js";
export function createFinanceRouter({controller,requireAuth}){
  const router=Router();const finance=requireRoles("Admin Utama","Staf Keuangan");const readers=requireRoles("Admin Utama","Staf Keuangan","Pimpinan");
  router.get("/cash-accounts",requireAuth,readers,controller.accounts);
  router.post("/cash-accounts",requireAuth,finance,controller.createAccount);
  router.get("/cash-accounts/:id",requireAuth,readers,controller.account);
  router.patch("/cash-accounts/:id",requireAuth,finance,controller.updateAccount);
  router.get("/cash-transactions",requireAuth,readers,controller.cashTransactions);
  router.post("/cash-transactions",requireAuth,finance,controller.manualCash);
  router.post("/cash-transactions/transfers",requireAuth,finance,controller.transfer);
  router.get("/purchases/:id/payments",requireAuth,readers,controller.purchasePayments);
  router.post("/purchases/:id/payments",requireAuth,finance,controller.payPurchase);
  router.get("/expense-categories",requireAuth,readers,controller.categories);
  router.post("/expense-categories",requireAuth,finance,controller.createCategory);
  router.get("/expenses",requireAuth,readers,controller.expenses);
  router.post("/expenses",requireAuth,finance,controller.createExpense);
  router.get("/expenses/:id",requireAuth,readers,controller.expense);
  router.patch("/expenses/:id",requireAuth,finance,controller.updateExpense);
  router.post("/expenses/:id/post",requireAuth,finance,controller.postExpense);
  router.post("/expenses/:id/cancel",requireAuth,finance,controller.cancelExpense);
  return router;
}
