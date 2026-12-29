import { useEffect, useMemo, useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { authApi } from "../api/authApi";
import { Alert } from "../../../components/common/Alert";
import { Button } from "../../../components/common/Button";
import { Input } from "../../../components/common/Input";

const MFA_ISSUER = "CloudERP";

const normalizeSecret = (secret) => String(secret || "").replace(/\s+/g, "").toUpperCase();

const buildOtpAuthUrl = (enrollment, accountHint = "account") => {
  const secret = normalizeSecret(enrollment?.secret);
  if (!secret) return "";

  // Prefer rebuilding from secret so encoding is always authenticator-safe
  // (%20 spaces, uppercase Base32). Fall back only if secret is missing.
  const issuer = MFA_ISSUER;
  const account = String(
    enrollment?.accountName
    || enrollment?.email
    || accountHint
    || "account"
  ).trim() || "account";
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}`;
  const query = [
    `secret=${encodeURIComponent(secret)}`,
    `issuer=${encodeURIComponent(issuer)}`,
    "algorithm=SHA1",
    "digits=6",
    "period=30",
  ].join("&");
  return `otpauth://totp/${label}?${query}`;
};

export function MfaChallenge({
  accountType,
  challengeToken,
  setupRequired,
  onAuthenticated,
  onDone,
}) {
  const [enrollment, setEnrollment] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [pendingSession, setPendingSession] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(setupRequired));

  const otpauthUrl = useMemo(
    () => buildOtpAuthUrl(enrollment, accountType === "admin" ? "admin" : "owner"),
    [accountType, enrollment]
  );

  useEffect(() => {
    if (!setupRequired) return undefined;

    let active = true;
    authApi.startMfaEnrollment({ accountType, challengeToken })
      .then((response) => {
        if (!active) return;
        const payload = response?.data || response;
        setEnrollment({
          ...payload,
          secret: normalizeSecret(payload?.secret),
        });
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Unable to start MFA enrollment.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accountType, challengeToken, setupRequired]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!code.trim()) {
      setError("Enter an authenticator or recovery code.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = setupRequired
        ? await authApi.verifyMfaEnrollment({ accountType, challengeToken, code })
        : await authApi.verifyMfaLogin({ accountType, challengeToken, code });
      const result = response.data || response;

      if (result.recoveryCodes?.length) {
        setPendingSession(result);
        setRecoveryCodes(result.recoveryCodes);
      } else {
        onAuthenticated(result);
        onDone();
      }
    } catch (requestError) {
      setError(requestError.message || "The code was not accepted. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (recoveryCodes.length) {
    return (
      <section className="space-y-5" aria-labelledby="recovery-codes-title">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-teal-50 p-2 text-teal-800">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 id="recovery-codes-title" className="text-xl font-semibold text-slate-900">
              Save your recovery codes
            </h2>
            <p className="text-sm text-slate-600">Each code can be used once if you lose your authenticator.</p>
          </div>
        </div>
        <Alert type="warning">
          These codes are shown only once. Store them somewhere safe before continuing.
        </Alert>
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-sm">
          {recoveryCodes.map((recoveryCode) => (
            <code key={recoveryCode}>{recoveryCode}</code>
          ))}
        </div>
        <Button
          type="button"
          className="w-full"
          onClick={() => {
            onAuthenticated(pendingSession);
            onDone();
          }}
        >
          I have saved these codes
        </Button>
      </section>
    );
  }

  return (
    <section className="space-y-5" aria-labelledby="mfa-title">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-teal-50 p-2 text-teal-800">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h2 id="mfa-title" className="text-xl font-semibold text-slate-900">
            {setupRequired ? "Set up multi-factor authentication" : "Verify your identity"}
          </h2>
          <p className="text-sm text-slate-600">
            {setupRequired
              ? "MFA is required for company owners and platform super admins."
              : "Enter the current code from your authenticator app or one of your recovery codes."}
          </p>
        </div>
      </div>

      {error && <Alert type="error" message={error} />}

      {!setupRequired && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <ol className="space-y-1.5 text-xs text-slate-600 list-decimal list-inside">
            <li>Open your authenticator app on your phone.</li>
            <li>Find the account you enrolled for this ERP (company or platform admin).</li>
            <li>Enter the current 6-digit code below, or paste one unused recovery code.</li>
            <li>Click Verify and sign in to continue to the dashboard.</li>
          </ol>
        </div>
      )}

      {setupRequired && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <ol className="space-y-1.5 text-xs text-slate-600 list-decimal list-inside">
            <li>Install Google Authenticator, Microsoft Authenticator, or Authy.</li>
            <li>Choose Add account → Scan a QR code.</li>
            <li>Scan the QR below (hold phone steady; use bright screen).</li>
            <li>Enter the 6-digit code the app shows, then click Verify and enable MFA.</li>
            <li>If scan fails, expand manual setup and type the key instead.</li>
          </ol>

          {isLoading && !enrollment ? (
            <p className="text-sm text-slate-500">Preparing your secure QR code...</p>
          ) : enrollment && otpauthUrl ? (
            <>
              <div className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 bg-white p-5">
                <p className="text-sm font-medium text-slate-800">
                  Scan this QR code with your authenticator app
                </p>
                <div
                  data-testid="mfa-setup-qr"
                  className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm"
                  aria-label="MFA setup QR code"
                >
                  <QRCodeSVG
                    value={otpauthUrl}
                    size={220}
                    level="M"
                    includeMargin
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                  />
                </div>
                <p className="text-xs text-slate-500 text-center max-w-sm">
                  After scanning, your app shows a rotating 6-digit code. Enter that code below.
                </p>
              </div>

              <details className="rounded-lg border border-slate-200 bg-white p-3">
                <summary className="cursor-pointer text-xs font-medium text-slate-700">
                  Can&apos;t scan? Enter the setup key manually
                </summary>
                <p className="mt-2 text-[11px] text-slate-500">
                  In the app choose Add account → Enter a setup key. Account name can be CloudERP.
                </p>
                <code
                  data-testid="mfa-setup-secret"
                  className="mt-2 block break-all rounded bg-slate-50 p-3 text-sm tracking-wider text-slate-900"
                >
                  {normalizeSecret(enrollment.secret)}
                </code>
              </details>

              <p className="text-xs text-slate-500">
                Setup expires {new Date(enrollment.expiresAt).toLocaleTimeString()}.
              </p>
            </>
          ) : null}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={setupRequired ? "6-digit authenticator code" : "Authenticator or recovery code"}
          name="mfaCode"
          type="text"
          inputMode={setupRequired ? "numeric" : "text"}
          autoComplete="one-time-code"
          required
          maxLength={64}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder={setupRequired ? "123456" : "Enter your code"}
        />
        <Button
          type="submit"
          className="w-full"
          isLoading={isLoading}
          disabled={isLoading || (setupRequired && !enrollment)}
        >
          {setupRequired ? "Verify and enable MFA" : "Verify and sign in"}
        </Button>
      </form>
    </section>
  );
}
