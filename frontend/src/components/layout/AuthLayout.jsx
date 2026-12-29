import { Outlet, Link } from "react-router-dom";
import { Building2, ShieldCheck, LockKeyhole } from "lucide-react";

export function AuthLayout({ title, subtitle }) {
  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-slate-50 text-slate-800">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 group">
          <div className="w-11 h-11 rounded-lg bg-teal-800 flex items-center justify-center text-white">
            <Building2 className="w-6 h-6" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900">
            Cloud<span className="text-teal-800">ERP</span>
          </span>
        </Link>

        {title && (
          <h2 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h2>
        )}
        {subtitle && (
          <p className="mt-2 text-sm text-slate-600">
            {subtitle}
          </p>
        )}
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white text-slate-900 py-8 px-6 shadow-md rounded-lg sm:px-10 border border-slate-200">
          <Outlet />
        </div>

        <div className="mt-6 flex items-center justify-center gap-6 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-teal-800" />
            Tenant-scoped workspace
          </span>
          <span className="inline-flex items-center gap-1.5">
            <LockKeyhole className="w-4 h-4 text-teal-800" />
            Secure sign-in
          </span>
        </div>
        <nav aria-label="Legal" className="mt-5 flex justify-center gap-5 text-xs text-slate-600">
          <Link className="underline-offset-4 hover:underline" to="/terms">Terms of Service</Link>
          <Link className="underline-offset-4 hover:underline" to="/privacy">Privacy Policy</Link>
        </nav>
      </div>
    </div>
  );
}
