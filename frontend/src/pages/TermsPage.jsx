import { Link } from "react-router-dom";
import { ArrowLeft, Shield } from "lucide-react";
import { Button } from "../components/common/Button";

export function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-lg p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-bold text-slate-900">Terms of Service</h1>
          </div>
          <Link to="/">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back
            </Button>
          </Link>
        </div>

        <p role="note" className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Draft template: review the operating company, jurisdiction, billing terms, and support contact before publishing.
        </p>

        <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">1. Acceptance of Terms</h2>
            <p>
              By accessing or using the Multi-Tenant Cloud ERP system, your organization agrees to comply with these terms, governing access to platform modules, tenant database storage, and operational APIs.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">2. Workspace Data and Administration</h2>
            <p>
              Workspace records are associated with an organization, and access is managed through the account roles and permissions provided by the service. Organization administrators are responsible for managing workforce records and access within their workspace.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">3. Authentication and Security Responsibilities</h2>
            <p>
              Users are responsible for safeguarding credentials and session tokens. Administrative accounts must promptly revoke access for departed personnel using the provided user lifecycle management tools.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">4. Subscriptions and Billing</h2>
            <p>
              Applicable plan prices, billing frequency, renewal, and cancellation terms should be confirmed during checkout and in the workspace billing area. Service availability and support commitments must be specified by the service operator.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
