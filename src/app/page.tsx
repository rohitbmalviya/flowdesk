import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import {
  TrendingUp,
  Users,
  FileText,
  Zap,
  Brain,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <Zap size={13} className="text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm tracking-tight">FlowDesk</span>
          </Link>
          <div className="flex items-center gap-2">
            {user ? (
              <Link href="/dashboard" className={cn(buttonVariants({ size: "sm" }))}>
                Go to Dashboard <ArrowRight size={14} className="ml-1" />
              </Link>
            ) : (
              <>
                <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                  Sign in
                </Link>
                <Link href="/register" className={cn(buttonVariants({ size: "sm" }))}>
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-16 lg:pt-28 lg:pb-24">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <Badge variant="outline" className="text-primary border-primary/30 bg-primary/5 text-xs font-medium">
                AI-Powered CRM
              </Badge>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
                Close more deals,
                <span className="text-primary"> effortlessly.</span>
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-lg">
                FlowDesk gives freelancers a complete pipeline, invoicing, and AI follow-up system — all in one place.
              </p>
              <div className="flex flex-wrap gap-3">
                {user ? (
                  <Link href="/dashboard" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6")}>
                    Open Dashboard <ArrowRight size={16} className="ml-2" />
                  </Link>
                ) : (
                  <>
                    <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6")}>
                      Start for free <ArrowRight size={16} className="ml-2" />
                    </Link>
                    <Link href="/login" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-6")}>
                      Sign in
                    </Link>
                  </>
                )}
              </div>
              <ul className="space-y-2">
                {[
                  "No credit card required",
                  "5-stage pipeline kanban board",
                  "AI follow-up email drafting",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 size={15} className="text-primary shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Dashboard mockup */}
            <div className="relative">
              <div className="bg-card rounded-xl border border-border shadow-xl overflow-hidden">
                <div className="bg-sidebar px-4 py-3 flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-sidebar-border/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-sidebar-border/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-sidebar-border/60" />
                  <span className="ml-2 text-xs text-sidebar-foreground/40">FlowDesk Dashboard</span>
                </div>
                <div className="p-5 space-y-4 bg-muted/30">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Clients", value: "24", color: "text-foreground" },
                      { label: "Pipeline", value: "₹4,20,000", color: "text-accent-foreground" },
                      { label: "Won This Month", value: "₹85,000", color: "text-primary" },
                      { label: "Outstanding", value: "₹1,20,000", color: "text-accent-foreground" },
                    ].map((card) => (
                      <div key={card.label} className="bg-card rounded-lg p-3 border border-border">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                          {card.label}
                        </p>
                        <p className={`text-lg font-bold tabular-nums mt-1 ${card.color}`}>
                          {card.value}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="bg-card rounded-lg p-3 border border-border">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span className="text-xs text-muted-foreground">Revenue — last 6 months</span>
                    </div>
                    <div className="flex items-end gap-1 h-16">
                      {[30, 45, 60, 40, 75, 85].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-sm bg-primary/20"
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Social proof strip */}
        <section className="border-y border-border bg-muted/50 py-5">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <p className="text-center text-sm text-muted-foreground">
              Trusted by <span className="font-semibold text-foreground">200+</span> freelancers and independent consultants
            </p>
          </div>
        </section>

        {/* Feature grid */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">Everything you need to run your business</h2>
            <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
              Built for the way freelancers actually work — fast, focused, and distraction-free.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: TrendingUp,
                title: "Pipeline Tracking",
                desc: "Visualize every deal from first contact to close. Five-stage kanban board keeps you on top of every opportunity.",
              },
              {
                icon: Brain,
                title: "AI-Powered Follow-Ups",
                desc: "One click drafts a personalized follow-up email using your client history. Powered by Google Gemini — the AI that actually understands context.",
              },
              {
                icon: FileText,
                title: "Professional Invoicing",
                desc: "Create, send, and track invoices in seconds. Print-ready PDFs, line items, and automatic invoice numbering.",
              },
              {
                icon: Users,
                title: "Client Management",
                desc: "Full client profiles with activity timelines, deal history, and notes. Never lose context on a relationship.",
              },
              {
                icon: Zap,
                title: "Revenue Dashboard",
                desc: "See your pipeline value, won deals, and outstanding invoices at a glance every morning.",
              },
              {
                icon: CheckCircle2,
                title: "Activity Timeline",
                desc: "Log calls, emails, meetings, and notes against every client. Build a complete interaction history automatically.",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="p-6 rounded-xl border border-border bg-card hover:shadow-sm transition-shadow">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Icon size={20} className="text-primary" />
                </div>
                <h3 className="font-semibold text-base mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* AI feature spotlight */}
        <section className="bg-muted/50 border-y border-border py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="border-l-4 border-primary pl-6 mb-10">
              <span className="text-xs font-semibold uppercase tracking-widest text-primary">The differentiator</span>
              <h2 className="text-3xl font-bold tracking-tight mt-2">
                Let AI draft the email you were putting off
              </h2>
              <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
                FlowDesk reads your client&apos;s entire history — deals, notes, calls, meetings — and drafts a
                personalized follow-up in seconds. You review, you send. That&apos;s it.
              </p>
            </div>
            <div className="bg-card rounded-xl border border-primary/20 shadow-md p-6 max-w-2xl">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center">
                  <Brain size={13} className="text-primary" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">AI Assistant</span>
                <Badge className="ml-auto bg-amber-100 text-amber-700 border-amber-200 text-[10px]">
                  Demo mode — add API key for live AI
                </Badge>
              </div>
              <div className="space-y-3 text-sm">
                <div className="bg-muted rounded-lg p-4 text-muted-foreground leading-relaxed">
                  <p><strong>Subject:</strong> Follow-up — Brand Strategy Project</p>
                  <br />
                  <p>Hi Priya,</p>
                  <br />
                  <p>I wanted to follow up on our call last Tuesday regarding the Brand Strategy engagement. We&apos;ve made great progress on the initial deliverables...</p>
                </div>
                <div className="flex gap-2">
                  <button className={cn(buttonVariants({ variant: "outline", size: "sm" }), "text-xs h-7")}>Copy</button>
                  <button className={cn(buttonVariants({ variant: "outline", size: "sm" }), "text-xs h-7")}>Regenerate</button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA banner */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 text-center">
          <h2 className="text-3xl font-bold tracking-tight mb-4">Ready to close more deals?</h2>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">
            Join FlowDesk today. It takes under 2 minutes to set up.
          </p>
          {user ? (
            <Link href="/dashboard" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6")}>
              Open Dashboard <ArrowRight size={16} className="ml-2" />
            </Link>
          ) : (
            <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6")}>
              Start for free <ArrowRight size={16} className="ml-2" />
            </Link>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <Zap size={11} className="text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm">FlowDesk</span>
          </div>
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} FlowDesk. Built as a portfolio demo.
          </p>
        </div>
      </footer>
    </div>
  );
}
