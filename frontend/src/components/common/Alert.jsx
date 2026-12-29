import { AlertCircle, CheckCircle2, Info, XCircle, X } from "lucide-react";
import { cn } from "../../utils/cn";

export function Alert({
  type = "info", title, message, children, onClose, className = "",
}) {
  const styles = {
    info: {
      container: "bg-blue-50 border-blue-200 text-blue-800",
      icon: <Info className="w-5 h-5 text-blue-600 shrink-0" />,
    },
    success: {
      container: "bg-emerald-50 border-emerald-200 text-emerald-800",
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />,
    },
    warning: {
      container: "bg-amber-50 border-amber-200 text-amber-800",
      icon: <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />,
    },
    error: {
      container: "bg-rose-50 border-rose-200 text-rose-800",
      icon: <XCircle className="w-5 h-5 text-rose-600 shrink-0" />,
    },
  };

  const currentStyle = styles[type] || styles.info;

  return (
    <div role="alert" className={cn("flex items-start gap-3 p-3.5 rounded-lg border text-sm", currentStyle.container, className)}>
      {currentStyle.icon}
      
      <div className="flex-1">
        {title && <h5 className="font-semibold text-sm mb-0.5">{title}</h5>}
        {message && <p className="text-sm leading-relaxed">{message}</p>}
        {children}
      </div>
      
      {onClose && (
        <button type="button" onClick={onClose} className="text-current opacity-70 hover:opacity-100 transition-opacity p-0.5 rounded" aria-label="Close alert">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
