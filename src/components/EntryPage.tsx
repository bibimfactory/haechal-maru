import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { findEntry, type Category } from "@/registry";
import { features, site } from "@/lib/site";
import CommentsSlot from "./CommentsSlot";
import Leaderboard from "./social/Leaderboard";

export default function EntryPage({ category, slug }: { category: Category; slug: string }) {
  const entry = findEntry(category, slug);
  if (!entry) notFound();
  const section = site.sections[category];
  if (!section.enabled) redirect(site.sections.plaza.href);
  const Component = entry.component;
  return (
    <main className="container">
      <p className="breadcrumb"><Link href={section.href}>← {section.label}</Link></p>
      <h1>{entry.emoji} {entry.title}</h1>
      <p className="lead">{entry.description}</p>
      <div className="panel"><Component /></div>
      {features.ranking && entry.ranking && <Leaderboard {...entry.ranking} />}
      {entry.allowComments !== false && <CommentsSlot category={category} slug={entry.slug} />}
    </main>
  );
}
