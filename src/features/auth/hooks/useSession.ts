import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";

import { loadSession, subscribeToSessionChanges } from "../api/authApi";
import { createLatestOnly } from "../logic/latestOnly";
import { sessionStatus, type SessionStatus } from "../logic/sessionStatus";

type SessionData = {
  /** "loading" until the stored session has been read and, if it had expired, renewed. */
  status: SessionStatus | "loading";
  /** Id of the signed-in user; null without a usable session. */
  userId: string | null;
};

export type SessionState = SessionData & {
  /** Reads the stored session again, for "Erneut versuchen" when the server was unreachable. */
  retry: () => void;
};

const LOADING: SessionData = { status: "loading", userId: null };

function dataOf(session: Session | null, error: unknown = null): SessionData {
  return { status: sessionStatus(session, error), userId: session?.user.id ?? null };
}

/** The state of the Supabase session. The auth guard in the root layout decides on it. */
export function useSession(): SessionState {
  const [data, setData] = useState<SessionData>(LOADING);
  // A slow read must not overwrite a newer status from a retry or an auth event.
  const [latest] = useState(createLatestOnly);

  const read = useCallback(() => {
    const ticket = latest.start();
    const apply = (next: SessionData) => {
      if (latest.isLatest(ticket)) setData(next);
    };
    loadSession().then(
      (session) => apply(dataOf(session)),
      (error: unknown) => apply(dataOf(null, error)),
    );
  }, [latest]);

  useEffect(() => {
    read();
    const unsubscribe = subscribeToSessionChanges((session) => {
      latest.start();
      setData(dataOf(session));
    });
    return () => {
      unsubscribe();
      latest.cancel();
    };
  }, [read, latest]);

  const retry = useCallback(() => {
    setData(LOADING);
    read();
  }, [read]);

  return { ...data, retry };
}
