"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Zap, ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

const signupSchema = z.object({
  display_name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Must contain an uppercase letter")
    .regex(/[0-9]/, "Must contain a number"),
  company_name: z.string().min(2, "Company name is required"),
});

type SignupForm = z.infer<typeof signupSchema>;

const BENEFITS = [
  "12 specialized AI agents ready to work",
  "Persistent memory and company knowledge",
  "Durable background task execution",
  "Real-time team chat and meetings",
];

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupForm>({ resolver: zodResolver(signupSchema) });

  const onSubmit = async (data: SignupForm) => {
    setError(null);
    const { error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          display_name: data.display_name,
          company_name: data.company_name,
        },
      },
    });
    if (authError) {
      setError(authError.message);
      return;
    }
    setSuccess(true);
    setTimeout(() => router.push("/onboarding"), 2000);
  };

  if (success) {
    return (
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl p-8 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Account created!</h2>
          <p className="text-slate-500 text-sm">Redirecting to setup your workspace…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Left: benefits */}
      <div className="hidden md:flex flex-col justify-center p-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <p className="font-bold text-white text-xl">VenturePilot AI</p>
        </div>
        <h2 className="text-3xl font-bold text-white mb-3 leading-tight">
          Your AI founding team starts here.
        </h2>
        <p className="text-slate-400 mb-8">
          Delegate to specialized agents that coordinate, remember, and execute — while you stay in control.
        </p>
        <div className="space-y-3">
          {BENEFITS.map((benefit) => (
            <div key={benefit} className="flex items-center gap-3">
              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span className="text-slate-300 text-sm">{benefit}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right: form */}
      <div className="bg-white rounded-2xl shadow-2xl p-8">
        <div className="flex items-center gap-3 mb-6 md:hidden">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <p className="font-bold text-slate-900">VenturePilot</p>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 mb-1">Create workspace</h1>
        <p className="text-slate-500 text-sm mb-6">Get your AI team ready in minutes</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="display_name">Your name</Label>
              <Input
                id="display_name"
                placeholder="Alex Johnson"
                {...register("display_name")}
                className={errors.display_name ? "border-red-300" : ""}
              />
              {errors.display_name && (
                <p className="text-xs text-red-500">{errors.display_name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="company_name">Company name</Label>
              <Input
                id="company_name"
                placeholder="Acme Inc."
                {...register("company_name")}
                className={errors.company_name ? "border-red-300" : ""}
              />
              {errors.company_name && (
                <p className="text-xs text-red-500">{errors.company_name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Work email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                {...register("email")}
                className={errors.email ? "border-red-300" : ""}
              />
              {errors.email && (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Min. 8 characters"
                {...register("password")}
                className={errors.password ? "border-red-300" : ""}
              />
              {errors.password && (
                <p className="text-xs text-red-500">{errors.password.message}</p>
              )}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            variant="emerald"
            className="w-full"
            size="lg"
            loading={isSubmitting}
          >
            Create workspace
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>

          <p className="text-xs text-slate-400 text-center">
            By signing up, you agree to our Terms of Service and Privacy Policy.
          </p>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-emerald-600 hover:text-emerald-700 font-medium"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
