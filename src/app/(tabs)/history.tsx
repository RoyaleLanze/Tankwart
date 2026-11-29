import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { SectionList, StyleSheet, View } from "react-native";

import { ErrorScreen } from "@/components/ErrorScreen";
import { HistoryMonthHeader } from "@/components/HistoryMonthHeader";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { RefuelingFab } from "@/components/RefuelingFab";
import { RefuelingListItem } from "@/components/RefuelingListItem";
import { useHistory } from "@/features/refuelings/hooks/useHistory";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

/** design-system.md: lists keep 88 dp free at the bottom, so the FAB hides no entry. */
const LIST_BOTTOM_PADDING = 88;

/** History of the active vehicle, grouped by month (M6). */
export default function HistoryScreen() {
  const { t } = useTranslation();
  const vehicle = useActiveVehicle();

  return (
    <View style={styles.screen}>
      {/* Only without a vehicle while signed out: the root layout shows the tabs only with one. */}
      {vehicle ? <History vehicle={vehicle} /> : <LoadingScreen label={t("history.loading")} />}
    </View>
  );
}

function History({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { sections, isError, refetch } = useHistory(vehicle);

  if (sections === undefined) {
    return (
      <>
        {isError ? (
          <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={() => refetch()} />
        ) : (
          <LoadingScreen label={t("history.loading")} />
        )}
        <RefuelingFab />
      </>
    );
  }
  // Reloading failed, but there is data to show: tell the user instead of hiding the failure.
  const banner = isError && <RefreshFailedBanner onRetry={() => refetch()} />;

  if (sections.length === 0) {
    // No FAB here: the button of the message is the one primary action.
    return (
      <>
        {banner}
        <MessageScreen
          icon="gas-station-outline"
          message={t("history.empty")}
          actionLabel={t("refuelingForm.fabLabel")}
          onAction={() => router.navigate("/refuelings/new")}
        />
      </>
    );
  }

  return (
    <>
      {banner}
      <SectionList
        sections={sections}
        keyExtractor={(entry) => entry.refueling.id}
        renderSectionHeader={({ section }) => (
          <HistoryMonthHeader
            month={section.month}
            refuelingCount={section.stats.refuelingCount}
            volumeMl={section.stats.volumeMl}
            totalCents={section.stats.totalCents}
          />
        )}
        renderItem={({ item }) => (
          <RefuelingListItem
            refueling={item.refueling}
            consumption={item.consumption}
            // The detail screen comes with #22b; until then a tap opens the edit form.
            onPress={() => router.navigate(`/refuelings/${item.refueling.id}/edit`)}
          />
        )}
        contentContainerStyle={styles.list}
      />
      <RefuelingFab />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingBottom: LIST_BOTTOM_PADDING },
});
