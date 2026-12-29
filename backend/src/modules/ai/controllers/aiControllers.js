import aiService from "../services/aiService.js";
import { sendSuccess } from "../../../core/utils/response.js";
import AppError from "../../../core/errors/appError.js";

const createAiController = (operation) => async (req, res) => {
    const data = await aiService[operation]({
        ...req.body,
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
    });
    return sendSuccess(res, { data });
};

const chatController = createAiController("chat");
const reportController = createAiController("generateReport");
const emailController = createAiController("generateEmail");
const resumeController = createAiController("screenResume");
const searchController = createAiController("search");

const guardedReportController = async (req, res) => {
    if (req.body.reportType === "finance" && req.user.role !== "company_owner") {
        throw new AppError("Finance AI reports are restricted to company owners", 403, "FORBIDDEN");
    }
    return reportController(req, res);
};

const analyticsController = async (req, res) => {
    const data = await aiService.analytics({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
    });
    return sendSuccess(res, { data });
};

export {
    analyticsController,
    chatController,
    emailController,
    guardedReportController as reportController,
    resumeController,
    searchController,
};
