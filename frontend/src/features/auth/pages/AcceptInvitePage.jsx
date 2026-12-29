import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { User, Lock, ArrowRight, ShieldCheck } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { authApi } from "../api/authApi";
import { Input } from "../../../components/common/Input";
import { Button } from "../../../components/common/Button";
import { Alert } from "../../../components/common/Alert";

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setError("Invitation token is missing.");
      return;
    }

    if (!name || !password) {
      setError("Please provide your name and password.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await authApi.acceptInvite({ token, name, password });
      const payload = res.data || res;

      if (payload.accessToken) {
        login({
          user: payload.user,
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
        });
        navigate("/dashboard");
      } else {
        navigate("/login");
      }
    } catch (err) {
      setError(
        err.message ||
          "Failed to accept invitation. The invitation may be expired or already used."
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="space-y-4">
        <Alert
          type="error"
          title="Invitation Link Missing"
          message="No invitation token was detected in your link. Please check your invitation email."
        />
        <Link to="/login">
          <Button variant="outline" className="w-full">
            Proceed to Login
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center sm:text-left">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold mb-2 border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5" />
          Official Invitation
        </div>
        <h3 className="text-xl font-bold text-slate-900 tracking-tight">
          Join your team
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Complete your profile to activate your employee workspace account
        </p>
      </div>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Your Full Name"
          required
          placeholder="John Doe"
          value={name}
          onChange={(e) => setName(e.target.value)}
          leftIcon={<User className="w-4 h-4" />}
        />

        <Input
          label="Create Password (min 8 chars)"
          type="password"
          required
          placeholder="••••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock className="w-4 h-4" />}
        />

        <Input
          label="Confirm Password"
          type="password"
          required
          placeholder="••••••••••••"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          leftIcon={<Lock className="w-4 h-4" />}
        />

        <Button
          type="submit"
          className="w-full mt-2"
          isLoading={isLoading}
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          Accept & Launch Workspace
        </Button>
      </form>
    </div>
  );
}
