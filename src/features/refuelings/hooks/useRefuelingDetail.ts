import { useMemo } from "react";

import type { Vehicle } from "@/features/vehicles/types";

import { findEntry } from "../logic/history";
import { useHistory } from "./useHistory";
import { useReceiptUrl } from "./useReceiptUrl";

/**
 * One refueling of the vehicle with its consumption result (M7), from the cached history, and the
 * link to its receipt photo (M3). `isLoaded` is false until the list is there; `entry` is
 * undefined then and when the refueling does not exist (anymore). `receipt` is null without photo.
 */
export function useRefuelingDetail(vehicle: Vehicle, id: string) {
  const { sections, insights, isError, isFetching, refetch } = useHistory(vehicle);
  const entry = useMemo(() => (sections ? findEntry(sections, id) : undefined), [sections, id]);
  const receiptPath = entry?.refueling.receiptPath ?? null;
  const url = useReceiptUrl(receiptPath);

  const receipt =
    receiptPath === null
      ? null
      : { uri: url.data ?? null, isLoading: url.isPending, loadFailed: url.isError };

  const insight = insights?.get(id);

  return {
    isLoaded: sections !== undefined,
    entry,
    insight,
    receipt,
    isError,
    isFetching,
    refetch,
  };
}
