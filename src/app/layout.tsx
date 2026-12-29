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
  // Apply saved Paper / Dark theme before first paint to prevent a theme flash.
  const themeScript = `(function(){try{var t=localStorage.getItem("project-365:theme");if(t==="paper"||t==="dark"){document.documentElement.setAttribute("data-theme",t);}else{document.documentElement.setAttribute("data-theme","dark");}}catch(e){}})();`;

  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..500&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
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
