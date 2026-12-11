import type { Metadata } from "next";
import EntryPage from "@/components/EntryPage";
import { findEntry, listEntries } from "@/registry";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return listEntries("games").map((e) => ({ slug: e.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = findEntry("games", slug);
  if (!entry) return {};
  return {
    title: entry.title,
    description: entry.description,
    openGraph: { title: `${entry.emoji} ${entry.title} · ${site.name}`, description: entry.description, siteName: site.name, locale: "ko_KR", type: "website" },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <EntryPage category="games" slug={slug} />;
}
