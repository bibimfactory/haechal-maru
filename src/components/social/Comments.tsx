"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getSupabase } from "@/lib/supabase/client";
import { hasRole, useUser } from "@/lib/supabase/useUser";
import type { Category } from "@/registry/types";

interface CommentRow {
  id: number;
  body: string;
  created_at: string;
  user_id: string;
  profiles: { nickname: string } | null;
}

const timeFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeStyle: "short" });

export default function Comments({ category, slug }: { category: Category; slug: string }) {
  const { user, profile } = useUser();
  const pathname = usePathname();
  const [rows, setRows] = useState<CommentRow[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    const { data } = await sb
      .from("comments")
      .select("id, body, created_at, user_id, profiles(nickname)")
      .eq("category", category)
      .eq("slug", slug)
      .order("created_at", { ascending: false })
      .limit(50)
      .returns<CommentRow[]>();
    setRows(data ?? []);
  }, [category, slug]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabase();
    const text = body.trim();
    if (!sb || !text) return;
    setBusy(true);
    setError(null);
    const { error } = await sb.from("comments").insert({ category, slug, body: text });
    setBusy(false);
    if (error) return setError(error.message.includes("너무 빨리") ? error.message : "댓글을 달지 못했어요.");
    setBody("");
    load();
  };

  const remove = async (id: number) => {
    await getSupabase()?.from("comments").delete().eq("id", id);
    load();
  };

  return (
    <section className="comments">
      <h2>댓글 <small>{rows.length}</small></h2>
      {user ? (
        <form onSubmit={submit} className="comment-form">
          <textarea value={body} maxLength={500} rows={3} placeholder="한마디 남겨 주세요" onChange={(e) => setBody(e.target.value)} />
          <button disabled={busy || !body.trim()}>남기기</button>
        </form>
      ) : (
        <p className="hint"><Link href={`/login?next=${encodeURIComponent(pathname)}`}>로그인</Link>하면 댓글을 달 수 있어요.</p>
      )}
      {error && <p className="error">{error}</p>}
      <ul className="comment-list">
        {rows.map((c) => (
          <li key={c.id}>
            <div className="comment-meta">
              <b>{c.profiles?.nickname ?? "알 수 없음"}</b>
              <span>{timeFormat.format(new Date(c.created_at))}</span>
              {(user?.id === c.user_id || hasRole(profile, "staff")) && <button className="link-btn" onClick={() => remove(c.id)}>삭제</button>}
            </div>
            <p>{c.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
