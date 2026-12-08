"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { APP_ROUTES } from "@/constants";
import { toast } from "@/lib";
import { forgotPasswordSchema, type ForgotPasswordFormValues } from "@/lib/validations";
import { authService } from "@/services";
import { Button, FormField, Icon, Input } from "@/components/ui";

export function ForgotPasswordForm() {
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setSubmitError(null);
    try {
      await authService.requestForgotPassword(values.email);
      setSubmittedEmail(values.email);
      toast.success(`Password reset instructions prepared for ${values.email}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not submit reset request.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[30px] font-medium tracking-tight text-ink">Reset Password</h1>
        <p className="mt-1.5 text-sm text-muted">
          Enter your registered Tax Beam email to receive password recovery instructions.
        </p>
      </div>

      {submittedEmail ? (
        <div className="rounded-[22px] border border-lime-ring/60 bg-lime-tint/70 p-5 space-y-3">
          <div className="flex items-center gap-2 text-forest">
            <Icon name="check-circle" size={18} />
            <p className="text-sm font-medium">Reset Request Recorded</p>
          </div>
          <p className="text-xs text-ink-soft leading-relaxed">
            If an account exists for <strong className="text-ink">{submittedEmail}</strong>, reset steps will be sent
            when Stage-2 SMTP email is active.
          </p>
          <Button variant="outline" size="sm" onClick={() => setSubmittedEmail(null)}>
            Try another email
          </Button>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitError && (
            <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
              {submitError}
            </div>
          )}
          <FormField label="Email Address" required error={errors.email?.message}>
            <Input type="email" placeholder="name@taxbeam.com" hasError={!!errors.email} {...register("email")} />
          </FormField>

          <Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting}>
            Send Reset Link
          </Button>
        </form>
      )}

      <Link
        href={APP_ROUTES.LOGIN}
        className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-forest hover:underline"
      >
        <Icon name="chevron-left" size={14} />
        <span>Back to Sign In</span>
      </Link>
    </div>
  );
}
