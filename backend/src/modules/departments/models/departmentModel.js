import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
    },
    managerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        default: null,
    },
    parentDepartmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department",
        default: null,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true }
);

// Department names must be unique inside a tenant.
departmentSchema.index(
    { tenantId: 1, name: 1 },
    { unique: true }
);

export { departmentSchema };