import type { Category, RegistryEntry } from "./types";
import { tools } from "./tools";
import { games } from "./games";

export type { Category, RegistryEntry };

export const registry: Record<Category, RegistryEntry[]> = { tools, games };

export function listEntries(category: Category): RegistryEntry[] {
  return registry[category].filter((e) => !e.hidden);
}

export function findEntry(category: Category, slug: string): RegistryEntry | undefined {
  return registry[category].find((e) => e.slug === slug);
}
