import { useQuery } from "@tanstack/react-query";

import { getReceiptUrl } from "../api/receiptsApi";
import { RECEIPT_URL_TTL_SECONDS } from "../logic/receiptPath";

const MS_PER_SECOND = 1000;
// Half the lifetime of the link: a cached link is never close to its expiry when it is shown.
const URL_STALE_MS = (RECEIPT_URL_TTL_SECONDS * MS_PER_SECOND) / 2;

export const receiptUrlKey = (path: string) => ["receipt-url", path] as const;

/** The short-lived link of a stored photo; `path` null (no photo) runs no request. */
export function useReceiptUrl(path: string | null) {
  return useQuery({
    queryKey: receiptUrlKey(path ?? ""),
    queryFn: () => getReceiptUrl(path ?? ""),
    enabled: path !== null,
    staleTime: URL_STALE_MS,
    gcTime: URL_STALE_MS,
  });
}
