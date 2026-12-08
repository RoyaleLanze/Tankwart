import type { SyncState } from "@/features/refuelings/types";
import { translate, type TextKey } from "@/lib/i18n";

import { type BadgeTone, StatusBadge } from "./StatusBadge";

/** Icon, text and tone per state: icon and text carry the meaning, not the color. */
const BADGES: Record<SyncState, { icon: string; label: TextKey; tone: BadgeTone }> = {
  pending: { icon: "cloud-upload-outline", label: "refuelings.sync.pending", tone: "neutral" },
  failed: { icon: "alert-circle-outline", label: "refuelings.sync.failed", tone: "warning" },
};

/** The text of the badge, also for spoken labels that read a row as a whole. */
export function syncStateLabel(syncState: SyncState): string {
  return translate(BADGES[syncState].label);
}

/** "Noch nicht gesendet" or "Nicht gespeichert" for a refueling recorded offline (ADR 0023). */
export function SyncStateBadge({ syncState }: { syncState: SyncState }) {
  const { icon, tone } = BADGES[syncState];
  return <StatusBadge icon={icon} label={syncStateLabel(syncState)} tone={tone} />;
}
