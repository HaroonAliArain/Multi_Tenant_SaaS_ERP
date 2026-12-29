import getTenantModel from "../../../core/utils/getTenantModel.js";

import { applicationSchema } from "../../recruitment/models/applicationModel.js";
import { candidateSchema } from "../../recruitment/models/candidateModel.js";
import { interviewSchema } from "../../recruitment/models/interviewModel.js";
import { jobOpeningSchema } from "../../recruitment/models/jobOpeningModel.js";

const getRecruitmentReportService = async ({
    tenantId, tenantConnection
}) => {
    const Application = getTenantModel(tenantConnection, "Application", applicationSchema);
    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);
    const Interview = getTenantModel(tenantConnection, "Interview", interviewSchema);
    const JobOpening = getTenantModel(tenantConnection, "JobOpening", jobOpeningSchema);

    const [jobOpenings, applications, candidates, interviews] = await Promise.all([
        JobOpening.find({ tenantId })
            .sort({ createdAt: 1 })
            .lean(),

        Application.find({ tenantId })
            .sort({ appliedAt: 1 })
            .lean(),

        Candidate.find({ tenantId })
            .sort({ createdAt: 1 })
            .lean(),

        Interview.find({ tenantId })
            .sort({ scheduledAt: 1 })
            .lean(),
    ]);

    const summary = {
        jobOpenings: {
            total: jobOpenings.length,
            draft: 0,
            open: 0,
            paused: 0,
            closed: 0,
            totalVacancies: 0,
        },
        applications: {
            total: applications.length,
            applied: 0,
            screening: 0,
            shortlisted: 0,
            interview: 0,
            selected: 0,
            rejected: 0,
            withdrawn: 0,
        },
        candidates: {
            total: candidates.length,
            active: 0,
            hired: 0,
            rejected: 0,
        },
        interviews: {
            total: interviews.length,
            scheduled: 0,
            completed: 0,
            cancelled: 0,
            rescheduled: 0,
            averageRating: 0,
        },
    };

    const candidateSources = {};
    let totalRating = 0;
    let ratedInterviews = 0;

    jobOpenings.forEach((jobOpening) => {
        if (jobOpening.status === "draft") {
            summary.jobOpenings.draft += 1;
        }

        if (jobOpening.status === "open") {
            summary.jobOpenings.open += 1;
        }

        if (jobOpening.status === "paused") {
            summary.jobOpenings.paused += 1;
        }

        if (jobOpening.status === "closed") {
            summary.jobOpenings.closed += 1;
        }

        summary.jobOpenings.totalVacancies += jobOpening.vacancies || 0;
    });

    applications.forEach((application) => {
        if (application.status === "applied") {
            summary.applications.applied += 1;
        }

        if (application.status === "screening") {
            summary.applications.screening += 1;
        }

        if (application.status === "shortlisted") {
            summary.applications.shortlisted += 1;
        }

        if (application.status === "interview") {
            summary.applications.interview += 1;
        }

        if (application.status === "selected") {
            summary.applications.selected += 1;
        }

        if (application.status === "rejected") {
            summary.applications.rejected += 1;
        }

        if (application.status === "withdrawn") {
            summary.applications.withdrawn += 1;
        }
    });

    candidates.forEach((candidate) => {
        if (candidate.status === "active") {
            summary.candidates.active += 1;
        }

        if (candidate.status === "hired") {
            summary.candidates.hired += 1;
        }

        if (candidate.status === "rejected") {
            summary.candidates.rejected += 1;
        }

        const source = candidate.source || "other";

        if (!candidateSources[source]) {
            candidateSources[source] = 0;
        }

        candidateSources[source] += 1;
    });

    interviews.forEach((interview) => {
        if (interview.status === "scheduled") {
            summary.interviews.scheduled += 1;
        }

        if (interview.status === "completed") {
            summary.interviews.completed += 1;
        }

        if (interview.status === "cancelled") {
            summary.interviews.cancelled += 1;
        }

        if (interview.status === "rescheduled") {
            summary.interviews.rescheduled += 1;
        }

        if (interview.rating !== undefined) {
            totalRating += interview.rating;
            ratedInterviews += 1;
        }
    });

    if (ratedInterviews > 0) {
        summary.interviews.averageRating =
            totalRating / ratedInterviews;
    }

    return {
        summary,
        candidateSources,
        records: {
            jobOpenings,
            applications,
            candidates,
            interviews,
        },
    };
};

export default getRecruitmentReportService;