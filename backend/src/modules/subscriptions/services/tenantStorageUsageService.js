import getTenantModel from "../../../core/utils/getTenantModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import { invoiceSchema } from "../../finance/models/invoiceModel.js";
import { expenseSchema } from "../../finance/models/expenseModel.js";
import { purchaseOrderSchema } from "../../inventory/models/purchaseOrderModel.js";
import { candidateSchema } from "../../recruitment/models/candidateModel.js";

const toBytes = (value) => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

const parseEmployeeDocument = (raw) => {
    if (!raw || typeof raw !== "string") return null;
    if (!raw.startsWith("cloudinary:")) return null;
    try {
        return JSON.parse(raw.slice("cloudinary:".length));
    } catch {
        return null;
    }
};

/**
 * Sum stored upload sizes across known tenant media collections.
 * Files uploaded before size was persisted count as 0 (no invented values).
 */
const getTenantStorageUsageBytes = async (tenantConnection, tenantId) => {
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const Invoice = getTenantModel(tenantConnection, "Invoice", invoiceSchema);
    const Expense = getTenantModel(tenantConnection, "Expense", expenseSchema);
    const PurchaseOrder = getTenantModel(tenantConnection, "PurchaseOrder", purchaseOrderSchema);
    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);

    const [employees, invoices, expenses, purchaseOrders, candidates] = await Promise.all([
        Employee.find({ tenantId }).select("documents").lean().catch(() => []),
        Invoice.find({ tenantId, attachment: { $ne: null } }).select("attachment").lean().catch(() => []),
        Expense.find({ tenantId, receipt: { $ne: null } }).select("receipt").lean().catch(() => []),
        PurchaseOrder.find({ tenantId, "attachments.0": { $exists: true } })
            .select("attachments")
            .lean()
            .catch(() => []),
        Candidate.find({ tenantId, "resumeMetadata.publicId": { $exists: true, $ne: null } })
            .select("resumeMetadata")
            .lean()
            .catch(() => []),
    ]);

    let bytes = 0;

    for (const employee of employees) {
        for (const raw of employee.documents || []) {
            const doc = parseEmployeeDocument(raw);
            bytes += toBytes(doc?.size);
        }
    }

    for (const invoice of invoices) {
        bytes += toBytes(invoice.attachment?.size);
    }

    for (const expense of expenses) {
        bytes += toBytes(expense.receipt?.size);
    }

    for (const order of purchaseOrders) {
        for (const attachment of order.attachments || []) {
            bytes += toBytes(attachment.size);
        }
    }

    for (const candidate of candidates) {
        bytes += toBytes(candidate.resumeMetadata?.size);
    }

    return bytes;
};

export const bytesToMb = (bytes) => Math.round((Number(bytes) || 0) / (1024 * 1024) * 100) / 100;

export default getTenantStorageUsageBytes;
