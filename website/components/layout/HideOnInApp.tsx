"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Hides the site header, footer and cookie banner on /in-app/* pages (shown inside the mobile app). */
export function HideOnInApp({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/in-app")) return null;
  return <>{children}</>;
}
