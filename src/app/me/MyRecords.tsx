"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase/client";
import { useUser } from "@/lib/supabase/useUser";
import { formatScore } from "@/components/social/Leaderboard";
import { games } from "@/registry/games";
import type { LeaderRow } from "@/lib/ranking";

interface Row {
  slug: string;
  title: string;
  emoji: string;
  best: string | null;
  plays: number;
  rank: string;
}

const LOWER_IS_BETTER = new Set(["minesweeper", "slide"]);

export default function MyRecords() {
  const { user, profile } = useUser();
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !user) return;
    let alive = true;
    (async () => {
      const ranked = games.filter((g) => g.ranking);
      const result = await Promise.all(
        ranked.map(async (g): Promise<Row> => {
          const { game, format } = g.ranking!;
          const [{ data: mine }, { data: board }] = await Promise.all([
            sb.from("scores").select("score").eq("user_id", user.id).eq("game", game),
            sb.rpc("leaderboard", { p_game: game, p_limit: 50 }),
          ]);
          const scores = (mine ?? []).map((r) => r.score as number);
          const best = scores.length
            ? LOWER_IS_BETTER.has(game) ? Math.min(...scores) : Math.max(...scores)
            : null;
          const me = ((board as LeaderRow[]) ?? []).find((r) => r.nickname === profile?.nickname);
          return {
            slug: g.slug,
            title: g.title,
            emoji: g.emoji,
            best: best === null ? null : formatScore(best, format),
            plays: scores.length,
            rank: best === null ? "-" : me ? `${me.rank}위` : "50위 밖",
          };
        }),
      );
      if (alive) setRows(result);
    })();
    return () => {
      alive = false;
    };
  }, [user, profile?.nickname]);

  if (!user) return null;
  return (
    <section className="records">
      <h2>내 기록</h2>
      {rows === null ? (
        <p className="hint">불러오는 중…</p>
      ) : (
        <table>
          <thead>
            <tr><th>게임</th><th>최고 기록</th><th>순위</th><th>판 수</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug}>
                <td><Link href={`/games/${r.slug}`}>{r.emoji} {r.title}</Link></td>
                <td>{r.best ?? "기록 없음"}</td>
                <td>{r.rank}</td>
                <td>{r.plays}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
