import type { Metadata } from "next";
import { LoginForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to Tax Beam CRM or Customer Portal.",
};

/**
 * Full-screen responsive Split-Screen Login rendered inside AuthLayout.
 * Mobile (<lg): compact brand banner above full-width form.
 * Desktop (lg+): edge-to-edge 50/50 split screen.
 */
export default function LoginPage() {
  return <LoginForm />;
}
