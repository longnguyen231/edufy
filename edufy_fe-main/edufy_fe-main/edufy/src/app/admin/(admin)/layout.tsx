"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { useSidebar } from "@/src/context/admin/SidebarContext";
import AppHeader from "@/src/layout/admin/AppHeader";
import AppSidebar from "@/src/layout/admin/AppSidebar";
import Backdrop from "@/src/layout/admin/Backdrop";
import React from "react";
import { useAuth } from "@/src/hook/useAuth";
import {
  FINANCE_DEFAULT_ROUTE,
  SCHEDULE_DEFAULT_ROUTE,
  CUSTOMER_DEFAULT_ROUTE,
  ACCOUNT_DEFAULT_ROUTE,
  isFinanceAllowedPath,
  isScheduleAllowedPath,
  isCustomerAllowedPath,
  isAccountAllowedPath,
  resolveAdminScope,
} from "@/src/util/admin-access";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname() || "/admin";
  const adminScope = resolveAdminScope(user);

  useEffect(() => {
    if (adminScope === "finance" && !isFinanceAllowedPath(pathname)) {
      router.replace(FINANCE_DEFAULT_ROUTE);
      return;
    }
    if (adminScope === "schedule" && !isScheduleAllowedPath(pathname)) {
      router.replace(SCHEDULE_DEFAULT_ROUTE);
      return;
    }
    if (adminScope === "customer" && !isCustomerAllowedPath(pathname)) {
      router.replace(CUSTOMER_DEFAULT_ROUTE);
      return;
    }
    if (adminScope === "account" && !isAccountAllowedPath(pathname)) {
      router.replace(ACCOUNT_DEFAULT_ROUTE);
    }
  }, [adminScope, pathname, router]);

  useEffect(() => {
    const DEFAULT_ERROR_MESSAGE = "Lỗi hệ thống. Vui lòng thử lại sau.";

    const resolveErrorMessage = (input: unknown): string => {
      if (input instanceof Error) {
        return input.message?.trim() || DEFAULT_ERROR_MESSAGE;
      }
      if (typeof input === "string") {
        return input.trim() || DEFAULT_ERROR_MESSAGE;
      }
      if (input && typeof input === "object") {
        const maybeMessage = (input as { message?: unknown }).message;
        if (typeof maybeMessage === "string" && maybeMessage.trim().length > 0) {
          return maybeMessage.trim();
        }
      }
      return DEFAULT_ERROR_MESSAGE;
    };

    const showSystemErrorToast = (message: string) => {
      toast.error("Đã xảy ra lỗi", {
        description: message,
      });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      event.preventDefault();
      const message = resolveErrorMessage(event.reason);
      showSystemErrorToast(message);
      console.error("Unhandled promise rejection trong khu vực admin:", event.reason);
    };

    const handleGlobalError = (event: ErrorEvent) => {
      event.preventDefault();
      const message = resolveErrorMessage(event.error ?? event.message);
      showSystemErrorToast(message);
      console.error("Lỗi không được xử lý trong khu vực admin:", event.error ?? event.message);
    };

    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    window.addEventListener("error", handleGlobalError);

    return () => {
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
      window.removeEventListener("error", handleGlobalError);
    };
  }, []);

  // Dynamic class for main content margin based on sidebar state
  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
    ? "lg:ml-[290px]"
    : "lg:ml-[90px]";

  return (
    <AdminErrorBoundary resetKey={pathname}>
      <div className="min-h-screen xl:flex">
        {/* Sidebar and Backdrop */}
        <AppSidebar />
        <Backdrop />
        {/* Main Content Area */}
        <div className={`flex-1 transition-all  duration-300 ease-in-out ${mainContentMargin}`}>
          {/* Header */}
          <AppHeader />
          {/* Page Content */}
          <div className="p-4 mx-auto max-w-(--breakpoint-2xl) md:p-6">{children}</div>
        </div>
      </div>
    </AdminErrorBoundary>
  );
}

type AdminErrorBoundaryProps = {
  children: React.ReactNode;
  resetKey: string;
};

type AdminErrorBoundaryState = {
  hasError: boolean;
};

class AdminErrorBoundary extends React.Component<AdminErrorBoundaryProps, AdminErrorBoundaryState> {
  state: AdminErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): AdminErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    const message = error.message?.trim() || "Lỗi hệ thống. Vui lòng thử lại sau.";
    toast.error("Đã xảy ra lỗi", { description: message });
    console.error("Lỗi không mong muốn trong giao diện admin:", error, errorInfo);
  }

  componentDidUpdate(prevProps: AdminErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center text-slate-600">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Edufy Admin</p>
            <h1 className="text-2xl font-semibold text-slate-900">Giao diện đang gặp sự cố</h1>
            <p className="text-sm text-slate-500">Vui lòng thử lại thao tác hoặc tải lại trang. Mọi dữ liệu đã gửi sẽ được giữ an toàn.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={this.handleRetry}
              className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
            >
              Thử lại
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_32px_-18px_rgba(234,88,12,0.5)] transition hover:bg-primary/90"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
