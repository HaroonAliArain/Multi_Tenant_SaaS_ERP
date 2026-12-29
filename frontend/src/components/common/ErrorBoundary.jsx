import { Component } from "react";
import { AlertTriangle, RefreshCw, LayoutDashboard, ChevronDown } from "lucide-react";
import { Button } from "./Button";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, showDetails: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error("ErrorBoundary caught an unhandled error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[400px] flex items-center justify-center p-6 animate-fade-in">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 shadow-sm text-center">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-slate-900 mb-1.5">
              Something went wrong displaying this view
            </h3>
            <p className="text-xs text-slate-600 mb-5 leading-relaxed">
              An unexpected interface error occurred. You can reload the page or navigate back to the dashboard safely.
            </p>

            <div className="flex items-center justify-center gap-2 mb-4">
              <Button
                variant="primary"
                size="sm"
                onClick={this.handleReset}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Reload View
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  window.location.href = "/dashboard";
                }}
                leftIcon={<LayoutDashboard className="w-3.5 h-3.5" />}
              >
                Go to Dashboard
              </Button>
            </div>

            {/* Collapsible Technical Details */}
            <div className="pt-3 border-t border-slate-200 text-left">
              <button
                type="button"
                onClick={() => this.setState({ showDetails: !this.state.showDetails })}
                className="flex items-center justify-between w-full text-[11px] font-medium text-slate-500 hover:text-slate-800 focus:outline-none"
              >
                <span>Technical details</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    this.state.showDetails ? "rotate-180" : ""
                  }`}
                />
              </button>

              {this.state.showDetails && (
                <pre className="mt-2 p-2.5 bg-slate- text-amber-200 rounded text-[10px] overflow-x-auto max-h-40 whitespace-pre-wrap font-mono">
                  {this.state.error?.toString()}
                  {"\n"}
                  {this.state.errorInfo?.componentStack}
                </pre>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
