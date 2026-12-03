"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

function takeFlash() {
  const m = document.cookie.match(/(?:^|;\s*)kns_flash=([^;]*)/);
  if (!m) return;
  document.cookie = "kns_flash=; Max-Age=0; path=/admin";
  toast.success(decodeURIComponent(m[1]));
}

/**
 * Shows the one-time message a server action left in the `kns_flash` cookie before redirecting.
 * Checks again shortly after a navigation, since the redirect can land before the cookie is readable.
 */
export function FlashToast() {
  const pathname = usePathname();
  useEffect(() => {
    takeFlash();
    const timers = [150, 600, 1500].map((ms) => setTimeout(takeFlash, ms));
    return () => timers.forEach(clearTimeout);
  }, [pathname]);
  return null;
}
