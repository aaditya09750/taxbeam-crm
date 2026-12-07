import type { Metadata } from "next";
import { AuthBrandPanel, LoginForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to Tax Beam CRM or Customer Portal.",
};

/**
 * Unified LMS exact Split-Screen Login Flow styled in TaxBEAM Light Green theme.
 * Mobile (<lg): clean 1-column form with compact brand panel below/above.
 * Desktop (lg+): 50/50 split card.
 */
export default function LoginPage() {
  return (
    <div className="grid grid-cols-1 gap-4 rounded-[28px] sm:rounded-[34px] border border-line bg-surface p-4 sm:p-6 lg:grid-cols-2 lg:gap-6 lg:p-6 shadow-[var(--shadow-float)]">
      <div className="order-2 lg:order-1 flex">
        <AuthBrandPanel />
      </div>
      <div className="order-1 lg:order-2 flex items-center px-2 py-4 sm:px-6 lg:px-10">
        <LoginForm />
      </div>
    </div>
  );
}
