import { Link } from "react-router-dom";
import { ShieldX, ArrowLeft } from "lucide-react";
import { Button } from "../components/common/Button";

export function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white p-8 rounded-lg border border-slate-200 shadow-md space-y-4">
        <div className="w-16 h-16 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
          <ShieldX className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">403 Forbidden</h1>
        <h2 className="text-base font-semibold text-slate-800">Access Restricted</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          You do not have the required role permissions to view this domain. If you require access, please contact your company owner or HR administrator.
        </p>
        <div className="pt-2">
          <Link to="/dashboard">
            <Button variant="outline" className="w-full" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
