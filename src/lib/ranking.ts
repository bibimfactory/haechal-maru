"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { useUser } from "@/lib/supabase/useUser";

import type { RankingConfig } from "@/registry/types";

/** 랭킹에 쓰는 게임 이름. DB 의 start_game 목록과 같아야 해요. */
export type RankedGame = RankingConfig["game"];

const listeners = new Set<() => void>();
/** 새 기록이 들어가면 랭킹표를 다시 불러오게 알려요 */
export function onScoreSaved(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export type SubmitResult =
  | { status: "saved"; score: number }
  | { status: "rejected" }
  | { status: "guest" }
  | { status: "off" };

/**
 * 게임 한 판을 서버에 기록하는 훅.
 * 게임을 시작할 때 start(), 끝날 때 finish(점수) 를 불러요.
 * 로그인하지 않았으면 아무것도 하지 않아요.
 */
export function useScoreSubmit(game: RankedGame) {
  const { user } = useUser();
  const session = useRef<Promise<string | null> | null>(null);
  const [last, setLast] = useState<SubmitResult | null>(null);

  const start = useCallback(() => {
    setLast(null);
    const sb = getSupabase();
    if (!sb || !user) {
      session.current = null;
      return;
    }
    session.current = Promise.resolve(sb.rpc("start_game", { p_game: game })).then(({ data, error }) =>
      error ? null : (data as string),
    );
  }, [game, user]);

  const finish = useCallback(
    async (score: number, detail: Record<string, unknown> = {}): Promise<SubmitResult> => {
      const sb = getSupabase();
      let result: SubmitResult;
      if (!sb) result = { status: "off" };
      else if (!user || !session.current) result = { status: "guest" };
      else {
        const sid = await session.current;
        session.current = null;
        if (!sid) result = { status: "rejected" };
        else {
          const { data, error } = await sb.rpc("submit_score", {
            p_session: sid,
            p_score: Math.round(score),
            p_detail: detail,
          });
          result = error || data === null ? { status: "rejected" } : { status: "saved", score: data as number };
          if (result.status === "saved") listeners.forEach((fn) => fn());
        }
      }
      setLast(result);
      return result;
    },
    [user],
  );

  return { start, finish, last };
}

export interface LeaderRow {
  rank: number;
  nickname: string;
  score: number;
  created_at: string;
}

export function useLeaderboard(game: RankedGame, limit = 10) {
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  const load = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    const { data } = await sb.rpc("leaderboard", { p_game: game, p_limit: limit });
    setRows((data as LeaderRow[]) ?? []);
  }, [game, limit]);
  useEffect(() => {
    load();
    return onScoreSaved(load);
  }, [load]);
  return rows;
}
