"use client";

import { useLeaderboard } from "@/lib/ranking";
import type { RankingConfig } from "@/registry/types";

export function formatScore(score: number, format: RankingConfig["format"]) {
  if (format === "seconds") return `${(score / 1000).toFixed(1)}초`;
  if (format === "cpm") return `${score}타`;
  return `${score}점`;
}

export default function Leaderboard({ game, format }: RankingConfig) {
  const rows = useLeaderboard(game);
  return (
    <section className="leaderboard">
      <h2>랭킹</h2>
      {rows === null ? (
        <p className="hint">불러오는 중…</p>
      ) : rows.length === 0 ? (
        <p className="hint">아직 기록이 없어요. 첫 번째 주인공이 되어 보세요!</p>
      ) : (
        <ol>
          {rows.map((r) => (
            <li key={r.rank}>
              <span className="rank">{r.rank}</span>
              <span className="name">{r.nickname}</span>
              <b>{formatScore(r.score, format)}</b>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
