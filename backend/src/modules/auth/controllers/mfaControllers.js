import { sendSuccess } from "../../../core/utils/response.js";
import {
    completeAdminMfaEnrollment,
    completeTenantMfaEnrollment,
    startAdminMfaEnrollment,
    startTenantMfaEnrollment,
    verifyAdminMfaLogin,
    verifyTenantMfaLogin,
} from "../services/mfaService.js";

const startTenantEnrollmentController = async (req, res) => {
    const data = await startTenantMfaEnrollment({
        tenantConnection: req.tenantConnection,
        tenantId: req.mfa.tenantId,
        userId: req.mfa.userId,
    });
    return sendSuccess(res, { message: "MFA enrollment started", data });
};

const completeTenantEnrollmentController = async (req, res) => {
    const data = await completeTenantMfaEnrollment({
        tenantConnection: req.tenantConnection,
        tenantId: req.mfa.tenantId,
        userId: req.mfa.userId,
        code: req.body.code,
    });
    data.user.companyName = req.tenant.companyName;
    data.user.tenantName = req.tenant.companyName;
    data.user.plan = String(req.tenant.plan || "free").toLowerCase().split("-")[0];

    return sendSuccess(res, {
        message: "MFA enabled and login successful",
        data,
    });
};

const verifyTenantMfaController = async (req, res) => {
    const data = await verifyTenantMfaLogin({
        tenantConnection: req.tenantConnection,
        tenantId: req.mfa.tenantId,
        userId: req.mfa.userId,
        code: req.body.code,
    });
    data.user.companyName = req.tenant.companyName;
    data.user.tenantName = req.tenant.companyName;
    data.user.plan = String(req.tenant.plan || "free").toLowerCase().split("-")[0];

    return sendSuccess(res, { message: "Login successful", data });
};

const startAdminEnrollmentController = async (req, res) => {
    const data = await startAdminMfaEnrollment({ adminId: req.mfa.userId });
    return sendSuccess(res, { message: "MFA enrollment started", data });
};

const completeAdminEnrollmentController = async (req, res) => {
    const data = await completeAdminMfaEnrollment({
        adminId: req.mfa.userId,
        code: req.body.code,
    });
    return sendSuccess(res, {
        message: "MFA enabled and login successful",
        data,
    });
};

const verifyAdminMfaController = async (req, res) => {
    const data = await verifyAdminMfaLogin({
        adminId: req.mfa.userId,
        code: req.body.code,
    });
    return sendSuccess(res, { message: "Login successful", data });
};

export {
    completeAdminEnrollmentController,
    completeTenantEnrollmentController,
    startAdminEnrollmentController,
    startTenantEnrollmentController,
    verifyAdminMfaController,
    verifyTenantMfaController,
};
