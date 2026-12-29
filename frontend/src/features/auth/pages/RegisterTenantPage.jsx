import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, User, Mail, Lock, Globe, ArrowRight } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { authApi } from "../api/authApi";
import { Input } from "../../../components/common/Input";
import { Button } from "../../../components/common/Button";
import { Alert } from "../../../components/common/Alert";

export function RegisterTenantPage() {
  const [formData, setFormData] = useState({
    companyName: "",
    slug: "",
    adminName: "",
    email: "",
    password: "",
  });
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleCompanyNameChange = (e) => {
    const name = e.target.value;
    const updates = { companyName: name };

    if (!isSlugManuallyEdited) {
      updates.slug = name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
    }

    setFormData((prev) => ({ ...prev, ...updates }));
  };

  const handleSlugChange = (e) => {
    setIsSlugManuallyEdited(true);
    setFormData((prev) => ({
      ...prev,
      slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { companyName, slug, adminName, email, password } = formData;

    if (!companyName || !slug || !adminName || !email || !password) {
      setError("Please fill out all required fields.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await authApi.registerTenant({
        companyName,
        slug,
        adminName,
        email,
        password,
      });

      const payload = res.data || res;

      // Auto-authenticate newly registered company owner
      if (payload.accessToken) {
        login({
          user: payload.user || {
            name: adminName,
            email,
            role: "company_owner",
            tenantId: payload.tenantId,
          },
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
        });
        navigate("/dashboard");
      } else {
        navigate("/login");
      }
    } catch (err) {
      setError(err.message || "Failed to create tenant workspace. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-slate-900 tracking-tight">
          Create Company Workspace
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Get started with your isolated multi-tenant ERP system
        </p>
      </div>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <Input
          label="Company / Organization Name"
          required
          placeholder="Acme Global Solutions"
          value={formData.companyName}
          onChange={handleCompanyNameChange}
          leftIcon={<Building2 className="w-4 h-4" />}
        />

        <div>
          <Input
            label="Workspace URL Slug"
            required
            placeholder="acme-solutions"
            value={formData.slug}
            onChange={handleSlugChange}
            leftIcon={<Globe className="w-4 h-4" />}
            helperText={
              formData.slug
                ? `Tenant Database: tenant_${formData.slug}`
                : "Alphanumeric characters and hyphens only"
            }
          />
        </div>

        <Input
          label="Company Owner Full Name"
          required
          placeholder="Sarah Connor"
          value={formData.adminName}
          onChange={(e) =>
            setFormData({ ...formData, adminName: e.target.value })
          }
          leftIcon={<User className="w-4 h-4" />}
        />

        <Input
          label="Owner Email Address"
          type="email"
          required
          placeholder="admin@acmeglobal.com"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          leftIcon={<Mail className="w-4 h-4" />}
        />

        <Input
          label="Password (min 8 chars)"
          type="password"
          required
          placeholder="••••••••••••"
          value={formData.password}
          onChange={(e) =>
            setFormData({ ...formData, password: e.target.value })
          }
          leftIcon={<Lock className="w-4 h-4" />}
        />

        <Button
          type="submit"
          className="w-full mt-4"
          isLoading={isLoading}
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          Provision Workspace
        </Button>
      </form>

      <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link
          to="/login"
          className="text-teal-800 font-semibold hover:underline"
        >
          Sign in here
        </Link>
      </div>
    </div>
  );
}
