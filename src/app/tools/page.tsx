import type { Metadata } from "next";
import CardGrid from "@/components/CardGrid";
import { listEntries } from "@/registry";
import { redirect } from "next/navigation";
import { site } from "@/lib/site";

const section = site.sections.tools;

export const metadata: Metadata = { title: section.label };

export default function Page() {
  if (!section.enabled) redirect(site.sections.plaza.href);
  return (
    <main className="container">
      <h1>{section.label}</h1>
      <p className="lead">{section.description}</p>
      <CardGrid category="tools" entries={listEntries("tools")} />
    </main>
  );
}
