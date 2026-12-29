import mongoose from "mongoose";

const tenantSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        unique: true,
        index: true,
        trim: true,
    },
    companyName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150,
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        index: true,
        trim: true,
        lowercase: true,
        maxlength: 100,
    },
    databaseName: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    status: {
        type: String,
        enum: ["pending", "active", "suspended", "deleted"],
        default: "pending",
        index: true,
    },
    plan: {
        type: String,
        enum: ["free", "starter", "professional", "enterprise"],
        default: "free",
    },
}, { timestamps: true });

const Tenant = mongoose.model("Tenant", tenantSchema);

export default Tenant;