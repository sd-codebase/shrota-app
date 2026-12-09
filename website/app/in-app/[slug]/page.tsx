import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { LEGAL_PAGES } from "@/lib/legalPages";

// Shown inside the mobile app's web view: no links, no navigation, only the page text.
export const dynamicParams = false;
export const revalidate = 86400; // so the copyright year rolls over without a redeploy

export function generateStaticParams() {
  return Object.keys(LEGAL_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = LEGAL_PAGES[slug];
  return {
    title: page ? `${page.title} - Shrota` : "Shrota",
    robots: { index: false, follow: false },
    other: { "format-detection": "telephone=no, email=no, address=no" },
  };
}

export default async function InAppPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = LEGAL_PAGES[slug];
  if (!page) notFound();

  return (
    <div className="in-app-page min-h-screen bg-black px-4 pb-8 pt-6">
      <div className="mx-auto max-w-2xl">
        <div className="mx-auto mb-6 h-[190px] w-[236px] overflow-hidden rounded-2xl bg-white">
          <Image
            src="/shrota-logo-eng.png"
            alt="Shrota"
            width={236}
            height={236}
            priority
            className="h-full w-full object-cover"
            style={{ objectPosition: "center 73%" }}
          />
        </div>
        <h1 className="mb-1 text-center text-3xl font-bold">{page.title}</h1>
        <p className="mb-6 text-center text-sm text-text-secondary">
          Operated by Shravanam Soft Solutions LLP · Effective Date: {page.effective}
        </p>
        {page.render(true)}
        <p className="mt-8 text-center text-xs text-text-secondary">
          © {new Date().getFullYear()} Shrota. All rights reserved.
        </p>
      </div>
    </div>
  );
}
