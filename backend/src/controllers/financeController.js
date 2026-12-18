import { envelope } from "../utils/response.js";
export function createFinanceController(service){
  return {
    accounts:async(req,res,next)=>{try{return res.json(envelope(true,"Daftar akun kas dan bank",await service.accounts(req.user.role)));}catch(e){return next(e);}},
    account:async(req,res,next)=>{try{return res.json(envelope(true,"Detail akun",await service.account(req.user.role,req.params.id)));}catch(e){return next(e);}},
    createAccount:async(req,res,next)=>{try{return res.status(201).json(envelope(true,"Akun dibuat",await service.createAccount(req.user.role,req.body??{})));}catch(e){return next(e);}},
    updateAccount:async(req,res,next)=>{try{return res.json(envelope(true,"Akun diperbarui",await service.updateAccount(req.user.role,req.params.id,req.body??{})));}catch(e){return next(e);}},
    cashTransactions:async(req,res,next)=>{try{const result=await service.cashTransactions(req.user.role,req.query);return res.json(envelope(true,"Daftar mutasi kas",result.data,result.meta));}catch(e){return next(e);}},
    manualCash:async(req,res,next)=>{try{return res.status(201).json(envelope(true,"Mutasi kas dicatat",await service.manualCash(req.user.role,req.body??{})));}catch(e){return next(e);}},
    transfer:async(req,res,next)=>{try{return res.status(201).json(envelope(true,"Transfer antar akun dicatat",await service.transfer(req.user.role,req.body??{})));}catch(e){return next(e);}},
    purchasePayments:async(req,res,next)=>{try{return res.json(envelope(true,"Riwayat pembayaran pemasok",await service.purchasePayments(req.user.role,req.params.id)));}catch(e){return next(e);}},
    payPurchase:async(req,res,next)=>{try{return res.status(201).json(envelope(true,"Pembayaran pemasok dicatat",await service.payPurchase(req.user.role,req.params.id,req.body??{})));}catch(e){return next(e);}},
    categories:async(req,res,next)=>{try{return res.json(envelope(true,"Daftar kategori biaya",await service.expenseCategories(req.user.role)));}catch(e){return next(e);}},
    createCategory:async(req,res,next)=>{try{return res.status(201).json(envelope(true,"Kategori biaya dibuat",await service.addExpenseCategory(req.user.role,req.body??{})));}catch(e){return next(e);}},
    expenses:async(req,res,next)=>{try{const result=await service.expenses(req.user.role,req.query);return res.json(envelope(true,"Daftar biaya",result.data,result.meta));}catch(e){return next(e);}},
    expense:async(req,res,next)=>{try{return res.json(envelope(true,"Detail biaya",await service.expense(req.user.role,req.params.id)));}catch(e){return next(e);}},
    createExpense:async(req,res,next)=>{try{return res.status(201).json(envelope(true,"Draf biaya dibuat",await service.createExpense(req.user.role,req.body??{})));}catch(e){return next(e);}},
    updateExpense:async(req,res,next)=>{try{return res.json(envelope(true,"Draf biaya diperbarui",await service.updateExpense(req.user.role,req.params.id,req.body??{})));}catch(e){return next(e);}},
    postExpense:async(req,res,next)=>{try{return res.json(envelope(true,"Biaya diposting",await service.postExpense(req.user.role,req.params.id,req.body??{})));}catch(e){return next(e);}},
    cancelExpense:async(req,res,next)=>{try{return res.json(envelope(true,"Biaya dibatalkan",await service.cancelExpense(req.user.role,req.params.id)));}catch(e){return next(e);}},
  };
}
