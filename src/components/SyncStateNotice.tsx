import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { syncErrorText } from "@/features/refuelings/messages";
import type { SendErrorCode } from "@/features/refuelings/logic/sendError";
import type { SyncState } from "@/features/refuelings/types";
import { spacing } from "@/lib/theme";

import { SyncStateBadge } from "./SyncStateBadge";

type Props = { syncState: SyncState; syncError: SendErrorCode | null };

/**
 * Top of the detail of a refueling recorded offline (ADR 0023): its state and why editing,
 * deleting and the receipt are not there yet, or why sending failed.
 */
export function SyncStateNotice({ syncState, syncError }: Props) {
  const { t } = useTranslation();
  const reason =
    syncState === "failed" ? syncErrorText(syncError) : t("refuelings.sync.pendingReason");
  return (
    // Announced when it changes, e.g. from failed to waiting after "Erneut senden".
    <View style={styles.notice} accessibilityLiveRegion="polite">
      <SyncStateBadge syncState={syncState} />
      <Text variant="bodyMedium">{reason}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { gap: spacing("space-2") },
});
