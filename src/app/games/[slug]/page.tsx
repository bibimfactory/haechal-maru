import type { Metadata } from "next";
import EntryPage from "@/components/EntryPage";
import { findEntry, listEntries } from "@/registry";

export function generateStaticParams() {
  return listEntries("games").map((e) => ({ slug: e.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: findEntry("games", slug)?.title };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <EntryPage category="games" slug={slug} />;
}
