import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import { LoginForm } from "./login-form";
import { Zap } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-background">
      <div className="w-full max-w-md">
        <div className="bg-card border border-border rounded-xl p-8 shadow-sm">
          {/* Logo */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <Zap size={17} className="text-primary-foreground" />
            </div>
            <span className="font-semibold text-xl tracking-tight">FlowDesk</span>
          </div>

          <h1 className="text-2xl font-semibold text-center tracking-tight">Welcome back</h1>
          <p className="text-sm text-muted-foreground text-center mt-1 mb-6">
            Sign in to your workspace
          </p>

          <LoginForm />

          <Separator className="my-5" />

          <p className="text-sm text-center text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-primary font-medium hover:underline">
              Create one free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
