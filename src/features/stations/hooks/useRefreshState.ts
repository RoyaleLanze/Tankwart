import { useState } from "react";

import type { StationsErrorCode } from "../logic/pricesErrors";
import type { StationList } from "../types";

/**
 * The state around "refresh" and "retry" (see useRefreshActions), kept apart so the view can
 * read it before the actions (which need the view) exist.
 */
export function useRefreshState() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [previousList, setPreviousList] = useState<StationList | null>(null);
  // While a refresh locates, the device has no result (`location` is undefined). The hint
  // "approximate position" keeps the state of the position from before instead of blinking away.
  const [approximateBefore, setApproximateBefore] = useState(false);
  // Whether the failure banner was up when the running request (retry, pull) started: it stays
  // until that request succeeded (see StationsViewInput.failureShown).
  const [failureShown, setFailureShown] = useState<StationsErrorCode | null>(null);

  // Every new search starts without the old list and without a carried-over failure banner.
  const forgetList = () => {
    setPreviousList(null);
    setFailureShown(null);
  };
  return {
    isRefreshing,
    setIsRefreshing,
    previousList,
    setPreviousList,
    approximateBefore,
    setApproximateBefore,
    failureShown,
    setFailureShown,
    forgetList,
  };
}

export type RefreshState = ReturnType<typeof useRefreshState>;
