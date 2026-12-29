import { Link } from "react-router-dom";
import { ArrowLeft, Lock } from "lucide-react";
import { Button } from "../components/common/Button";

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-lg p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-bold text-slate-900">Privacy Policy</h1>
          </div>
          <Link to="/">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back
            </Button>
          </Link>
        </div>

        <p role="note" className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Draft template: add the responsible company, privacy contact, retention periods, and applicable jurisdiction before publishing.
        </p>

        <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">1. Information Collection</h2>
            <p>
              The platform processes organizational data required for ERP operations, including employee identity details, payroll calculations, attendance timestamps, and vendor invoices.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">2. Storage and Service Providers</h2>
            <p>
              Information may be stored or processed by the service providers configured by the operator. Document access is subject to application permissions and provider configuration; the operator should identify providers and applicable safeguards here.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">3. Multi-Tenant Data Access</h2>
            <p>
              Workspace records are associated with a tenant, and access is controlled by authenticated user roles and tenant context. The operator should document its specific technical safeguards, retention periods, and data-subject request process here.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
