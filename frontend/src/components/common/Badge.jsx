import { cn } from "../../utils/cn";

export function Badge({ children, variant = "default", size = "sm", className = "" }) {
  const variants = {
    default: "bg-slate-100 text-slate-700 border-slate-200",
    primary: "bg-slate-900 text-white border-slate-900",
    success: "bg-emerald-50 text-emerald-800 border-emerald-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
    danger: "bg-rose-50 text-rose-800 border-rose-200",
    info: "bg-sky-50 text-sky-800 border-sky-200",
  };

  const sizes = {
    xs: "text-[10px] px-1.5 py-0.5 font-medium",
    sm: "text-[11px] px-2 py-0.5 font-medium",
    md: "text-xs px-2.5 py-0.5 font-medium",
    lg: "text-sm px-3 py-1 font-medium",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded border leading-none transition-colors select-none",
        variants[variant] || variants.default,
        sizes[size] || sizes.sm,
        className
      )}
    >
      {children}
    </span>
  );
}
