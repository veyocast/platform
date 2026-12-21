"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function PlaybackRefresh({ recovering = false }: { recovering?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.hidden || document.querySelector('[role="dialog"]') ||
          document.activeElement?.matches("input,textarea,select,[contenteditable=true]")) return;
      router.refresh();
    };
    const timer = window.setInterval(refresh, recovering ? 10_000 : 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router, recovering]);
  return null;
}
