import { Link } from "react-router-dom";
import { FileQuestion, Home } from "lucide-react";
import { Button } from "../components/common/Button";

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white p-8 rounded-lg border border-slate-200 shadow-md space-y-4">
        <div className="w-16 h-16 rounded-lg bg-teal-50 text-teal-900 flex items-center justify-center mx-auto">
          <FileQuestion className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">404</h1>
        <h2 className="text-lg font-semibold text-slate-800">Page not found</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          The requested URL does not exist or may have been moved. Please check the address or return to the main workspace.
        </p>
        <div className="pt-2">
          <Link to="/">
            <Button className="w-full" leftIcon={<Home className="w-4 h-4" />}>
              Return to Workspace
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
