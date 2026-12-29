import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import asyncHandler from "../../../core/utils/asyncHandler.js";
import requirePlanMin from "../../../core/middleware/planFeatureMiddleware.js";
import storageLimitMiddleware from "../../../core/middleware/storageLimitMiddleware.js";

// Import Job Opening Routes 
import createJobOpeningController from "../controllers/createJobOpeningController.js";
import getJobOpeningsController from "../controllers/getJobOpeningsController.js";
import getJobOpeningController from "../controllers/getJobOpeningController.js";
import updateJobOpeningController from "../controllers/updateJobOpeningController.js";
import updateJobOpeningStatusController from "../controllers/updateJobOpeningStatusController.js";
import deleteJobOpeningController from "../controllers/deleteJobOpeningController.js";

import createJobOpeningValidator from "../validators/createJobOpeningValidator.js";
import updateJobOpeningValidator from "../validators/updateJobOpeningValidator.js";
import updateJobOpeningStatusValidator from "../validators/updateJobOpeningStatusValidator.js";

// Imports Candidate Routes
import createCandidateController from "../controllers/createCandidateController.js";
import getCandidatesController from "../controllers/getCandidatesController.js";
import getCandidateController from "../controllers/getCandidateController.js";
import updateCandidateController from "../controllers/updateCandidateController.js";
import updateCandidateStatusController from "../controllers/updateCandidateStatusController.js";
import deleteCandidateController from "../controllers/deleteCandidateController.js";
import candidateResumeUpload from "../middleware/candidateResumeUpload.js";
import {
    uploadCandidateResumeController,
    getCandidateResumeController,
} from "../controllers/candidateResumeController.js";

import createCandidateValidator from "../validators/createCandidateValidator.js";
import updateCandidateValidator from "../validators/updateCandidateValidator.js";
import updateCandidateStatusValidator from "../validators/updateCandidateStatusValidator.js";

// Imports Application Routes
import createApplicationController from "../controllers/createApplicationController.js";
import getApplicationsController from "../controllers/getApplicationsController.js";
import getApplicationController from "../controllers/getApplicationController.js";
import updateApplicationController from "../controllers/updateApplicationController.js";
import updateApplicationStatusController from "../controllers/updateApplicationStatusController.js";
import deleteApplicationController from "../controllers/deleteApplicationController.js";

import createApplicationValidator from "../validators/createApplicationValidator.js";
import updateApplicationValidator from "../validators/updateApplicationValidator.js";
import updateApplicationStatusValidator from "../validators/updateApplicationStatusValidator.js";

// Imports Interview Routes
import createInterviewController from "../controllers/createInterviewController.js";
import getInterviewsController from "../controllers/getInterviewsController.js";
import getInterviewController from "../controllers/getInterviewController.js";
import updateInterviewController from "../controllers/updateInterviewController.js";
import updateInterviewStatusController from "../controllers/updateInterviewStatusController.js";
import deleteInterviewController from "../controllers/deleteInterviewController.js";

import createInterviewValidator from "../validators/createInterviewValidator.js";
import updateInterviewValidator from "../validators/updateInterviewValidator.js";
import updateInterviewStatusValidator from "../validators/updateInterviewStatusValidator.js";

const router = express.Router();

router.use(authMiddleware, tenantContextMiddleware, requirePlanMin("professional"));

// Job Opening EndPoints
router.post("/job-openings", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createJobOpeningValidator), createJobOpeningController);
router.get("/job-openings", authMiddleware, tenantContextMiddleware, getJobOpeningsController);
router.get("/job-openings/:id", authMiddleware, tenantContextMiddleware, getJobOpeningController);
router.patch("/job-openings/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateJobOpeningValidator), updateJobOpeningController);
router.patch("/job-openings/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateJobOpeningStatusValidator), updateJobOpeningStatusController);
router.delete("/job-openings/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteJobOpeningController);

// Candidate EndPoints
router.post("/candidates", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createCandidateValidator), createCandidateController);
router.get("/candidates", authMiddleware, tenantContextMiddleware, getCandidatesController);
router.get("/candidates/:id", authMiddleware, tenantContextMiddleware, getCandidateController);
router.patch("/candidates/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateCandidateValidator), updateCandidateController);
router.patch("/candidates/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateCandidateStatusValidator), updateCandidateStatusController);
router.delete("/candidates/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteCandidateController);

// Candidate Resume Upload & Download Endpoints
router.post("/candidates/:id/resume", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), candidateResumeUpload, storageLimitMiddleware, asyncHandler(uploadCandidateResumeController));
router.get("/candidates/:id/resume", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), asyncHandler(getCandidateResumeController));

// Application EndPoints
router.post("/applications", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createApplicationValidator), createApplicationController);
router.get("/applications", authMiddleware, tenantContextMiddleware, getApplicationsController);
router.get("/applications/:id", authMiddleware, tenantContextMiddleware, getApplicationController);
router.patch("/applications/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateApplicationValidator), updateApplicationController);
router.patch("/applications/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateApplicationStatusValidator), updateApplicationStatusController);
router.delete("/applications/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteApplicationController);

// Interview EndPoints
router.post("/interviews", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createInterviewValidator), createInterviewController);
router.get("/interviews", authMiddleware, tenantContextMiddleware, getInterviewsController);
router.get("/interviews/:id", authMiddleware, tenantContextMiddleware, getInterviewController);
router.patch("/interviews/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateInterviewValidator), updateInterviewController);
router.patch("/interviews/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateInterviewStatusValidator), updateInterviewStatusController);
router.delete("/interviews/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteInterviewController);

export default router;
