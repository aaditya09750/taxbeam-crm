"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button, FormField, Icon, Input } from "@/components/ui";
import { DEMO_AUTH_ACCOUNTS } from "@/data";
import { useAuth } from "@/hooks";
import { loginSchema, type LoginFormValues } from "@/lib/validations";

export function LoginForm() {
  const { login, quickSwitchRole } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: DEMO_AUTH_ACCOUNTS[0].user.email,
      password: DEMO_AUTH_ACCOUNTS[0].passwordHint,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    await login(values);
  };

  return (
    <div className="flex flex-1 flex-col justify-center bg-surface px-5 py-8 sm:px-10 lg:px-14 xl:px-20">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div>
          <h2 className="text-2xl sm:text-[28px] font-medium tracking-tight text-ink">Welcome Back</h2>
          <p className="mt-1.5 text-sm text-muted">Sign in with your Tax Beam account to access your workspace.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Email Address" required error={errors.email?.message}>
            <Input type="email" placeholder="name@taxbeam.com" hasError={!!errors.email} {...register("email")} />
          </FormField>

          <FormField label="Password" required error={errors.password?.message}>
            <div className="relative">
              <Input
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
          </FormField>

          <Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting}>
            Sign In
          </Button>
        </form>

        {/* Stage-1 Demo Quick Switchers (1-click sign-in across all 3 SOW roles) */}
        <div className="rounded-[20px] border border-line bg-canvas/80 p-4 space-y-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Stage-1 UI Preview • Quick Role Sign-In
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {DEMO_AUTH_ACCOUNTS.map((preset) => (
              <button
                key={preset.user.id}
                type="button"
                onClick={() => {
                  setValue("email", preset.user.email);
                  setValue("password", preset.passwordHint);
                  quickSwitchRole(preset.user.role);
                }}
                className="min-h-10 rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-all hover:border-lime-ring hover:bg-lime-tint"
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
    </div>
  );
}
