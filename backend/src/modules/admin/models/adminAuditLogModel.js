import mongoose from "mongoose";

const adminAuditLogSchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Admin",
        required: true,
        index: true,
    },
    adminEmail: {
        type: String,
        trim: true,
        lowercase: true,
    },
    action: {
        type: String,
        required: true,
        index: true,
    },
    targetType: {
        type: String,
        enum: ["tenant", "subscription_plan", "admin", "system"],
        default: "tenant",
        index: true,
    },
    targetId: {
        type: String,
        required: true,
        index: true,
    },
    details: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
    },
    ipAddress: {
        type: String,
        trim: true,
        default: "",
    },
}, { timestamps: { createdAt: true, updatedAt: false } });

adminAuditLogSchema.index({ createdAt: -1 });

const AdminAuditLog = mongoose.models.AdminAuditLog || mongoose.model("AdminAuditLog", adminAuditLogSchema);

export { adminAuditLogSchema };
export default AdminAuditLog;
