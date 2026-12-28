import type { Metadata } from "next";
import "./globals.css";
import PwaRegister from "@/components/pwa-register";
import PwaInstallPrompt from "@/components/pwa-install-prompt";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Project 365 — Your direction",
  description: "An open-source personal growth and resolution tracker.",
  applicationName: "Project 365",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icons/icon-192.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/icon-192.svg", type: "image/svg+xml" }],
  },
  appleWebApp: {
    capable: true,
    title: "Project 365",
    statusBarStyle: "black-translucent",
  },
};

export const viewport = {
  themeColor: "#10110f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Read these dynamically so Next.js does not inline them during the image build.
  const publicSupabaseConfig = {
    url: process.env["NEXT_PUBLIC_SUPABASE_URL"] ?? "",
    anonKey: process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ?? "",
  };
  const configScript = `window.__PROJECT365_SUPABASE_CONFIG__ = ${JSON.stringify(publicSupabaseConfig).replace(/</g, "\\u003c")};`;

  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: configScript }} />
      </head>
      <body>
        <PwaRegister />
        {children}
        <PwaInstallPrompt />
      </body>
    </html>
  );
}
