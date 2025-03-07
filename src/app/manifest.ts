import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FlowDesk — CRM & Invoicing for Freelancers",
    short_name: "FlowDesk",
    description:
      "Manage clients, track deals, create invoices, and close more business with AI-powered follow-ups.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#158a4e",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
