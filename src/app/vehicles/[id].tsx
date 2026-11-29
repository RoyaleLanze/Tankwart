import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { VehicleForm } from "@/components/VehicleForm";
import type { OdometerText } from "@/components/VehicleRequiredFields";
import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import type { Refueling } from "@/features/refuelings/types";
import { vehicleEditErrors } from "@/features/vehicles/logic/vehicleEditRules";
import { useVehicleForm } from "@/features/vehicles/hooks/useVehicleForm";
import { useUpdateVehicle, useVehicles } from "@/features/vehicles/hooks/useVehicles";
import { NOT_FOUND_TEXT } from "@/features/vehicles/messages";
import type { Vehicle } from "@/features/vehicles/types";
import { sizes, spacing } from "@/lib/theme";

/** Editing a vehicle (M1). The vehicle comes from the cached list, not a request of its own. */
export default function EditVehicleScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: vehicles } = useVehicles();
  const vehicle = vehicles?.find((candidate) => candidate.id === id);

  if (!vehicle) {
    // Deleted on another device, or an old link. The list is the way back, also from a deep
    // link where there is no previous screen.
    return (
      <View style={styles.notFound}>
        <Text variant="bodyLarge" accessibilityLiveRegion="polite">
          {NOT_FOUND_TEXT}
        </Text>
        <Button
          mode="contained"
          onPress={() => router.replace("/vehicles")}
          contentStyle={styles.buttonContent}
        >
          {t("vehicles.toList")}
        </Button>
      </View>
    );
  }
  return <EditVehicle vehicle={vehicle} />;
}

/** The odometer and tank checks need the refuelings, so the form waits for them (M4, M15). */
function EditVehicle({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const refuelings = useRefuelings(vehicle.id);

  // Not isPending: with a vehicle the query runs, so no data and no error means loading.
  if (refuelings.data === undefined) {
    return refuelings.isError ? (
      <ErrorScreen
        message={t("vehicleForm.refuelingsLoadFailed")}
        onRetry={() => refuelings.refetch()}
      />
    ) : (
      <LoadingScreen label={t("vehicleForm.loading")} />
    );
  }
  return <EditVehicleForm vehicle={vehicle} refuelings={refuelings.data} />;
}

/** The form reads its start values once, so it is only shown once the vehicle is known. */
function EditVehicleForm({
  vehicle,
  refuelings,
}: {
  vehicle: Vehicle;
  refuelings: readonly Refueling[];
}) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  // The field holds the odometer from adding the vehicle, not today's. Changing it can make
  // existing refuelings invalid (ADR 0012, addendum 25.11.), so the hint says when to change it.
  const initialOdometer: OdometerText = {
    label: t("vehicleForm.initialOdometer"),
    helperText: t("vehicleForm.initialOdometerHint"),
  };
  const { mutateAsync: updateVehicle } = useUpdateVehicle(vehicle.id);
  const form = useVehicleForm(
    async (input) => {
      await updateVehicle(input);
      // The user may have gone back while saving; then this screen is closed already.
      if (navigation.isFocused()) navigation.goBack();
    },
    vehicle,
    (input) => vehicleEditErrors(input, refuelings),
  );

  return <VehicleForm form={form} submitLabel={t("common.save")} odometerText={initialOdometer} />;
}

const styles = StyleSheet.create({
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing("space-4"),
    padding: spacing("space-4"),
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
