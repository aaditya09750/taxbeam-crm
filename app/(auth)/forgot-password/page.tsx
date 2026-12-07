import type { Metadata } from "next";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { AuthBrandPanel } from "@/components/auth";
import { Button, Input, FormField } from "@/components/ui";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your Tax Beam CRM password.",
};

export default function ForgotPasswordPage() {
  return (
    <>
      <div className="p-3 sm:p-4 lg:p-5 flex">
        <AuthBrandPanel />
      </div>
      <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-ink">Reset Password</h1>
            <p className="mt-1.5 text-sm text-muted">
              Enter your registered Tax Beam email to receive a password reset link.
            </p>
          </div>
          <FormField label="Email Address" required>
            <Input type="email" placeholder="name@taxbeam.com" />
          </FormField>
          <Button variant="lime" size="lg" className="w-full">
            Send Reset Link
          </Button>
          <Link href={APP_ROUTES.LOGIN} className="block text-center text-xs font-medium text-forest hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </>
  );
}
