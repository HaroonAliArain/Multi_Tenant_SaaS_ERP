import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    phone: {
        type: String,
        trim: true,
        maxlength: 30,
        default: "",
    },
    profilePhoto: {
        type: String,
        trim: true,
        default: "",
    },
    departmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department",
        required: true,
    },
    designationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Designation",
        required: true,
    },
    managerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        default: null,
    },
    employeeCode: {
        type: String,
        required: true,
        trim: true,
        uppercase: true,
        maxlength: 50,
    },
    joiningDate: {
        type: Date,
        required: true,
    },
    salary: {
        type: Number,
        required: true,
        min: 0,
    },
    salaryType: {
        type: String,
        required: true,
        enum: ["monthly", "hourly"],
    },
    employmentType: {
        type: String,
        required: true,
        enum: ["full_time", "part_time", "contract"],
    },
    status: {
        type: String,
        required: true,
        enum: ["active", "inactive", "terminated"],
        default: "active",
    },
    address: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
    },
    emergencyContact: {
        name: {
            type: String,
            trim: true,
            maxlength: 100,
            default: "",
        },
        phone: {
            type: String,
            trim: true,
            maxlength: 30,
            default: "",
        },
        relation: {
            type: String,
            trim: true,
            maxlength: 50,
            default: "",
        },
    },
    documents: {
        type: [String],
        default: [],
    },
}, { timestamps: true });

// One User can have only one Employee profile inside a tenant.
employeeSchema.index(
    { tenantId: 1, userId: 1 },
    { unique: true }
);

// Employee code must be unique inside a tenant.
employeeSchema.index(
    { tenantId: 1, employeeCode: 1 },
    { unique: true }
);

employeeSchema.index({ tenantId: 1, departmentId: 1 });     // Useful for department-based employee queries.
employeeSchema.index({ tenantId: 1, designationId: 1 });    // Useful for designation-based employee queries.
employeeSchema.index({ tenantId: 1, managerId: 1 });        // Useful for manager/subordinate queries.
employeeSchema.index({ tenantId: 1, status: 1 });           // Useful for active/inactive/terminated employee queries.

export { employeeSchema };