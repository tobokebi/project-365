"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function PwaInstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }

  if (!installEvent || dismissed || installed) return null;

  return (
    <aside className="fixed bottom-4 right-4 z-[60] flex w-[min( calc(100vw-2rem), 360px)] items-center gap-3 rounded-xl border border-[#d2b477]/25 bg-[#1a1b16] p-3 shadow-2xl shadow-black/30">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#d2b477]/10 text-[#d2b477]">
        <Download size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[#f0eee7]">Take Project 365 with you</p>
        <p className="mt-0.5 text-xs text-[#aaa99e]">Install it for a quicker, app-like experience.</p>
      </div>
      <button onClick={install} className="rounded-lg bg-[#d2b477] px-3 py-2 text-xs font-semibold text-[#17130b] hover:bg-[#e0c58f]">Install</button>
      <button onClick={() => setDismissed(true)} aria-label="Dismiss install prompt" className="rounded-md p-1 text-[#aaa99e] hover:text-white">
        <X size={16} />
      </button>
    </aside>
  );
}
