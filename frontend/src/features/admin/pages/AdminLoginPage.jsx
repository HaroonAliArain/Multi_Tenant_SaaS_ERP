import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Mail, Lock, ArrowRight } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { authApi } from "../../auth/api/authApi";
import { Input } from "../../../components/common/Input";
import { Button } from "../../../components/common/Button";
import { Alert } from "../../../components/common/Alert";
import { MfaChallenge } from "../../auth/components/MfaChallenge";

export function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [mfaChallenge, setMfaChallenge] = useState(null);

  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please provide both super admin email and password.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await authApi.adminLogin({
        email: email.trim(),
        password,
      });
      const payload = res.data || res;

      if (payload.challengeToken) {
        setMfaChallenge({
          challengeToken: payload.challengeToken,
          setupRequired: Boolean(payload.mfaSetupRequired),
        });
        return;
      }

      completeAdminLogin(payload);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(err.message || "Invalid Super Admin credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  const completeAdminLogin = (payload) => {
      login({
        user: {
          ...(payload.admin || {}),
          name: payload.admin?.firstName
            ? `${payload.admin.firstName} ${payload.admin.lastName}`
            : "Platform Super Admin",
          email: payload.admin?.email || email,
          role: "SUPER_ADMIN",
        },
        accessToken: payload.accessToken,
        refreshToken: null,
      });

  };

  if (mfaChallenge) {
    return (
      <div className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 text-slate-900">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 shadow-md rounded-lg border border-slate-200">
            <MfaChallenge
              accountType="admin"
              challengeToken={mfaChallenge.challengeToken}
              setupRequired={mfaChallenge.setupRequired}
              onAuthenticated={completeAdminLogin}
              onDone={() => navigate("/admin/dashboard")}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 text-slate-900">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex w-12 h-12 rounded-lg bg-teal-800 items-center justify-center text-white mb-3">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Platform Super Admin
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Dedicated governance and multi-tenant management portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-md rounded-lg sm:px-10 border border-slate-200">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Administrator sign-in
            </span>
          </div>

          {error && (
            <Alert type="error" message={error} onClose={() => setError(null)} className="mb-4" />
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Input
                label="Root Email"
                type="email"
                required
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
              />
            </div>

            <div>
              <Input
                label="Master Password"
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Sign in
            </Button>
          </form>

          <div className="mt-6 text-center pt-4 border-t border-slate-100">
            <Link
              to="/login"
              className="text-xs text-slate-500 hover:text-slate-800 transition-colors"
            >
              &larr; Return to Tenant Client Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
