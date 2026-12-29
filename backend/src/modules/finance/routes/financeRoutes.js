import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import asyncHandler from "../../../core/utils/asyncHandler.js";
import requirePlanMin from "../../../core/middleware/planFeatureMiddleware.js";
import storageLimitMiddleware from "../../../core/middleware/storageLimitMiddleware.js";

import createFinanceTransactionController from "../controllers/createFinanceTransactionController.js";
import getFinanceTransactionsController from "../controllers/getFinanceTransactionsController.js";
import getFinanceTransactionController from "../controllers/getFinanceTransactionController.js";
import updateFinanceTransactionController from "../controllers/updateFinanceTransactionController.js";
import updateFinanceTransactionStatusController from "../controllers/updateFinanceTransactionStatusController.js";
import deleteFinanceTransactionController from "../controllers/deleteFinanceTransactionController.js";

import createFinanceTransactionValidator from "../validators/createFinanceTransactionValidator.js";
import updateFinanceTransactionValidator from "../validators/updateFinanceTransactionValidator.js";
import updateFinanceTransactionStatusValidator from "../validators/updateFinanceTransactionStatusValidator.js";
import {
    createInvoiceValidator, updateInvoiceValidator, createExpenseValidator, updateExpenseValidator,
} from "../validators/financeResourceValidators.js";
import {
    createInvoiceController, listInvoicesController, getInvoiceController, updateInvoiceController,
    deleteInvoiceController, sendInvoiceController, markInvoicePaidController, createExpenseController,
    listExpensesController, getExpenseController, updateExpenseController, deleteExpenseController, financeSummaryController,
    financeResourceReportController,
} from "../controllers/financeResourceControllers.js";

import { expenseReceiptUpload, invoiceAttachmentUpload } from "../middleware/financeMediaUpload.js";
import {
    uploadExpenseReceiptController,
    getExpenseReceiptController,
    uploadInvoiceAttachmentController,
    getInvoiceAttachmentController,
} from "../controllers/financeReceiptControllers.js";

const router = express.Router();

router.use(authMiddleware, tenantContextMiddleware, requirePlanMin("professional"));

router.post("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), validateMiddleware(createFinanceTransactionValidator), createFinanceTransactionController);
const tenantAuth = [authMiddleware, tenantContextMiddleware];
const ownerAuth = [...tenantAuth, roleMiddleware("company_owner")];

router.get("/", ...ownerAuth, getFinanceTransactionsController);
router.get("/summary", ...ownerAuth, financeSummaryController);
router.get("/reports", ...ownerAuth, financeResourceReportController);

// Invoices
router.post("/invoices", ...ownerAuth, validateMiddleware(createInvoiceValidator), createInvoiceController);
router.get("/invoices", ...ownerAuth, listInvoicesController);
router.get("/invoices/:id", ...ownerAuth, getInvoiceController);
router.patch("/invoices/:id", ...ownerAuth, validateMiddleware(updateInvoiceValidator), updateInvoiceController);
router.put("/invoices/:id", ...ownerAuth, validateMiddleware(updateInvoiceValidator), updateInvoiceController);
router.delete("/invoices/:id", ...ownerAuth, deleteInvoiceController);
router.post("/invoices/:id/send", ...ownerAuth, sendInvoiceController);
router.put("/invoices/:id/send", ...ownerAuth, sendInvoiceController);
router.patch("/invoices/:id/paid", ...ownerAuth, markInvoicePaidController);
router.put("/invoices/:id/paid", ...ownerAuth, markInvoicePaidController);
router.post("/invoices/:id/attachment", ...ownerAuth, invoiceAttachmentUpload, storageLimitMiddleware, asyncHandler(uploadInvoiceAttachmentController));
router.get("/invoices/:id/attachment", ...ownerAuth, asyncHandler(getInvoiceAttachmentController));

// Expenses
router.post("/expenses", ...ownerAuth, validateMiddleware(createExpenseValidator), createExpenseController);
router.get("/expenses", ...ownerAuth, listExpensesController);
router.get("/expenses/:id", ...ownerAuth, getExpenseController);
router.patch("/expenses/:id", ...ownerAuth, validateMiddleware(updateExpenseValidator), updateExpenseController);
router.put("/expenses/:id", ...ownerAuth, validateMiddleware(updateExpenseValidator), updateExpenseController);
router.delete("/expenses/:id", ...ownerAuth, deleteExpenseController);
router.post("/expenses/:id/receipt", ...ownerAuth, expenseReceiptUpload, storageLimitMiddleware, asyncHandler(uploadExpenseReceiptController));
router.get("/expenses/:id/receipt", ...ownerAuth, asyncHandler(getExpenseReceiptController));

// Transactions
router.get("/:id", ...ownerAuth, getFinanceTransactionController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), validateMiddleware(updateFinanceTransactionValidator), updateFinanceTransactionController);
router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), validateMiddleware(updateFinanceTransactionStatusValidator), updateFinanceTransactionStatusController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), deleteFinanceTransactionController);

export default router;
