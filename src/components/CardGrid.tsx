import Link from "next/link";
import type { Category, RegistryEntry } from "@/registry";

export default function CardGrid({ category, entries }: { category: Category; entries: RegistryEntry[] }) {
  return (
    <ul className="grid">
      {entries.map((e) => (
        <li key={e.slug}>
          <Link href={`/${category}/${e.slug}`} className="card">
            <span className="card-emoji" aria-hidden>{e.emoji}</span>
            <strong>{e.title}</strong>
            <span className="card-desc">{e.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
