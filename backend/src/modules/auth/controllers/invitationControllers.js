import {
    createInvitation,
    acceptInvitation,
    listInvitations,
    cancelInvitation,
} from "../services/invitationService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const createInvitationController = async (req, res) => {
    const result = await createInvitation({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        invitedBy: req.user.userId || req.user.id,
        email: req.body.email,
        role: req.body.role,
        departmentId: req.body.departmentId,
        designationId: req.body.designationId,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Employee invitation created and dispatched successfully",
        data: result,
    });
};

const acceptInvitationController = async (req, res) => {
    const result = await acceptInvitation({
        tenantId: req.body.tenantId,
        tenantConnection: req.tenantConnection,
        token: req.body.token,
        password: req.body.password,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        phone: req.body.phone,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Invitation accepted and account registered successfully",
        data: result,
    });
};

const listInvitationsController = async (req, res) => {
    const result = await listInvitations({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Invitations retrieved successfully",
        data: result,
    });
};

const cancelInvitationController = async (req, res) => {
    const result = await cancelInvitation({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        invitationId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Invitation cancelled successfully",
        data: result,
    });
};

export {
    createInvitationController,
    acceptInvitationController,
    listInvitationsController,
    cancelInvitationController,
};
