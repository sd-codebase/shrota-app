import type { ReactNode } from "react";
import { PrivacyBody } from "@/components/legal/PrivacyBody";
import { TermsBody } from "@/components/legal/TermsBody";
import { CookiePolicyBody } from "@/components/legal/CookiePolicyBody";
import { CopyrightPolicyBody } from "@/components/legal/CopyrightPolicyBody";

export interface LegalPage {
  title: string;
  effective: string;
  /** inApp=true renders the text with no links. */
  render: (inApp: boolean) => ReactNode;
}

/** Pages shown inside the mobile app at /in-app/<slug>. Add a page here to make it available. */
export const LEGAL_PAGES: Record<string, LegalPage> = {
  privacy: { title: "Privacy Policy", effective: "16/10/2026", render: (inApp) => <PrivacyBody inApp={inApp} /> },
  terms: { title: "Terms and Conditions", effective: "09/12/2026", render: (inApp) => <TermsBody inApp={inApp} /> },
  "cookie-policy": { title: "Cookie Policy", effective: "23/09/2026", render: (inApp) => <CookiePolicyBody inApp={inApp} /> },
  "copyright-policy": { title: "Copyright Policy", effective: "23/09/2026", render: (inApp) => <CopyrightPolicyBody inApp={inApp} /> },
};
