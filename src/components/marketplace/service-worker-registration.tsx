"use client";

import { useEffect } from "react";

/**
 * Registers the minimal Sellbye service worker (offline page only).
 * Required for PWABuilder / TWA packaging on Android and enables
 * the branded offline screen when the device loses connection.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // SW is a progressive enhancement — ignore failures silently.
      });
    };
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return null;
}
