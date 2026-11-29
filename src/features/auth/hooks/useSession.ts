import { useCallback, useEffect, useRef, useState } from "react";

import { loadSession, subscribeToSessionChanges } from "../api/authApi";
import { createLatestOnly } from "../logic/latestOnly";
import { sessionStatus, type SessionStatus } from "../logic/sessionStatus";

export type SessionState = {
  /** "loading" until the stored session has been read and, if it had expired, renewed. */
  status: SessionStatus | "loading";
  /** Reads the stored session again, for "Erneut versuchen" when the server was unreachable. */
  retry: () => void;
};

/** The state of the Supabase session. The auth guard in the root layout decides on it. */
export function useSession(): SessionState {
  const [status, setStatus] = useState<SessionState["status"]>("loading");
  // A slow read must not overwrite a newer status from a retry or an auth event.
  const latest = useRef(createLatestOnly()).current;

  const read = useCallback(() => {
    const ticket = latest.start();
    const apply = (next: SessionStatus) => {
      if (latest.isLatest(ticket)) setStatus(next);
    };
    loadSession().then(
      (session) => apply(sessionStatus(session)),
      (error: unknown) => apply(sessionStatus(null, error)),
    );
  }, [latest]);

  useEffect(() => {
    read();
    const unsubscribe = subscribeToSessionChanges((session) => {
      latest.start();
      setStatus(sessionStatus(session));
    });
    return () => {
      unsubscribe();
      latest.cancel();
    };
  }, [read, latest]);

  const retry = useCallback(() => {
    setStatus("loading");
    read();
  }, [read]);

  return { status, retry };
}
