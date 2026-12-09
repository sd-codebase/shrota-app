import Link from "next/link";
import type { ReactNode } from "react";

/** A normal link on the website; plain text inside the app, where nothing may be tappable. */
export function LegalLink({ href, inApp, children }: { href: string; inApp: boolean; children: ReactNode }) {
  if (inApp) return <span className="text-brand-blue">{children}</span>;
  return (
    <Link href={href} className="text-brand-blue hover:underline">
      {children}
    </Link>
  );
}
