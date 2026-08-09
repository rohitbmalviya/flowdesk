import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Resolved at build time: an explicit custom domain if set, else the stable
// Vercel production domain, else the per-deployment URL (preview builds),
// else local dev. This has to be an absolute URL — link-preview scrapers
// (WhatsApp, Slack, LinkedIn) will not resolve a relative og:image.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "FlowDesk — CRM & Invoicing for Freelancers",
    template: "%s | FlowDesk",
  },
  description:
    "Manage clients, track deals, create invoices, and close more business with AI-powered follow-ups.",
  applicationName: "FlowDesk",
  keywords: [
    "CRM for freelancers",
    "invoicing software",
    "deal pipeline",
    "client management",
    "freelancer invoices",
    "AI follow-ups",
    "sales tracking",
  ],
  authors: [{ name: "FlowDesk" }],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "FlowDesk",
    title: "FlowDesk — CRM & Invoicing for Freelancers",
    description:
      "Manage clients, track deals, create invoices, and close more business with AI-powered follow-ups.",
    // Image comes from src/app/opengraph-image.tsx (1200x630). Do not add an
    // `images` key here — an explicit entry overrides the file convention.
  },
  twitter: {
    card: "summary_large_image",
    title: "FlowDesk — CRM & Invoicing for Freelancers",
    description:
      "Manage clients, track deals, create invoices, and close more business with AI-powered follow-ups.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1512" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakartaSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
