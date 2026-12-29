import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock, ArrowRight } from "lucide-react";
import { Button } from "../../../components/common/Button";

const PLAN_LABELS = {
  starter: "Starter",
  professional: "Professional",
  enterprise: "Enterprise",
};

export function UpgradeRequiredPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const requiredPlan = String(location.state?.requiredPlan || "starter").toLowerCase();
  const fromPath = location.state?.from || "/dashboard";
  const label = PLAN_LABELS[requiredPlan] || requiredPlan;

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="max-w-lg w-full text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Upgrade required
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            This module is available on the <span className="font-medium text-slate-900">{label}</span> plan
            and above. Your current subscription does not include it yet.
          </p>
          {fromPath && fromPath !== "/dashboard" && (
            <p className="text-xs text-slate-500">
              Attempted path: <code className="text-slate-700">{fromPath}</code>
            </p>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={() => navigate("/billing")}>
            View plans
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center h-10 px-4 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
