import { features } from "@/lib/site";
import type { Category } from "@/registry";

/**
 * 댓글이 들어갈 자리. 지금은 아무것도 그리지 않아요.
 * Supabase 단계에서 features.comments 를 켜고, (category, slug) 를 키로 댓글을 불러오면 돼요.
 */
export default function CommentsSlot({ category, slug }: { category: Category; slug: string }) {
  if (!features.comments) return null;
  return <section className="comments" data-category={category} data-slug={slug} />;
}
