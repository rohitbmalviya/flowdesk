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

// Update to the real domain when deployed
const siteUrl = "https://flowdesk.example.com";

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
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "FlowDesk logo" }],
  },
  twitter: {
    card: "summary",
    title: "FlowDesk — CRM & Invoicing for Freelancers",
    description:
      "Manage clients, track deals, create invoices, and close more business with AI-powered follow-ups.",
    images: ["/icon-512.png"],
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
