"use client";

import { useState, useTransition } from "react";
import { summarizeClientActivity, draftFollowUpEmail } from "@/lib/ai";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Brain,
  Mail,
  Copy,
  RefreshCw,
  Sparkles,
  CheckCheck,
} from "lucide-react";
import { toast } from "sonner";

interface AiPanelProps {
  clientId: string;
  clientName: string;
}

type ActionType = "summary" | "email" | null;

/** Renders **bold** markdown markers to <strong> */
function renderMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*[") || part.startsWith("_[")) {
      return <em key={i} className="text-muted-foreground">{part}</em>;
    }
    return <span key={i}>{part}</span>;
  });
}

export function AiPanel({ clientId, clientName }: AiPanelProps) {
  const [output, setOutput] = useState<{ text: string; demoMode: boolean } | null>(null);
  const [activeAction, setActiveAction] = useState<ActionType>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  const runAction = (action: ActionType) => {
    setActiveAction(action);
    setOutput(null);
    startTransition(async () => {
      try {
        let result;
        if (action === "summary") {
          result = await summarizeClientActivity(clientId);
        } else {
          result = await draftFollowUpEmail(clientId);
        }
        setOutput(result);
      } catch {
        toast.error("AI request failed. Please try again.");
        setActiveAction(null);
      }
    });
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Could not copy text.");
    }
  };

  return (
    <Card className="border-primary/30 bg-primary/5 sticky top-6">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center">
            <Sparkles size={13} className="text-primary" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            AI Assistant
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Powered by Gemini · {clientName}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Action buttons */}
        <Button
          variant="outline"
          className="w-full justify-start gap-2.5 h-11"
          onClick={() => runAction("summary")}
          disabled={isPending}
          aria-label="Summarize client activity"
        >
          <Brain size={15} className="shrink-0" />
          <span className="text-sm">Summarize activity</span>
        </Button>
        <Button
          className="w-full justify-start gap-2.5 h-11"
          onClick={() => runAction("email")}
          disabled={isPending}
          aria-label="Draft follow-up email"
        >
          <Mail size={15} className="shrink-0" />
          <span className="text-sm">Draft follow-up email</span>
        </Button>

        {/* Output area */}
        {(isPending || output) && (
          <div className="mt-4 space-y-2">
            {/* Demo mode badge */}
            {output?.demoMode && (
              <Badge className="w-full justify-center text-[11px] bg-amber-100 text-amber-700 border-amber-200 rounded-md py-1 h-auto">
                Demo mode — add GEMINI_API_KEY to .env for live AI
              </Badge>
            )}

            {/* Loading skeleton */}
            {isPending && (
              <div
                className="bg-muted rounded-lg p-4 min-h-[160px] space-y-2"
                aria-busy="true"
                aria-label="Loading AI response"
              >
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-[90%]" />
                <Skeleton className="h-3.5 w-[75%]" />
                <Skeleton className="h-3.5 w-full mt-2" />
                <Skeleton className="h-3.5 w-[85%]" />
              </div>
            )}

            {/* Output text */}
            {!isPending && output && (
              <div className="relative">
                <div className="bg-muted rounded-lg p-4 min-h-[160px] text-sm leading-relaxed whitespace-pre-wrap">
                  {renderMarkdown(output.text)}
                </div>
                {/* Copy + Regenerate controls */}
                <div className="flex gap-2 mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-7 text-xs gap-1.5"
                    onClick={handleCopy}
                    aria-label="Copy AI response"
                  >
                    {copied ? (
                      <>
                        <CheckCheck size={12} className="text-primary" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        Copy
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-7 text-xs gap-1.5"
                    onClick={() => runAction(activeAction)}
                    disabled={isPending}
                    aria-label="Regenerate AI response"
                  >
                    <RefreshCw size={12} className={isPending ? "animate-spin" : ""} />
                    Regenerate
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {!isPending && !output && (
          <p className="text-xs text-muted-foreground text-center pt-2 pb-1">
            Select an action above to get AI insights.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
