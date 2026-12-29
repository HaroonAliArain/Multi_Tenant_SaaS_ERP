import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Building, Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { authApi } from "../api/authApi";
import { Input } from "../../../components/common/Input";
import { Button } from "../../../components/common/Button";
import { Alert } from "../../../components/common/Alert";
import { MfaChallenge } from "../components/MfaChallenge";

export function LoginPage() {
  const [workspace, setWorkspace] = useState(
    () => localStorage.getItem("erp_last_workspace") || ""
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [mfaChallenge, setMfaChallenge] = useState(null);

  const { login } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/dashboard";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await authApi.login({
        tenantId: workspace && workspace.trim() ? workspace.trim() : undefined,
        email: email.trim(),
        password,
      });
      const payload = res.data || res;

      if (workspace && workspace.trim()) {
        localStorage.setItem("erp_last_workspace", workspace.trim());
      }

      if (payload.challengeToken) {
        setMfaChallenge({
          challengeToken: payload.challengeToken,
          setupRequired: Boolean(payload.mfaSetupRequired),
        });
        return;
      }

      login({
        user: payload.user,
        accessToken: payload.accessToken,
        refreshToken: payload.refreshToken,
      });

      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Invalid email or password. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const completeMfaLogin = (payload) => {
    login({
      user: payload.user,
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
    });
  };

  if (mfaChallenge) {
    return (
      <MfaChallenge
        accountType="user"
        challengeToken={mfaChallenge.challengeToken}
        setupRequired={mfaChallenge.setupRequired}
        onAuthenticated={completeMfaLogin}
        onDone={() => navigate(from, { replace: true })}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div>
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">
            Welcome back
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Enter your organization credentials to sign in
          </p>
        </div>
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError(null)} />
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Workspace / Company Identifier"
          type="text"
          name="workspace"
          placeholder="e.g. northwind"
          value={workspace}
          onChange={(e) => setWorkspace(e.target.value)}
          leftIcon={<Building className="w-4 h-4 text-slate-400" />}
          helperText="Use the workspace identifier provided by your administrator."
        />

        <Input
          label="Email Address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            placeholder="••••••••••••"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <Link
            to="/forgot-password"
            className="text-slate-700 hover:text-slate-900 font-medium transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full mt-2"
          isLoading={isLoading}
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          Sign In
        </Button>
      </form>

      <div className="border-t border-slate-200 pt-4 text-center text-xs text-slate-500 space-y-2">
        <p>
          Don't have an organization workspace?{" "}
          <Link
            to="/register"
            className="text-slate-900 font-semibold hover:underline"
          >
            Create Company Workspace
          </Link>
        </p>

        <p className="pt-2">
          <Link
            to="/admin/login"
            className="text-slate-500 hover:text-slate-800 text-[11px] font-medium"
          >
            Platform Super Admin Portal
          </Link>
        </p>
      </div>
    </div>
  );
}
