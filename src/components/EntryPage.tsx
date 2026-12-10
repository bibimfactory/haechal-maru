import Link from "next/link";
import { notFound } from "next/navigation";
import { findEntry, type Category } from "@/registry";
import { site } from "@/lib/site";
import CommentsSlot from "./CommentsSlot";

export default function EntryPage({ category, slug }: { category: Category; slug: string }) {
  const entry = findEntry(category, slug);
  if (!entry) notFound();
  const section = site.sections[category];
  const Component = entry.component;
  return (
    <main className="container">
      <p className="breadcrumb"><Link href={section.href}>← {section.label}</Link></p>
      <h1>{entry.emoji} {entry.title}</h1>
      <p className="lead">{entry.description}</p>
      <div className="panel"><Component /></div>
      {entry.allowComments !== false && <CommentsSlot category={category} slug={entry.slug} />}
    </main>
  );
}
