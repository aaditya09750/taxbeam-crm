"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { APP_ROUTES } from "@/constants";
import { DEMO_AUTH_ACCOUNTS } from "@/data";
import { useAuth } from "@/hooks";
import { loginSchema, type LoginFormValues } from "@/lib/validations";
import { Button, FormField, Icon, Input } from "@/components/ui";

export function LoginForm() {
  const { login, quickSwitchRole } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      email: DEMO_AUTH_ACCOUNTS[0].user.email,
      password: DEMO_AUTH_ACCOUNTS[0].passwordHint,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      await login(values);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Unable to sign in. Verify your credentials.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div>
        <h2 className="text-2xl sm:text-[30px] font-medium tracking-tight text-ink">Welcome Back</h2>
        <p className="mt-1.5 text-sm text-muted">Sign in with your Tax Beam account to access your workspace.</p>
      </div>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {authError && (
          <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
            {authError}
          </div>
        )}
        <FormField label="Email Address" required error={errors.email?.message}>
          <Input type="email" placeholder="name@taxbeam.com" hasError={!!errors.email} {...register("email")} />
        </FormField>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="tb-login-password" className="text-xs font-medium text-ink-soft sm:text-[13px]">
              Password <span className="ml-0.5 text-danger">*</span>
            </label>
            <Link href={APP_ROUTES.FORGOT_PASSWORD} className="text-xs font-medium text-forest hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="tb-login-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              className="pr-11"
              hasError={!!errors.password}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
            >
              <Icon name={showPassword ? "eye-off" : "eye"} size={17} />
            </button>
          </div>
          {errors.password?.message && <p className="text-xs text-danger">{errors.password.message}</p>}
        </div>

        <Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting}>
          Sign In
        </Button>
      </form>

      {/* Stage-1 Demo Quick Switchers (Single-line non-wrapping pills across mobile & desktop) */}
      <div className="rounded-[20px] border border-line bg-canvas/80 p-4 space-y-2.5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
          Stage-1 UI Preview • Quick Role Sign-In
        </p>
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
          {DEMO_AUTH_ACCOUNTS.map((preset) => (
            <button
              key={preset.user.id}
              type="button"
              onClick={() => {
                setAuthError(null);
                setValue("email", preset.user.email);
                setValue("password", preset.passwordHint);
                void quickSwitchRole(preset.user.role).catch((err) => {
                  setAuthError(err instanceof Error ? err.message : "Could not switch role.");
                });
              }}
              className="min-h-10 rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink whitespace-nowrap transition-all hover:border-lime-ring hover:bg-lime-tint"
            >
              {preset.user.role === "SUPER_ADMIN"
                ? "Super Admin"
                : preset.user.role === "SALES_EXECUTIVE"
                  ? "Sales Exec"
                  : "Customer"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
