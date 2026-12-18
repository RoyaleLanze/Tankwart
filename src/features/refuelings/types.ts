import type { Control } from "react-hook-form";

import type { SuggestionHint } from "@/features/stations/messages";

import type { RefuelingFormValues } from "./logic/formValues";
import type { StationLink } from "./logic/prefill";
import type { RefuelingFields } from "./logic/schema";
import type { SendErrorCode } from "./logic/sendError";

/**
 * What the user enters when adding or editing a refueling: the fields the schema validates
 * (M4, station name included) plus station id and address, full tank flag and note. Amounts
 * are whole numbers in database units (ADR 0012): ml, tenths of a cent per liter, cents, km.
 */
export type RefuelingInput = RefuelingFields & {
  /** Tankerkönig station id; null when the station was typed in as free text (M5). */
  stationId: string | null;
  stationAddress: string | null;
  isFullTank: boolean;
  previousMissed: boolean;
  note: string | null;
};

/** A stored refueling. Fits the inputs of the consumption and statistics logic as it is. */
export type Refueling = RefuelingInput & {
  id: string;
  vehicleId: string;
  createdAt: string;
  /** Object name of the receipt photo in the bucket (`<uid>/<id>.jpg`), null without a photo. */
  receiptPath: string | null;
};

/** A refueling recorded offline that is not on the server yet: waiting, or sending failed (ADR 0023). */
export type SyncState = "pending" | "failed";

/**
 * A refueling as the lists show it: stored on the server (no `syncState`) or still in the queue.
 * `syncError` says why sending failed; null if the reason is unknown.
 */
export type ListedRefueling = Refueling & {
  syncState?: SyncState;
  syncError?: SendErrorCode | null;
};

/** Why the camera could not be used; `denied` is fixed in the system settings, not in the app. */
export type CameraProblem = "denied" | "unavailable";

/** What the station field of the new-refueling form shows and can do for "Nächste Tankstelle" (M5). */
export type StationSuggestionModel = {
  onSuggest: () => void;
  isLoading: boolean;
  /** What the last suggestion brought or why it failed, shown below the field; cleared when the name changes. */
  hint?: SuggestionHint;
  /** Only set if the location permission is blocked for good: opens the system settings. */
  onOpenSettings?: () => void;
};

/** The quick picks below the station field of the new-refueling form, see useRecentStations. */
export type RecentStationsModel = {
  /** The chip row watches the station name of this form and leaves out the one that is entered. */
  control: Control<RefuelingFormValues, unknown, RefuelingInput>;
  refuelings: readonly Refueling[];
  onPick: (station: StationLink) => void;
};

/** What the receipt photo field of the form shows and can do (M3), see useReceiptPhoto. */
export type ReceiptFieldModel = {
  hasPhoto: boolean;
  /** The image to show: the taken photo or the signed link; null while it loads or failed. */
  uri: string | null;
  isLoading: boolean;
  loadFailed: boolean;
  cameraProblem: CameraProblem | null;
  /** A stored photo is about to be replaced or removed; only saving makes it final. */
  hasPendingChange: boolean;
  onTake: () => void;
  onRemove: () => void;
  /** Set only after removing a stored photo, until saved: brings the stored photo back. */
  onUndoRemove?: () => void;
  onOpenSettings: () => void;
  /**
   * Only the form for a new refueling sets it: without network a photo cannot be taken, and one
   * already taken blocks saving until it is removed (ADR 0023).
   */
  isOffline?: boolean;
};
