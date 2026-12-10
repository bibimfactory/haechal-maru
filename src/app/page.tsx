import Link from "next/link";
import CardGrid from "@/components/CardGrid";
import { listEntries } from "@/registry";
import { site } from "@/lib/site";

export default function Home() {
  const { tools, games, plaza } = site.sections;
  return (
    <main className="container">
      <section className="hero">
        <h1>{site.name}</h1>
        <p>{site.tagline}</p>
      </section>

      <section>
        <h2><Link href={tools.href}>{tools.label}</Link> <small>{tools.description}</small></h2>
        <CardGrid category="tools" entries={listEntries("tools")} />
      </section>

      <section>
        <h2><Link href={games.href}>{games.label}</Link> <small>{games.description}</small></h2>
        <CardGrid category="games" entries={listEntries("games")} />
      </section>

      <section>
        <h2>{plaza.label} <small>{plaza.description}</small></h2>
      </section>
    </main>
  );
}
