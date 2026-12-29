import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, LogIn, LogOut, RefreshCw, Timer } from "lucide-react";
import { employeeApi } from "../../employees/api/employeeApi";
import { attendanceApi } from "../api/attendanceApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { Skeleton } from "../../../components/common/Skeleton";
import { formatDate, formatDateTime } from "../../../utils/formatters";
import { useAuthStore } from "../../../stores/authStore";

const getPayload = (response) => response?.data ?? response;
const getAttendanceRows = (payload) => (
  Array.isArray(payload) ? payload : payload?.attendance || payload?.records || []
);
const getStatusVariant = (status) => ({
  present: "success",
  late: "warning",
  absent: "danger",
  half_day: "info",
  on_leave: "default",
}[status] || "default");
const currentUtcDate = () => new Date().toISOString().slice(0, 10);
const formatElapsed = (milliseconds) => {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
};

export function AttendancePage() {
  const role = useAuthStore((state) => state.user?.role?.toLowerCase());
  const isHr = ["company_owner", "hr_manager"].includes(role);
  const [today, setToday] = useState(null);
  const [myRecords, setMyRecords] = useState([]);
  const [hrRecords, setHrRecords] = useState([]);
  const [report, setReport] = useState(null);
  const [selectedDate, setSelectedDate] = useState(currentUtcDate);
  const [isLoading, setIsLoading] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [clock, setClock] = useState(Date.now());
  const [employeeNameById, setEmployeeNameById] = useState({});

  const resolveEmployeeLabel = (record) => {
    const populated = record?.employeeId;
    if (populated && typeof populated === "object") {
      return (
        populated.name
        || `${populated.firstName || populated.userId?.firstName || ""} ${populated.lastName || populated.userId?.lastName || ""}`.trim()
        || populated.employeeCode
        || employeeNameById[String(populated._id || populated.id || "")]
        || "Employee"
      );
    }
    const id = String(populated || "");
    return employeeNameById[id] || (id ? id.slice(-8) : "Not available");
  };

  const loadAttendance = useCallback(async () => {
    setIsLoading(true);
    setError("");
    const requests = [
      attendanceApi.getMine({ page: 1, limit: 30 }),
    ];
    if (isHr) {
      requests.push(
        attendanceApi.getRecords({ date: selectedDate, page: 1, limit: 50 }),
        attendanceApi.getReport({
          startDate: `${selectedDate.slice(0, 7)}-01`,
          endDate: selectedDate,
        }),
        employeeApi.getEmployees({ limit: 200 })
      );
    }
    try {
      const results = await Promise.allSettled(requests);
      const mineResult = results[0];
      if (mineResult.status === "rejected" && !isHr) throw mineResult.reason;
      const mine = mineResult.status === "fulfilled" ? getPayload(mineResult.value) : null;
      const mineRows = getAttendanceRows(mine);
      setMyRecords(mineRows);
      setToday(mineRows.find((record) => (
        String(record.date || "").slice(0, 10) === currentUtcDate()
      )) || null);
      if (isHr) {
        if (results[1].status === "rejected") throw results[1].reason;
        if (results[2].status === "rejected") throw results[2].reason;
        setHrRecords(getAttendanceRows(getPayload(results[1].value)));
        setReport(getPayload(results[2].value));
        if (results[3]?.status === "fulfilled") {
          const empData = getPayload(results[3].value);
          const list = Array.isArray(empData) ? empData : empData?.employees || [];
          const map = {};
          list.forEach((emp) => {
            const id = String(emp._id || emp.employeeId || emp.id || "");
            if (!id) return;
            map[id] =
              emp.name
              || `${emp.userId?.firstName || emp.firstName || ""} ${emp.userId?.lastName || emp.lastName || ""}`.trim()
              || emp.email
              || emp.employeeCode
              || id.slice(-8);
          });
          setEmployeeNameById(map);
        }
      }
    } catch (requestError) {
      setError(requestError.message || "Could not load attendance records.");
    } finally {
      setIsLoading(false);
    }
  }, [isHr, selectedDate]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  useEffect(() => {
    const interval = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const elapsed = useMemo(() => {
    if (!today?.checkIn) return "00:00:00";
    const start = new Date(today.checkIn).getTime();
    const end = today.checkOut ? new Date(today.checkOut).getTime() : clock;
    return formatElapsed(end - start);
  }, [clock, today]);

  const handlePunch = async (action) => {
    setIsWorking(true);
    setError("");
    setNotice("");
    try {
      if (action === "in") {
        await attendanceApi.checkIn();
        setNotice("You are checked in. Have a productive day!");
      } else {
        await attendanceApi.checkOut();
        setNotice("You are checked out. Your daily hours have been recorded.");
      }
      await loadAttendance();
    } catch (requestError) {
      setError(requestError.message || "Could not update your attendance.");
    } finally {
      setIsWorking(false);
    }
  };

  const summary = report?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Attendance</h1>
          <p className="mt-0.5 text-xs text-slate-500">Track daily hours, clock in and out, and view team records.</p>
        </div>
      </div>

      {error && <Alert type="error" message={error} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="surface-card p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Today</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{formatDate(currentUtcDate())}</p>
            </div>
            <span className="p-2 rounded-lg bg-slate-100 text-slate-600"><Timer className="h-4 w-4" /></span>
          </div>
          <div className="mt-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-4xl font-bold tracking-tight text-slate-900">{elapsed}</p>
              <p className="mt-2 text-xs text-slate-500">
                {today?.checkIn
                  ? `Checked in ${formatDateTime(today.checkIn)}${today.checkOut ? ` · checked out ${formatDateTime(today.checkOut)}` : ""}`
                  : "You haven't checked in today."}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => handlePunch("in")}
                isLoading={isWorking}
                disabled={Boolean(today)}
                leftIcon={<LogIn className="h-4 w-4" />}
              >
                Check In
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => handlePunch("out")}
                isLoading={isWorking}
                disabled={!today?.checkIn || Boolean(today?.checkOut)}
                leftIcon={<LogOut className="h-4 w-4" />}
              >
                Check Out
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-teal-800" />
            <h2 className="text-sm font-semibold text-slate-900">Recent personal records</h2>
          </div>
          {isLoading ? (
            <div className="mt-4 space-y-3"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></div>
          ) : myRecords.length === 0 ? (
            <p className="mt-5 text-xs text-slate-500">No attendance records found yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {myRecords.slice(0, 5).map((record) => (
                <div key={record.attendanceId || record._id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-slate-800">{formatDate(record.date)}</p>
                    <p className="mt-0.5 text-slate-400">
                      {record.checkIn ? new Date(record.checkIn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "No check-in"}
                      {record.checkOut ? ` – ${new Date(record.checkOut).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant={getStatusVariant(record.status)} size="sm">{record.status?.replace("_", " ")}</Badge>
                    <p className="mt-1 text-slate-500">{Number(record.totalHours || 0).toFixed(2)} hrs</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {isHr && (
        <>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              ["Total Logs", summary.totalRecords],
              ["Present", summary.present],
              ["Late", summary.late],
              ["Absent", summary.absent],
              ["Total Hours", Number(summary.totalHours || 0).toFixed(1)],
            ].map(([label, value]) => (
              <div key={label} className="surface-card p-3">
                <span className="text-[11px] font-medium text-slate-400 block">{label}</span>
                <span className="text-lg font-semibold text-slate-900 font-mono block mt-1">{value ?? "–"}</span>
              </div>
            ))}
          </section>

          <section className="surface-card overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wide">Team Records</h2>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <CalendarDays className="h-4 w-4" />
                <span className="sr-only">Filter attendance date</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
                />
              </label>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Employee ID</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Check-in</th>
                    <th className="px-4 py-3">Check-out</th>
                    <th className="px-4 py-3">Hours</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr><td colSpan="6" className="p-5"><Skeleton className="h-8 w-full" /></td></tr>
                  ) : hrRecords.length === 0 ? (
                    <tr><td colSpan="6" className="px-4 py-8 text-center text-slate-500">No attendance records for this date.</td></tr>
                  ) : hrRecords.map((record) => (
                    <tr key={record.attendanceId || record._id}>
                      <td className="px-4 py-3 font-medium text-slate-800">{resolveEmployeeLabel(record)}</td>
                      <td className="px-4 py-3">{formatDate(record.date)}</td>
                      <td className="px-4 py-3">{formatDateTime(record.checkIn)}</td>
                      <td className="px-4 py-3">{formatDateTime(record.checkOut)}</td>
                      <td className="px-4 py-3">{Number(record.totalHours || 0).toFixed(2)}</td>
                      <td className="px-4 py-3"><Badge size="sm" variant={getStatusVariant(record.status)}>{record.status?.replace("_", " ")}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
