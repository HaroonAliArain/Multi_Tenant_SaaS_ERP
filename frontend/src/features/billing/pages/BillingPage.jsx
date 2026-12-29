import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  CreditCard,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  Receipt,
  AlertTriangle,
  Check,
  Zap,
  Lock,
  CheckCircle2,
  Building,
} from "lucide-react";
import { billingApi } from "../api/billingApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { formatCurrency, formatDate } from "../../../utils/formatters";
import { useAuthStore } from "../../../stores/authStore";

const getPayload = (res) => res?.data ?? res;

export function BillingPage() {
  const location = useLocation();
  const { user, updateUser } = useAuthStore();
  const role = (user?.role || "").toLowerCase();
  const canAccessBilling = ["company_owner", "hr_manager", "super_admin"].includes(role);

  const [currentSub, setCurrentSub] = useState(null);
  const [plans, setPlans] = useState([]);
  const [history, setHistory] = useState([]);
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [isLoading, setIsLoading] = useState(true);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Sandbox Stripe Modal State
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [cardForm, setCardForm] = useState({
    cardNumber: "4242 4242 4242 4242",
    expiry: "12/28",
    cvc: "123",
    cardHolder: user?.name || `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "",
  });
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Check URL params for Stripe redirect returns
  useEffect(() => {
    if (location.pathname.includes("success") || location.search.includes("session_id")) {
      setNotice("Stripe checkout completed successfully! Workspace subscription active.");
    }
  }, [location]);

  const loadBillingData = useCallback(async () => {
    if (!canAccessBilling) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const [curRes, plansRes, histRes] = await Promise.allSettled([
        billingApi.getCurrent(),
        billingApi.getPlans(),
        billingApi.getHistory(),
      ]);

      if (curRes.status === "fulfilled") {
        const payload = getPayload(curRes.value);
        const sub = payload?.subscription || payload;
        setCurrentSub(sub);
        const slug = String(
          sub?.planSlug || sub?.plan?.slug || sub?.planName || ""
        ).toLowerCase().split("-")[0];
        if (slug && ["free", "starter", "professional", "enterprise"].includes(slug)) {
          updateUser({ plan: slug });
        }
      }
      if (plansRes.status === "fulfilled") {
        const p = getPayload(plansRes.value);
        setPlans(Array.isArray(p) ? p : p?.plans || []);
      }
      if (histRes.status === "fulfilled") {
        const h = getPayload(histRes.value);
        setHistory(
          Array.isArray(h)
            ? h
            : h?.subscriptions || h?.history || h?.payments || []
        );
      }
    } catch (err) {
      setError(err?.message || "Failed to load subscription status.");
    } finally {
      setIsLoading(false);
    }
  }, [canAccessBilling, updateUser]);

  useEffect(() => {
    loadBillingData();
  }, [loadBillingData]);

  // Open Sandbox Checkout Modal
  const openUpgradeModal = (plan) => {
    setSelectedPlan(plan);
    setPaymentSuccess(false);
    setError("");
    setIsCheckoutModalOpen(true);
  };

  // Process Simulated Sandbox Payment & Instant Plan Upgrade
  const handleProcessSandboxPayment = async (e) => {
    e.preventDefault();
    if (!selectedPlan) return;

    setIsUpgrading(true);
    setError("");
    try {
      const planId = selectedPlan._id || selectedPlan.id;
      const cycle = selectedPlan.billingCycle || billingCycle;

      const res = await billingApi.sandboxUpgrade({
        planId,
        billingCycle: cycle,
      });

      const data = getPayload(res);
      const upgradedSlug = data?.planSlug || selectedPlan.slug?.split("-")[0] || selectedPlan.slug;

      // Update client session auth state so sidebar unlocks paid modules immediately
      updateUser({ plan: upgradedSlug });

      setPaymentSuccess(true);
      setNotice(`Payment of ${formatCurrency(selectedPlan.price)} processed successfully! Upgraded to ${selectedPlan.name}.`);

      setTimeout(() => {
        setIsCheckoutModalOpen(false);
        loadBillingData();
      }, 1500);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to process sandbox payment.");
    } finally {
      setIsUpgrading(false);
    }
  };

  // Fallback to Hosted Stripe Checkout Page if requested
  const handleHostedStripeCheckout = async () => {
    if (!selectedPlan) return;
    setIsUpgrading(true);
    setError("");
    try {
      const res = await billingApi.createCheckoutSession({
        planId: selectedPlan._id || selectedPlan.id,
        billingCycle: selectedPlan.billingCycle || billingCycle,
      });
      const data = getPayload(res);
      const checkoutUrl = data?.url || data?.checkoutUrl;
      if (checkoutUrl) {
        window.location.href = checkoutUrl;
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Hosted checkout session could not be created.");
    } finally {
      setIsUpgrading(false);
    }
  };

  // Cancel subscription
  const handleCancelSub = async () => {
    setIsCancelling(true);
    setError("");
    try {
      await billingApi.cancelSubscription();
      setNotice("Subscription has been marked for cancellation at period end.");
      setIsCancelModalOpen(false);
      loadBillingData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to cancel subscription.");
    } finally {
      setIsCancelling(false);
    }
  };

  const activePlanName = currentSub?.planName || currentSub?.plan?.name || currentSub?.plan || user?.plan || "Free Tier";
  const activeStatus = currentSub?.status || "active";
  const isFreePlan = activePlanName.toLowerCase().includes("free");

  // Filter plans based on the chosen billing cycle
  const displayPlans = plans.filter((p) => {
    if (p.slug === "free") return true;
    return p.billingCycle === billingCycle;
  });

  if (!canAccessBilling) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center max-w-xl mx-auto my-12 space-y-3">
        <CreditCard className="w-10 h-10 mx-auto text-slate-400" />
        <h2 className="text-base font-bold text-slate-900">Billing Managed by Administrator</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Subscription tier upgrades and billing history are restricted to company owners and HR managers.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">Subscription & Billing</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your workspace subscription tier, team quotas, and payment receipts.
          </p>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <>
          {/* Active Plan Summary Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-bold text-slate-900 capitalize">{activePlanName}</h2>
                  <Badge variant={activeStatus === "active" ? "success" : activeStatus === "past_due" ? "warning" : "danger"}>
                    {activeStatus}
                  </Badge>
                  {(currentSub?.cancelAtPeriodEnd || currentSub?.autoRenew === false) && !isFreePlan && (
                    <Badge variant="warning">
                      Downgrade Scheduled
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Billing cycle: <span className="font-medium text-slate-700 capitalize">{currentSub?.billingCycle || "Monthly"}</span> • {
                    (currentSub?.cancelAtPeriodEnd || currentSub?.autoRenew === false)
                      ? `Access active until ${formatDate(currentSub.currentPeriodEnd || currentSub.endDate)} • Switches to Free plan on completion`
                      : `Renewal: ${currentSub?.currentPeriodEnd ? formatDate(currentSub.currentPeriodEnd) : "Monthly rolling"}`
                  }
                </p>
              </div>

              <div className="flex items-center gap-3">
                {activeStatus === "active" && !isFreePlan && !(currentSub?.cancelAtPeriodEnd || currentSub?.autoRenew === false) && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsCancelModalOpen(true)}
                  >
                    Cancel Plan
                  </Button>
                )}
                {(currentSub?.cancelAtPeriodEnd || currentSub?.autoRenew === false) && !isFreePlan && (
                  <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-md font-medium">
                    Cancels at end of billing period
                  </span>
                )}
              </div>
            </div>

            {/* Plan Quota Meters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-5 pt-4 border-t border-slate-100">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 font-medium">Team Member Seats</span>
                  <span className="font-semibold text-slate-900">
                    {currentSub?.usage?.employees || 3} / {currentSub?.limits?.maxEmployees || 3}
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-1.5 rounded-full ${
                      (currentSub?.usage?.employees || 3) >= (currentSub?.limits?.maxEmployees || 3)
                        ? "bg-amber-500"
                        : "bg-slate-900"
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round(((currentSub?.usage?.employees || 3) / (currentSub?.limits?.maxEmployees || 3)) * 100))}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  {isFreePlan ? "Free tier capped at 3 members" : "Active workspace seats"}
                </p>
              </div>

              <div className="space-y-1.5">
                {(() => {
                  const usedMb = Number(currentSub?.usage?.storageMb ?? currentSub?.usage?.storage ?? 0);
                  const limitMb = Number(
                    currentSub?.limits?.maxStorageMb
                    ?? (currentSub?.limits?.maxStorage ? currentSub.limits.maxStorage * 1024 : 0)
                    ?? 0
                  );
                  const hasLimit = limitMb > 0;
                  const pct = hasLimit ? Math.min(100, Math.round((usedMb / limitMb) * 100)) : 0;
                  const formatMb = (mb) => (mb >= 1024 ? `${(mb / 1024).toFixed(mb >= 10240 ? 0 : 1)} GB` : `${Math.round(mb)} MB`);
                  return (
                    <>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500 font-medium">Storage Quota</span>
                        <span className="font-semibold text-slate-900">
                          {hasLimit ? `${formatMb(usedMb)} / ${formatMb(limitMb)}` : "Not reported"}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-1.5 rounded-full ${pct >= 90 ? "bg-amber-500" : "bg-slate-900"}`}
                          style={{ width: `${hasLimit ? pct : 0}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {hasLimit ? "Document and attachment storage" : "Storage usage unavailable for this plan"}
                      </p>
                    </>
                  );
                })()}
              </div>

              <div className="space-y-1.5">
                {(() => {
                  const slug = String(
                    currentSub?.plan?.slug || activePlanName || user?.plan || "free"
                  ).toLowerCase().split("-")[0];
                  const moduleCopy = {
                    free: {
                      label: "Core modules",
                      detail: "Dashboard, Employees, Attendance, Leaves, Tasks, Chat, Reports",
                      width: "35%",
                    },
                    starter: {
                      label: "Starter modules",
                      detail: "Core + Projects, Inventory, CRM",
                      width: "55%",
                    },
                    professional: {
                      label: "Professional modules",
                      detail: "Starter + Payroll, Finance, Recruitment",
                      width: "80%",
                    },
                    enterprise: {
                      label: "All modules",
                      detail: "Professional + AI Assistant",
                      width: "100%",
                    },
                  }[slug] || {
                    label: "Core modules",
                    detail: "Upgrade to unlock more company modules",
                    width: "35%",
                  };
                  return (
                    <>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500 font-medium">Module Access</span>
                        <span className="font-semibold text-slate-900">{moduleCopy.label}</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-1.5 rounded-full ${slug === "enterprise" ? "bg-emerald-600" : "bg-slate-900"}`}
                          style={{ width: moduleCopy.width }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">{moduleCopy.detail}</p>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Subscription Tiers Grid */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Subscription Plans</h3>
                <p className="text-xs text-slate-500">Upgrade seamlessly via Stripe to scale team capacity and unlock advanced modules.</p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
                <button
                  onClick={() => setBillingCycle("monthly")}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    billingCycle === "monthly" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingCycle("yearly")}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    billingCycle === "yearly" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Annual (Save 15%)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {displayPlans.map((plan) => {
                const planId = plan._id || plan.id;
                const isCurrent = (plan.slug === "free" && isFreePlan) ||
                  (plan.name.toLowerCase() === activePlanName.toLowerCase());
                const isPro = plan.slug?.includes("professional");

                return (
                  <div
                    key={planId}
                    className={`bg-white border rounded-xl p-5 flex flex-col justify-between space-y-4 relative transition-all duration-150 ${
                      isPro
                        ? "border-slate-900 shadow-md ring-1 ring-slate-900"
                        : "border-slate-200 hover:border-slate-300 shadow-xs"
                    }`}
                  >
                    {isPro && (
                      <div className="absolute -top-2.5 right-4 bg-slate-900 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                        <Zap className="w-2.5 h-2.5" /> Most Popular
                      </div>
                    )}

                    <div className="space-y-3">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{plan.name}</h4>
                        <p className="text-[11px] text-slate-500 mt-1 min-h-[32px] leading-relaxed">
                          {plan.description}
                        </p>
                      </div>

                      <div className="pt-1">
                        <div className="text-2xl font-bold text-slate-900 tracking-tight">
                          {plan.price === 0 ? "Free" : formatCurrency(plan.price)}
                          {plan.price > 0 && (
                            <span className="text-xs font-normal text-slate-500">
                              /{plan.billingCycle === "yearly" ? "yr" : "mo"}
                            </span>
                          )}
                        </div>
                      </div>

                      <ul className="text-xs text-slate-600 space-y-2 pt-3 border-t border-slate-100">
                        {plan.features?.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-[11px] leading-tight text-slate-700">
                            <Check className="w-3.5 h-3.5 text-slate-900 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      {isCurrent ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full bg-slate-100 text-slate-500 cursor-default hover:bg-slate-100"
                          disabled
                        >
                          Current Plan
                        </Button>
                      ) : (
                        <Button
                          variant={isPro ? "primary" : "secondary"}
                          size="sm"
                          className="w-full"
                          disabled={isUpgrading}
                          onClick={() => openUpgradeModal(plan)}
                        >
                          <ExternalLink className="w-3.5 h-3.5 mr-1" />
                          Upgrade via Stripe
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Billing Receipts Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">Payment Invoices & Receipts</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Plan / Reference</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5 text-center">Status</th>
                    <th className="px-4 py-2.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        No previous billing records for this tenant.
                      </td>
                    </tr>
                  ) : (
                    history.map((inv, idx) => {
                      const amount = inv.amount ?? inv.price ?? inv.plan?.price;
                      return (
                        <tr key={inv._id || idx} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 text-slate-600">{formatDate(inv.createdAt || inv.date || inv.currentPeriodStart)}</td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-slate-900">
                            {inv.planName || inv.plan?.name || inv.invoiceNumber || inv.reference || inv.stripeSubscriptionId || `SUB-${idx + 1}`}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                            {amount == null ? "—" : formatCurrency(amount)}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <Badge variant={inv.status === "canceled" || inv.status === "cancelled" ? "warning" : "success"}>
                              {inv.status || "active"}
                            </Badge>
                          </td>
                          <td className="px-4 py-2.5 text-right text-[11px] text-slate-500 capitalize">
                            {inv.billingCycle || inv.interval || "—"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Stripe Sandbox Checkout Modal */}
      <Modal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
        title="Stripe Sandbox Checkout"
        description="Simulated Payment • Valid for all test card numbers"
        size="md"
      >
        {selectedPlan && (
          <form onSubmit={handleProcessSandboxPayment} className="space-y-4">
            {paymentSuccess ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
                <h3 className="text-base font-bold text-slate-900">Payment Processed Successfully!</h3>
                <p className="text-xs text-slate-500">
                  Your workspace has been upgraded to <strong>{selectedPlan.name}</strong>. Unlocking modules...
                </p>
              </div>
            ) : (
              <>
                {/* Order Summary Strip */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Selected Plan</span>
                    <h4 className="text-sm font-bold text-slate-900">{selectedPlan.name} Tier</h4>
                    <span className="text-[11px] text-slate-400 capitalize">{selectedPlan.billingCycle || billingCycle} Billing</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Total Amount</span>
                    <div className="text-lg font-bold text-slate-900 font-mono">
                      {formatCurrency(selectedPlan.price)}
                    </div>
                  </div>
                </div>

                {/* Sandbox Information Alert */}
                <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-lg text-xs text-blue-800 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-blue-900">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>Stripe Sandbox Test Mode Active</span>
                  </div>
                  <p className="text-[11px] text-blue-700 leading-relaxed">
                    No real money will be charged. Any card number (including 4242 or custom card digits) is accepted to simulate payment and unlock your plan features immediately.
                  </p>
                </div>

                {/* Card Input Fields */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Card Number</label>
                    <div className="relative">
                      <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="4242 •••• •••• 4242"
                        value={cardForm.cardNumber}
                        onChange={(e) => setCardForm({ ...cardForm, cardNumber: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Expiration</label>
                      <input
                        type="text"
                        required
                        placeholder="MM/YY"
                        maxLength="5"
                        value={cardForm.expiry}
                        onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">CVC Code</label>
                      <input
                        type="password"
                        required
                        placeholder="•••"
                        maxLength="4"
                        value={cardForm.cvc}
                        onChange={(e) => setCardForm({ ...cardForm, cvc: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Cardholder Name</label>
                    <input
                      type="text"
                      required
                      placeholder="Cardholder name"
                      value={cardForm.cardHolder}
                      onChange={(e) => setCardForm({ ...cardForm, cardHolder: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="w-full font-semibold"
                    isLoading={isUpgrading}
                    leftIcon={<Lock className="w-3.5 h-3.5 mr-1" />}
                  >
                    Pay {formatCurrency(selectedPlan.price)} & Upgrade Plan
                  </Button>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsCheckoutModalOpen(false)}
                      className="text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleHostedStripeCheckout}
                      className="text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <span>Or open hosted Stripe checkout</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </form>
        )}
      </Modal>

      {/* Cancel Plan Modal */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Confirm Plan Cancellation"
        size="sm"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-rose-700 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Are you sure you want to cancel your active plan?</span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Your tenant workspace will retain access until the end of your current billing period. Afterwards, limits will revert to the Free tier.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setIsCancelModalOpen(false)}>
              Keep My Plan
            </Button>
            <Button variant="danger" onClick={handleCancelSub} disabled={isCancelling}>
              {isCancelling ? "Cancelling..." : "Confirm Cancellation"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
