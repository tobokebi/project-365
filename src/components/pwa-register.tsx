"use client";

import { useEffect, useState } from "react";

export default function PwaRegister() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    let registration: ServiceWorkerRegistration | undefined;
    let hadController = Boolean(navigator.serviceWorker.controller);

    const handleControllerChange = () => {
      // The first controller on a fresh install is not an app update.
      if (hadController) {
        setUpdateReady(true);
      } else {
        hadController = true;
      }
    };

    const checkForUpdate = () => {
      void registration?.update().catch((error: unknown) => {
        console.warn("Project 365 could not check for a service worker update:", error);
      });
    };

    const register = () => {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((nextRegistration) => {
          registration = nextRegistration;
        })
        .catch((error: unknown) => {
          console.error("Project 365 service worker registration failed:", error);
        });
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
    window.addEventListener("focus", checkForUpdate);

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      window.removeEventListener("focus", checkForUpdate);
      window.removeEventListener("load", register);
    };
  }, []);

  if (!updateReady) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[70] flex w-[min(360px,calc(100vw-2rem))] items-center gap-3 rounded-xl border border-[#d2b477]/25 bg-[#1a1b16] p-3 shadow-2xl shadow-black/30"
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[#f0eee7]">A new version is ready</p>
        <p className="mt-0.5 text-xs leading-relaxed text-[#aaa99e]">
          Refresh Project 365 to apply the latest improvements.
        </p>
      </div>
      <button
        onClick={() => window.location.reload()}
        className="shrink-0 rounded-lg bg-[#d2b477] px-3 py-2 text-xs font-semibold text-[#17130b] hover:bg-[#e0c58f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d2b477]"
      >
        Refresh
      </button>
    </aside>
  );
}
