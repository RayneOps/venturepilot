import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: {
    template: "%s | VenturePilot AI",
    default: "VenturePilot AI — Your AI Founding Team",
  },
  description:
    "VenturePilot AI gives founders access to a coordinated team of specialized AI agents that operate like a real workforce.",
  keywords: ["AI", "startup", "founder", "agents", "business", "VenturePilot"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
