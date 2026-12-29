import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { invitationSchema } from "../models/invitationModel.js";
import { userSchema } from "../../users/models/userModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import { refreshSessionSchema } from "../models/refreshSessionModel.js";
import { isMailerConfigured } from "../../../config/mailer.js";
import env from "../../../config/env.js";
import { generateAccessToken, generateRefreshToken } from "../../../core/utils/jwt.js";
import logger from "../../../core/utils/logger.js";
import { enqueueNotificationEmails } from "../../../jobs/queueProducers.js";

const INVITATION_EXPIRY_DAYS = 7;

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const createInvitation = async ({
    tenantId,
    tenantConnection,
    invitedBy,
    email,
    role = "employee",
    departmentId,
    designationId,
}) => {
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const existingUser = await User.findOne({ tenantId, email: email.toLowerCase() });

    if (existingUser) {
        throw new AppError(
            "A user with this email already exists in this organization",
            409,
            "USER_ALREADY_EXISTS"
        );
    }

    const Invitation = getTenantModel(tenantConnection, "Invitation", invitationSchema);

    // Cancel existing pending invites for this email
    await Invitation.updateMany(
        { tenantId, email: email.toLowerCase(), status: "pending" },
        { status: "cancelled" }
    );

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    const invitation = await Invitation.create({
        tenantId,
        email: email.toLowerCase(),
        role,
        departmentId: departmentId || null,
        designationId: designationId || null,
        tokenHash,
        expiresAt,
        status: "pending",
        invitedBy,
    });

    const inviteUrl = `${env.clientUrl}/accept-invite?token=${rawToken}&tenantId=${tenantId}`;

    if (isMailerConfigured()) {
        try {
            await enqueueNotificationEmails({
                emails: [{
                    to: email,
                    subject: "You're invited to join the ERP workspace",
                    text: `You have been invited to join the organization ERP workspace as a ${role}. Accept at: ${inviteUrl}`,
                    html: `
                        <h2>Welcome to the Team!</h2>
                        <p>You have been invited to join the organization ERP workspace as a <strong>${role}</strong>.</p>
                        <p><a href="${inviteUrl}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:5px;">Accept Invitation</a></p>
                        <p>This invitation link expires in ${INVITATION_EXPIRY_DAYS} days.</p>
                        <p>If the button doesn't work, copy and paste this link in your browser: ${inviteUrl}</p>
                    `,
                }],
            });
            logger.info("Invitation email queued", { tenantId, email });
        } catch (error) {
            logger.warn("Could not queue invitation email", { email, error: error.message });
        }
    }

    return {
        id: invitation._id,
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expiresAt,
        inviteUrl,
        token: rawToken,
    };
};

const acceptInvitation = async ({
    tenantId,
    tenantConnection,
    token,
    password,
    firstName,
    lastName,
    phone,
}) => {
    const tokenHash = hashToken(token);
    const Invitation = getTenantModel(tenantConnection, "Invitation", invitationSchema);

    const invitation = await Invitation.findOne({
        tenantId,
        tokenHash,
        status: "pending",
    });

    if (!invitation) {
        throw new AppError("Invalid or already accepted invitation token", 400, "INVALID_TOKEN");
    }

    if (new Date() > invitation.expiresAt) {
        invitation.status = "expired";
        await invitation.save();
        throw new AppError("Invitation has expired", 400, "TOKEN_EXPIRED");
    }

    const User = getTenantModel(tenantConnection, "User", userSchema);
    const existingUser = await User.findOne({ tenantId, email: invitation.email });

    if (existingUser) {
        invitation.status = "accepted";
        await invitation.save();
        throw new AppError("User account already exists for this email", 409, "USER_ALREADY_EXISTS");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
        tenantId,
        firstName,
        lastName,
        email: invitation.email,
        passwordHash,
        role: invitation.role,
        isActive: true,
        lastLogin: new Date(),
    });

    // Create Employee record if not existing
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const employeeCode = `EMP-${Date.now().toString().slice(-4)}`;

    const employee = await Employee.create({
        tenantId,
        userId: user._id,
        employeeCode,
        departmentId: invitation.departmentId || null,
        designationId: invitation.designationId || null,
        phone: phone || "",
        status: "active",
        joiningDate: new Date(),
    });

    user.employeeId = employee._id;
    await user.save();

    invitation.status = "accepted";
    await invitation.save();

    // Generate tokens
    const accessToken = generateAccessToken({
        userId: user._id,
        tenantId,
        role: user.role,
    });

    const refreshToken = generateRefreshToken({
        userId: user._id,
        tenantId,
    });

    const RefreshSession = getTenantModel(tenantConnection, "RefreshSession", refreshSessionSchema);
    const refreshTokenHash = hashToken(refreshToken);

    await RefreshSession.create({
        userId: user._id,
        refreshTokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return {
        user: {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            employeeId: employee._id,
            profilePhoto: user.profilePhoto || employee.profilePhoto || "",
        },
        tokens: {
            accessToken,
            refreshToken,
        },
    };
};

const listInvitations = async ({ tenantId, tenantConnection }) => {
    const Invitation = getTenantModel(tenantConnection, "Invitation", invitationSchema);
    const invites = await Invitation.find({ tenantId })
        .sort({ createdAt: -1 })
        .lean();

    return invites.map((inv) => ({
        id: inv._id,
        email: inv.email,
        role: inv.role,
        status: inv.status,
        expiresAt: inv.expiresAt,
        createdAt: inv.createdAt,
    }));
};

const cancelInvitation = async ({ tenantId, tenantConnection, invitationId }) => {
    const Invitation = getTenantModel(tenantConnection, "Invitation", invitationSchema);
    const invitation = await Invitation.findOneAndUpdate(
        { _id: invitationId, tenantId, status: "pending" },
        { status: "cancelled" },
        { new: true }
    );

    if (!invitation) {
        throw new AppError("Pending invitation not found", 404, "NOT_FOUND");
    }

    return { id: invitation._id, status: invitation.status };
};

export {
    createInvitation,
    acceptInvitation,
    listInvitations,
    cancelInvitation,
};
