"use client";

import { useEffect } from "react";

export default function OfflineLibrary() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;

    let active = true;
    const warm = () => {
      void navigator.serviceWorker.register("/library-worker.js")
        .then(() => navigator.serviceWorker.ready)
        .then(({ active: worker }) => {
          if (active) worker?.postMessage("cache-library");
        })
        .catch(() => {});
    };
    warm();
    window.addEventListener("online", warm);
    return () => {
      active = false;
      window.removeEventListener("online", warm);
    };
  }, []);

  return null;
}
