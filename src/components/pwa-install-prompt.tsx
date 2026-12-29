"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "project-365-install-prompt-dismissed";

export default function PwaInstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [isIosDevice, setIsIosSafari] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      // Storage may be unavailable; the prompt can still work for this session.
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

    const userAgent = window.navigator.userAgent;
    const isIos =
      /iPad|iPhone|iPod/.test(userAgent) ||
      (userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent);
    setIsIosSafari(isIos && isSafari && !isStandalone);
    setInstalled(isStandalone);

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
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
    } catch (error) {
      console.error("Project 365 install prompt failed:", error);
    } finally {
      setInstallEvent(null);
    }
  }

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Dismiss for this session even when storage is unavailable.
    }
  }

  if (dismissed || installed || (!installEvent && !isIosDevice)) return null;

  return (
    <aside
      className="fixed bottom-4 right-4 z-[60] flex w-[min(380px,calc(100vw-2rem))] items-start gap-3 rounded-xl border border-[#d2b477]/25 bg-[#1a1b16] p-3 shadow-2xl shadow-black/30"
      aria-label="Install Project 365"
    >
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#d2b477]/10 text-[#d2b477]">
        {isIosDevice ? <Share size={18} /> : <Download size={18} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[#f0eee7]">Take Project 365 with you</p>
        {isIosDevice ? (
          <>
            <p className="mt-0.5 text-xs leading-relaxed text-[#aaa99e]">
              Add it to your Home Screen for an app-like experience.
            </p>
            {showIosSteps && (
              <ol className="mt-2 list-inside list-decimal space-y-1 text-xs leading-relaxed text-[#d4d1c7]">
                <li>Open your browser&apos;s Share menu.</li>
                <li>Choose “Add to Home Screen”.</li>
                <li>Tap “Add” to finish.</li>
              </ol>
            )}
            <button
              onClick={() => setShowIosSteps((value) => !value)}
              className="mt-2 text-xs font-semibold text-[#d2b477] hover:text-[#e0c58f]"
              aria-expanded={showIosSteps}
            >
              {showIosSteps ? "Hide instructions" : "How to install"}
            </button>
          </>
        ) : (
          <p className="mt-0.5 text-xs text-[#aaa99e]">
            Install it for a quicker, app-like experience.
          </p>
        )}
      </div>
      {!isIosDevice && (
        <button
          onClick={install}
          className="rounded-lg bg-[#d2b477] px-3 py-2 text-xs font-semibold text-[#17130b] hover:bg-[#e0c58f]"
        >
          Install
        </button>
      )}
      <button
        onClick={dismiss}
        aria-label="Dismiss install prompt"
        className="rounded-md p-1 text-[#aaa99e] hover:text-white"
      >
        <X size={16} />
      </button>
    </aside>
  );
}
