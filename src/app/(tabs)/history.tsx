import { useRouter } from "expo-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SectionList, StyleSheet, View } from "react-native";

import { ErrorScreen } from "@/components/ErrorScreen";
import { HistoryMonthHeader } from "@/components/HistoryMonthHeader";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { RefuelingFab } from "@/components/RefuelingFab";
import { RefuelingNoticeSnackbar } from "@/components/RefuelingNoticeSnackbar";
import { RefuelingListItem } from "@/components/RefuelingListItem";
import { useHistory } from "@/features/refuelings/hooks/useHistory";
import { useRefuelingNotice } from "@/features/refuelings/hooks/useRefuelingNotice";
import { isLastEntry } from "@/features/refuelings/logic/history";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";
import { LIST_BOTTOM_PADDING, useAppTheme } from "@/lib/theme";
import { useUserRetry } from "@/lib/useUserRetry";

/** History of the active vehicle, grouped by month (M6). */
export default function HistoryScreen() {
  const { t } = useTranslation();
  const vehicle = useActiveVehicle();
  const notice = useRefuelingNotice();

  return (
    <View style={styles.screen}>
      {/* Only without a vehicle while signed out: the root layout shows the tabs only with one. */}
      {vehicle ? <History vehicle={vehicle} /> : <LoadingScreen label={t("history.loading")} />}
      <RefuelingNoticeSnackbar {...notice} placement="aboveFab" />
    </View>
  );
}

function History({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { sections, bargains, insights, isError, refetch } = useHistory(vehicle);
  const { retry, retrying } = useUserRetry(refetch);
  const { colors } = useAppTheme();
  const listStyle = useMemo(() => ({ backgroundColor: colors.surface }), [colors.surface]);

  if (sections === undefined) {
    return (
      <>
        {isError ? (
          <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={retry} />
        ) : (
          <LoadingScreen label={t("history.loading")} />
        )}
        <RefuelingFab />
      </>
    );
  }
  // Reloading failed, but there is data to show: tell the user instead of hiding the failure.
  const banner = isError && (
    <RefreshFailedBanner message={t("common.refreshFailed")} onRetry={retry} retrying={retrying} />
  );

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
            isFirst={section === sections[0]}
          />
        )}
        renderItem={({ item, index, section }) => (
          <RefuelingListItem
            refueling={item.refueling}
            consumption={item.consumption}
            insight={insights?.get(item.refueling.id)}
            isBargain={bargains?.has(item.refueling.id) ?? false}
            isFirst={false}
            isLast={isLastEntry(sections, section, index)}
            onPress={() => router.navigate(`/refuelings/${item.refueling.id}`)}
          />
        )}
        // The month chips scroll with the rows: the rail runs through them.
        stickySectionHeadersEnabled={false}
        // Timeline sits on surface like the month headers, as in the mockup.
        style={listStyle}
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
