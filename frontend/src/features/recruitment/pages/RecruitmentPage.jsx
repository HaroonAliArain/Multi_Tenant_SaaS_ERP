import { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  UserCheck,
  Calendar,
  Plus,
  RefreshCw,
  FileText,
  Upload,
  Video,
  Mail,
  MapPin,
} from "lucide-react";
import { recruitmentApi } from "../api/recruitmentApi";
import { departmentApi } from "../../departments/api/departmentApi";
import { designationApi } from "../../designations/api/designationApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { formatDate, formatDateTime } from "../../../utils/formatters";

const getPayload = (res) => res?.data ?? res;

export function RecruitmentPage() {
  const [activeTab, setActiveTab] = useState("jobs");
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isOpeningResume, setIsOpeningResume] = useState(false);

  // Modals
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  const [isApplicationModalOpen, setIsApplicationModalOpen] = useState(false);
  const [isInterviewModalOpen, setIsInterviewModalOpen] = useState(false);
  const [resumeTarget, setResumeTarget] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [applicationForm, setApplicationForm] = useState({
    candidateId: "",
    jobOpeningId: "",
    coverLetter: "",
  });
  const [interviewForm, setInterviewForm] = useState({
    applicationId: "",
    type: "technical",
    scheduledAt: "",
    duration: 45,
    meetingLink: "",
    location: "",
  });

  // Forms
  const [jobForm, setJobForm] = useState({
    title: "",
    departmentId: "",
    designationId: "",
    description: "",
    requirements: "",
    employmentType: "full_time",
    location: "Remote / Headquarters",
    vacancies: 1,
    salaryMin: "",
    salaryMax: "",
  });

  const [candidateForm, setCandidateForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    experienceYears: 2,
    education: "Bachelor's Degree in Computer Science or related",
    skills: "React, Node.js, REST APIs",
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [jobRes, candRes, appRes, intRes, deptRes, desigRes] = await Promise.allSettled([
        recruitmentApi.getJobOpenings({ limit: 50 }),
        recruitmentApi.getCandidates({ limit: 50 }),
        recruitmentApi.getApplications({ limit: 50 }),
        recruitmentApi.getInterviews({ limit: 50 }),
        departmentApi.getDepartments(),
        designationApi.getDesignations(),
      ]);

      if (jobRes.status === "fulfilled") {
        const j = getPayload(jobRes.value);
        setJobs(Array.isArray(j) ? j : j?.jobOpenings || j?.items || []);
      }
      if (candRes.status === "fulfilled") {
        const c = getPayload(candRes.value);
        setCandidates(Array.isArray(c) ? c : c?.candidates || c?.items || []);
      }
      if (appRes.status === "fulfilled") {
        const a = getPayload(appRes.value);
        setApplications(Array.isArray(a) ? a : a?.applications || a?.items || []);
      }
      if (intRes.status === "fulfilled") {
        const i = getPayload(intRes.value);
        setInterviews(Array.isArray(i) ? i : i?.interviews || i?.items || []);
      }
      if (deptRes.status === "fulfilled") {
        const d = getPayload(deptRes.value);
        setDepartments(Array.isArray(d) ? d : d?.departments || []);
      }
      if (desigRes.status === "fulfilled") {
        const des = getPayload(desigRes.value);
        setDesignations(Array.isArray(des) ? des : des?.designations || des?.data || []);
      }
    } catch (err) {
      setError(err?.message || "Failed to load recruitment records.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Designations filtered by selected department
  const filteredDesignations = designations.filter((d) => {
    if (!jobForm.departmentId) return true;
    const deptId = d.departmentId?._id || d.departmentId?.id || d.departmentId;
    return deptId === jobForm.departmentId;
  });

  // Handle Create Job Opening
  const handleCreateJob = async (e) => {
    e.preventDefault();
    setError("");

    if (!jobForm.departmentId) {
      setError("Please select a department for this job opening.");
      return;
    }

    const designationId =
      jobForm.designationId ||
      filteredDesignations[0]?._id ||
      filteredDesignations[0]?.id;

    if (!designationId) {
      setError("Please select or create a designation for this department first.");
      return;
    }

    try {
      await recruitmentApi.createJobOpening({
        ...jobForm,
        designationId,
        vacancies: Number(jobForm.vacancies) || 1,
        salaryMin: jobForm.salaryMin ? Number(jobForm.salaryMin) : undefined,
        salaryMax: jobForm.salaryMax ? Number(jobForm.salaryMax) : undefined,
      });
      setNotice("Job opening published successfully.");
      setIsJobModalOpen(false);
      setJobForm({
        title: "",
        departmentId: "",
        designationId: "",
        description: "",
        requirements: "",
        employmentType: "full_time",
        location: "Remote / Headquarters",
        vacancies: 1,
        salaryMin: "",
        salaryMax: "",
      });
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to publish job opening.");
    }
  };

  // Handle Create Candidate
  const handleCreateCandidate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await recruitmentApi.createCandidate({
        ...candidateForm,
        experienceYears: Number(candidateForm.experienceYears) || 0,
        skills: candidateForm.skills.split(",").map((s) => s.trim()).filter(Boolean),
      });
      setNotice("Candidate profile added to talent pool.");
      setIsCandidateModalOpen(false);
      setCandidateForm({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        experienceYears: 2,
        education: "Bachelor's Degree in Computer Science or related",
        skills: "React, Node.js, REST APIs",
      });
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to register candidate.");
    }
  };

  // Handle Resume Upload
  const handleUploadResume = async (e) => {
    e.preventDefault();
    if (!resumeFile || !resumeTarget) return;
    setIsUploadingResume(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("resume", resumeFile);
      await recruitmentApi.uploadResume(resumeTarget._id || resumeTarget.id, formData);
      setNotice("Candidate resume uploaded to Cloudinary.");
      setResumeTarget(null);
      setResumeFile(null);
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to upload resume.");
    } finally {
      setIsUploadingResume(false);
    }
  };

  const openResume = async (candidate) => {
    const id = candidate._id || candidate.id;
    if (!id) return;
    setIsOpeningResume(true);
    setError("");
    try {
      const res = await recruitmentApi.getResume(id);
      const data = getPayload(res);
      const url = data?.downloadUrl || data?.url || candidate.resumeUrl;
      if (url) window.open(url, "_blank", "noopener,noreferrer");
      else setError("Resume URL was not returned.");
    } catch (err) {
      if (candidate.resumeUrl) {
        window.open(candidate.resumeUrl, "_blank", "noopener,noreferrer");
      } else {
        setError(err?.message || "Could not open resume.");
      }
    } finally {
      setIsOpeningResume(false);
    }
  };

  const handleCreateApplication = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await recruitmentApi.createApplication({
        candidateId: applicationForm.candidateId,
        jobOpeningId: applicationForm.jobOpeningId,
        coverLetter: applicationForm.coverLetter || undefined,
      });
      setNotice("Application created.");
      setIsApplicationModalOpen(false);
      setApplicationForm({ candidateId: "", jobOpeningId: "", coverLetter: "" });
      loadData();
    } catch (err) {
      setError(err?.message || "Failed to create application.");
    }
  };

  const handleCreateInterview = async (e) => {
    e.preventDefault();
    setError("");
    if (!interviewForm.applicationId || !interviewForm.scheduledAt) {
      setError("Application and interview date/time are required.");
      return;
    }
    try {
      await recruitmentApi.createInterview({
        applicationId: interviewForm.applicationId,
        type: interviewForm.type,
        scheduledAt: new Date(interviewForm.scheduledAt).toISOString(),
        duration: Number(interviewForm.duration) || 45,
        meetingLink: interviewForm.meetingLink || undefined,
        location: interviewForm.location || undefined,
      });
      setNotice("Interview scheduled.");
      setIsInterviewModalOpen(false);
      setInterviewForm({
        applicationId: "",
        type: "technical",
        scheduledAt: "",
        duration: 45,
        meetingLink: "",
        location: "",
      });
      loadData();
    } catch (err) {
      setError(err?.message || "Failed to schedule interview.");
    }
  };

  const candidateLabel = (id) => {
    const cand = candidates.find((c) => (c._id || c.id) === id);
    if (!cand) return String(id || "").slice(-6) || "—";
    return `${cand.firstName || ""} ${cand.lastName || ""}`.trim() || cand.email || "Candidate";
  };

  const jobLabel = (id) => {
    const job = jobs.find((j) => (j._id || j.id) === id);
    return job?.title || String(id || "").slice(-6) || "—";
  };

  const openJobsCount = jobs.filter((j) => j.status === "open").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">Recruitment</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Job openings, applicants, and interview schedule.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === "jobs" && (
            <Button variant="primary" size="sm" onClick={() => setIsJobModalOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Post Opening
            </Button>
          )}
          {activeTab === "candidates" && (
            <Button variant="primary" size="sm" onClick={() => setIsCandidateModalOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Candidate
            </Button>
          )}
          {activeTab === "applications" && (
            <Button variant="primary" size="sm" onClick={() => setIsApplicationModalOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              New Application
            </Button>
          )}
          {activeTab === "interviews" && (
            <Button variant="primary" size="sm" onClick={() => setIsInterviewModalOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Schedule Interview
            </Button>
          )}
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Open Jobs", value: openJobsCount, sub: `${jobs.length} total postings` },
          { label: "Candidates", value: candidates.length, sub: "In pipeline" },
          { label: "Interviews", value: interviews.length, sub: "Scheduled" },
          { label: "Vacancies", value: jobs.reduce((sum, j) => sum + (j.vacancies || 1), 0), sub: "Target headcount" },
        ].map((m, idx) => (
          <div key={idx} className="surface-card p-3">
            <span className="text-[11px] font-medium text-slate-400 block">{m.label}</span>
            <span className="text-lg font-semibold text-slate-900 font-mono block mt-1">{m.value}</span>
            <span className="text-[11px] text-slate-400 block mt-0.5">{m.sub}</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-6">
          {[
            { id: "jobs", label: `Job Openings (${jobs.length})` },
            { id: "candidates", label: `Candidate Directory (${candidates.length})` },
            { id: "applications", label: `Applications (${applications.length})` },
            { id: "interviews", label: `Interview Schedule (${interviews.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-xs font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-slate-900 text-slate-900 font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {/* Tab 1: Job Openings */}
      {!isLoading && activeTab === "jobs" && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">Job Postings & Requisitions</span>
            <Button size="xs" variant="primary" onClick={() => setIsJobModalOpen(true)}>
              <Plus className="w-3 h-3 mr-1" /> New Job Posting
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate- border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Title</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5 text-center">Vacancies</th>
                  <th className="px-4 py-2.5 text-center">Status</th>
                  <th className="px-4 py-2.5">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No active job openings found. Click &apos;New Job Posting&apos; to create one.
                    </td>
                  </tr>
                ) : (
                  jobs.map((job) => (
                    <tr key={job._id || job.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-slate-900">{job.title}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">{job.description}</div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3 text-slate-400" /> {job.location}
                      </td>
                      <td className="px-4 py-2.5 capitalize text-slate-700">{job.employmentType?.replace(/_/g, " ")}</td>
                      <td className="px-4 py-2.5 text-center font-bold text-slate-900">{job.vacancies}</td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge variant={job.status === "open" ? "success" : job.status === "draft" ? "default" : "warning"}>
                          {job.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{formatDate(job.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Candidate Directory */}
      {!isLoading && activeTab === "candidates" && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">Candidate Profiles & Resumes</span>
            <Button size="xs" variant="primary" onClick={() => setIsCandidateModalOpen(true)}>
              <Plus className="w-3 h-3 mr-1" /> Add Candidate
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate- border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Candidate</th>
                  <th className="px-4 py-2.5">Contact</th>
                  <th className="px-4 py-2.5">Experience</th>
                  <th className="px-4 py-2.5">Key Skills</th>
                  <th className="px-4 py-2.5 text-center">Resume</th>
                  <th className="px-4 py-2.5 text-center">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidates.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No candidates registered yet.
                    </td>
                  </tr>
                ) : (
                  candidates.map((cand) => (
                    <tr key={cand._id || cand.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {cand.firstName} {cand.lastName}
                      </td>
                      <td className="px-4 py-2.5 space-y-0.5 text-[11px] text-slate-600">
                        <div className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-slate-400" /> {cand.email}
                        </div>
                        {cand.phone && <div>{cand.phone}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{cand.experienceYears || 0} years</td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(cand.skills || []).slice(0, 3).map((s, idx) => (
                            <span key={idx} className="bg-slate-50 text-slate-700 px-1.5 py-0.5 rounded text-[10px] border border-slate-200">
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {(cand.resumeUrl || cand.resume?.publicId) ? (
                          <button
                            type="button"
                            disabled={isOpeningResume}
                            onClick={() => openResume(cand)}
                            className="inline-flex items-center text-[11px] text-blue-600 hover:underline disabled:opacity-50"
                          >
                            <FileText className="w-3 h-3 mr-1" /> Open CV
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">No CV</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge variant={cand.status === "hired" ? "success" : cand.status === "rejected" ? "danger" : "default"}>
                          {cand.status || "active"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => setResumeTarget(cand)}
                        >
                          <Upload className="w-3 h-3 mr-1" /> Upload CV
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Applications */}
      {!isLoading && activeTab === "applications" && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">Candidate Applications</span>
            <Button size="xs" variant="primary" onClick={() => setIsApplicationModalOpen(true)}>
              <Plus className="w-3 h-3 mr-1" /> New Application
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Candidate</th>
                  <th className="px-4 py-2.5">Job Opening</th>
                  <th className="px-4 py-2.5">Applied</th>
                  <th className="px-4 py-2.5 text-center">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No applications yet. Link a candidate to a job opening.
                    </td>
                  </tr>
                ) : (
                  applications.map((app) => {
                    const appId = app._id || app.id;
                    const candidateId = app.candidateId?._id || app.candidateId;
                    const jobId = app.jobOpeningId?._id || app.jobOpeningId;
                    return (
                      <tr key={appId} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {app.candidateId?.firstName
                            ? `${app.candidateId.firstName} ${app.candidateId.lastName || ""}`
                            : candidateLabel(candidateId)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">
                          {app.jobOpeningId?.title || jobLabel(jobId)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{formatDate(app.createdAt || app.appliedAt)}</td>
                        <td className="px-4 py-2.5 text-center">
                          <select
                            value={app.status || "applied"}
                            onChange={async (e) => {
                              try {
                                await recruitmentApi.updateApplicationStatus(appId, e.target.value);
                                setNotice("Application status updated.");
                                loadData();
                              } catch (err) {
                                setError(err?.message || "Could not update application status.");
                              }
                            }}
                            className="h-7 rounded border border-slate-200 bg-white px-2 text-[11px]"
                          >
                            {["applied", "screening", "interview", "offer", "hired", "rejected"].map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => {
                              setInterviewForm((prev) => ({ ...prev, applicationId: appId }));
                              setIsInterviewModalOpen(true);
                            }}
                          >
                            Schedule
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Interviews */}
      {!isLoading && activeTab === "interviews" && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">Scheduled Interviews</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate- border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Date & Time</th>
                  <th className="px-4 py-2.5">Round / Type</th>
                  <th className="px-4 py-2.5">Duration</th>
                  <th className="px-4 py-2.5">Meeting Link</th>
                  <th className="px-4 py-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {interviews.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No interviews currently scheduled.
                    </td>
                  </tr>
                ) : (
                  interviews.map((intv) => (
                    <tr key={intv._id || intv.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{formatDateTime(intv.scheduledAt)}</td>
                      <td className="px-4 py-2.5 capitalize text-slate-700">{intv.type?.replace(/_/g, " ")}</td>
                      <td className="px-4 py-2.5 text-slate-600">{intv.duration || 45} mins</td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {intv.meetingLink ? (
                          <a
                            href={intv.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-blue-600 hover:underline"
                          >
                            <Video className="w-3 h-3 mr-1" /> Join Meeting
                          </a>
                        ) : (
                          <span className="text-slate-400 text-[11px]">In-person / Not set</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge variant={intv.status === "completed" ? "success" : "warning"}>
                          {intv.status || "scheduled"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Post Job Modal */}
      <Modal
        isOpen={isJobModalOpen}
        onClose={() => setIsJobModalOpen(false)}
        title="Post New Job Opening"
        size="md"
      >
        <form onSubmit={handleCreateJob} className="space-y-3">
          <Input
            label="Job Title"
            placeholder="Senior Full Stack Engineer"
            value={jobForm.title}
            onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <select
                value={jobForm.departmentId}
                onChange={(e) => {
                  setJobForm({ ...jobForm, departmentId: e.target.value, designationId: "" });
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
                required
              >
                <option value="">Select Department...</option>
                {departments.map((d) => (
                  <option key={d._id || d.id} value={d._id || d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
              <select
                value={jobForm.designationId}
                onChange={(e) => setJobForm({ ...jobForm, designationId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
                required
              >
                <option value="">
                  {filteredDesignations.length === 0 ? "No designations available" : "Select Designation..."}
                </option>
                {filteredDesignations.map((des) => (
                  <option key={des._id || des.id} value={des._id || des.id}>
                    {des.title} (Level {des.level})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Employment Type</label>
              <select
                value={jobForm.employmentType}
                onChange={(e) => setJobForm({ ...jobForm, employmentType: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </div>
            <Input
              label="Vacancies"
              type="number"
              min="1"
              value={jobForm.vacancies}
              onChange={(e) => setJobForm({ ...jobForm, vacancies: e.target.value })}
              required
            />
          </div>
          <Input
            label="Location"
            placeholder="e.g. Remote / New York HQ"
            value={jobForm.location}
            onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
            required
          />
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Job Description</label>
            <textarea
              rows={3}
              value={jobForm.description}
              onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              placeholder="Describe core mission and scope of work..."
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Key Requirements</label>
            <textarea
              rows={2}
              value={jobForm.requirements}
              onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              placeholder="Qualifications, technical proficiencies, and experience..."
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsJobModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Publish Opening
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Candidate Modal */}
      <Modal
        isOpen={isCandidateModalOpen}
        onClose={() => setIsCandidateModalOpen(false)}
        title="Register Candidate"
        size="md"
      >
        <form onSubmit={handleCreateCandidate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="First Name"
              placeholder="Alice"
              value={candidateForm.firstName}
              onChange={(e) => setCandidateForm({ ...candidateForm, firstName: e.target.value })}
              required
            />
            <Input
              label="Last Name"
              placeholder="Smith"
              value={candidateForm.lastName}
              onChange={(e) => setCandidateForm({ ...candidateForm, lastName: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Email Address"
              type="email"
              placeholder="alice@example.com"
              value={candidateForm.email}
              onChange={(e) => setCandidateForm({ ...candidateForm, email: e.target.value })}
              required
            />
            <Input
              label="Phone Number"
              placeholder="+1 555-0199"
              value={candidateForm.phone}
              onChange={(e) => setCandidateForm({ ...candidateForm, phone: e.target.value })}
            />
          </div>
          <Input
            label="Years of Experience"
            type="number"
            min="0"
            value={candidateForm.experienceYears}
            onChange={(e) => setCandidateForm({ ...candidateForm, experienceYears: e.target.value })}
          />
          <Input
            label="Skills (Comma-separated)"
            placeholder="React, TypeScript, GraphQL, Docker"
            value={candidateForm.skills}
            onChange={(e) => setCandidateForm({ ...candidateForm, skills: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsCandidateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Candidate
            </Button>
          </div>
        </form>
      </Modal>

      {/* Upload CV Modal */}
      <Modal
        isOpen={Boolean(resumeTarget)}
        onClose={() => setResumeTarget(null)}
        title="Upload Resume Document"
        size="sm"
      >
        <form onSubmit={handleUploadResume} className="space-y-3">
          <p className="text-xs text-slate-500">
            Upload PDF resume for <strong>{resumeTarget?.firstName} {resumeTarget?.lastName}</strong>.
          </p>
          <input
            type="file"
            accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-white hover:file:bg-slate-800"
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setResumeTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isUploadingResume || !resumeFile}>
              {isUploadingResume ? "Uploading..." : "Save Resume"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* New Application Modal */}
      <Modal
        isOpen={isApplicationModalOpen}
        onClose={() => setIsApplicationModalOpen(false)}
        title="Create Application"
        size="md"
      >
        <form onSubmit={handleCreateApplication} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Candidate</label>
            <select
              required
              value={applicationForm.candidateId}
              onChange={(e) => setApplicationForm({ ...applicationForm, candidateId: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
            >
              <option value="">Select candidate...</option>
              {candidates.map((c) => (
                <option key={c._id || c.id} value={c._id || c.id}>
                  {`${c.firstName || ""} ${c.lastName || ""}`.trim() || c.email}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Job Opening</label>
            <select
              required
              value={applicationForm.jobOpeningId}
              onChange={(e) => setApplicationForm({ ...applicationForm, jobOpeningId: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
            >
              <option value="">Select job...</option>
              {jobs.map((j) => (
                <option key={j._id || j.id} value={j._id || j.id}>{j.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Cover Letter (optional)</label>
            <textarea
              rows={3}
              value={applicationForm.coverLetter}
              onChange={(e) => setApplicationForm({ ...applicationForm, coverLetter: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsApplicationModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Application</Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Interview Modal */}
      <Modal
        isOpen={isInterviewModalOpen}
        onClose={() => setIsInterviewModalOpen(false)}
        title="Schedule Interview"
        size="md"
      >
        <form onSubmit={handleCreateInterview} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Application</label>
            <select
              required
              value={interviewForm.applicationId}
              onChange={(e) => setInterviewForm({ ...interviewForm, applicationId: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
            >
              <option value="">Select application...</option>
              {applications.map((app) => {
                const appId = app._id || app.id;
                const candidateId = app.candidateId?._id || app.candidateId;
                const jobId = app.jobOpeningId?._id || app.jobOpeningId;
                return (
                  <option key={appId} value={appId}>
                    {(app.candidateId?.firstName
                      ? `${app.candidateId.firstName} ${app.candidateId.lastName || ""}`
                      : candidateLabel(candidateId))}
                    {" → "}
                    {app.jobOpeningId?.title || jobLabel(jobId)}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Interview Type</label>
              <select
                value={interviewForm.type}
                onChange={(e) => setInterviewForm({ ...interviewForm, type: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="screening">Screening</option>
                <option value="technical">Technical</option>
                <option value="hr">HR</option>
                <option value="final">Final</option>
              </select>
            </div>
            <Input
              label="Duration (minutes)"
              type="number"
              min="15"
              value={interviewForm.duration}
              onChange={(e) => setInterviewForm({ ...interviewForm, duration: e.target.value })}
            />
          </div>
          <Input
            label="Date & Time"
            type="datetime-local"
            required
            value={interviewForm.scheduledAt}
            onChange={(e) => setInterviewForm({ ...interviewForm, scheduledAt: e.target.value })}
          />
          <Input
            label="Meeting Link (optional)"
            placeholder="https://meet.google.com/..."
            value={interviewForm.meetingLink}
            onChange={(e) => setInterviewForm({ ...interviewForm, meetingLink: e.target.value })}
          />
          <Input
            label="Location (optional)"
            placeholder="Office / Remote"
            value={interviewForm.location}
            onChange={(e) => setInterviewForm({ ...interviewForm, location: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsInterviewModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Schedule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
