import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Linking, ScrollView, StyleSheet } from "react-native";
import { List } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { AboutSection } from "@/components/AboutSection";
import { AccountSection } from "@/components/AccountSection";
import { LocationSection } from "@/components/LocationSection";
import { RowIcon } from "@/components/RowIcon";
import { useDeleteAccount } from "@/features/auth/hooks/useDeleteAccount";
import { useSignOut } from "@/features/auth/hooks/useSignOut";
import { useUserEmail } from "@/features/auth/hooks/useUserEmail";
import { useUnsentRefuelingCount } from "@/features/refuelings/hooks/queueRefuelingMutation";
import { useLocationAccess } from "@/features/stations/hooks/useLocationAccess";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import { useVehicles } from "@/features/vehicles/hooks/useVehicles";
import { vehicleCountText } from "@/features/vehicles/messages";

export default function SettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { signOut, isSigningOut, error } = useSignOut();
  const deletion = useDeleteAccount();
  const { data: email } = useUserEmail();
  const { data: vehicles = [] } = useVehicles();
  const activeVehicle = useActiveVehicle();
  const location = useLocationAccess();
  const unsentCount = useUnsentRefuelingCount();

  const vehicleText = activeVehicle
    ? t("settings.activeVehicle", { count: vehicles.length, name: activeVehicle.name })
    : vehicleCountText(vehicles.length);

  return (
    // The app is drawn edge to edge, so the content ends above the system navigation.
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <ScrollView>
        <AccountSection
          email={email}
          onSignOut={signOut}
          isSigningOut={isSigningOut}
          error={error}
          unsentCount={unsentCount}
          onDeleteAccount={deletion.open}
          deleteDialogProps={deletion.dialogProps}
        />
        <List.Section>
          <List.Subheader accessibilityRole="header">{t("vehicles.title")}</List.Subheader>
          <List.Item
            title={t("vehicles.manage")}
            description={vehicleText}
            left={(props) => <RowIcon {...props} icon="car-outline" />}
            right={(props) => <RowIcon {...props} icon="chevron-right" />}
            onPress={() => router.push("/vehicles")}
            accessibilityRole="button"
          />
        </List.Section>
        <LocationSection
          access={location.access}
          isLoading={location.isLoading}
          isFetching={location.isFetching}
          isError={location.isError}
          onRetry={location.retry}
          onOpenSettings={() => void Linking.openSettings()}
        />
        <AboutSection
          version={Constants.expoConfig?.version}
          onOpenPrivacy={() => router.push("/privacy")}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
