import { useEffect, useMemo } from "react";

import { useUserId } from "@/features/auth/hooks/sessionContext";

import { loadPriceCache, savePriceCache } from "../api/priceCacheStorage";
import type { SearchOrigin, StoredPrices } from "../logic/priceCache";
import type { StationList } from "../types";

/**
 * Keeps the last successfully loaded list on the device (M15) and hands it back when a search
 * failed (`failed`). Writing follows the data of the query, so a list that stays on screen
 * after a failed refresh is never stored again. Reading happens only for a failed search.
 */
export function usePriceCache(
  fresh: StationList | undefined,
  origin: SearchOrigin,
  failed: boolean,
): StoredPrices | null {
  const userId = useUserId();
  const originLabel = origin.kind === "place" ? origin.label : null;

  useEffect(() => {
    if (fresh) {
      savePriceCache(userId, {
        list: fresh,
        origin: originLabel === null ? { kind: "device" } : { kind: "place", label: originLabel },
      });
    }
  }, [fresh, originLabel, userId]);

  return useMemo(() => (failed ? loadPriceCache(userId) : null), [failed, userId]);
}
