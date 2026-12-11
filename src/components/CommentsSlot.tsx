import { features } from "@/lib/site";
import type { Category } from "@/registry";
import Comments from "./social/Comments";

/** 댓글 자리. Supabase 설정이 있을 때만 그려요. */
export default function CommentsSlot({ category, slug }: { category: Category; slug: string }) {
  if (!features.comments) return null;
  return <Comments category={category} slug={slug} />;
}
