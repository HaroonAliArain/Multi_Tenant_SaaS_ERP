import { uploadCandidateResume, getCandidateResume } from "../services/candidateResumeService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const uploadCandidateResumeController = async (req, res) => {
    const result = await uploadCandidateResume({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        candidateId: req.params.id,
        file: req.file,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Candidate resume uploaded successfully",
        data: result,
    });
};

const getCandidateResumeController = async (req, res) => {
    const result = await getCandidateResume({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        candidateId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Candidate resume retrieved successfully",
        data: result,
    });
};

export {
    uploadCandidateResumeController,
    getCandidateResumeController,
};
