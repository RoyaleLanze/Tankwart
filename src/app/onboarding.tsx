import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { ConfirmSignOutDialog } from "@/components/ConfirmSignOutDialog";
import { HelperText } from "@/components/HelperText";
import { VehicleRequiredFields } from "@/components/VehicleRequiredFields";
import { useSignOut } from "@/features/auth/hooks/useSignOut";
import { useSignOutConfirmation } from "@/features/auth/hooks/useSignOutConfirmation";
import { useUnsentRefuelingCount } from "@/features/refuelings/hooks/queueRefuelingMutation";
import { useVehicleForm } from "@/features/vehicles/hooks/useVehicleForm";
import { useSaveFirstVehicle } from "@/features/vehicles/hooks/useSaveVehicle";
import { sizes, spacing, useAppTheme } from "@/lib/theme";

/**
 * First start without a vehicle (M1, mockup 7.2), one step only. The root layout shows this
 * screen as long as the user has no vehicle and leaves it as soon as one is saved.
 */
export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const saveVehicle = useSaveFirstVehicle();
  const { control, setFocus, submit, isSubmitting, submitError } = useVehicleForm(saveVehicle);
  const { signOut, isSigningOut, error: signOutError } = useSignOut();
  // The keyboard's action key still submits while the button is disabled.
  const submitUnlessSigningOut = () => {
    if (!isSigningOut) void submit();
  };
  const { requestSignOut, dialogProps } = useSignOutConfirmation(signOut);
  // A vehicle deleted on another device may leave refuelings in the queue.
  const unsentCount = useUnsentRefuelingCount();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.screen} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.intro}>
            <Text variant="headlineMedium" accessibilityRole="header">
              {t("onboarding.title")}
            </Text>
            <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
              {t("onboarding.subtitle")}
            </Text>
          </View>
          <VehicleRequiredFields
            control={control}
            setFocus={setFocus}
            onLastFieldSubmit={submitUnlessSigningOut}
          />
          {/* Pushes the button to the bottom of the screen when there is space left. */}
          <View style={styles.footer}>
            {submitError && (
              <HelperText type="error" accessibilityLiveRegion="assertive">
                {submitError}
              </HelperText>
            )}
            <Button
              mode="contained"
              onPress={submit}
              loading={isSubmitting}
              disabled={isSubmitting || isSigningOut}
              contentStyle={styles.buttonContent}
            >
              {t("vehicles.create")}
            </Button>
            {/* The settings with "Abmelden" need a vehicle, so the way out of a wrong
                account is here (M14). */}
            {signOutError && (
              <HelperText type="error" accessibilityLiveRegion="assertive">
                {signOutError}
              </HelperText>
            )}
            <Button
              mode="text"
              onPress={requestSignOut}
              loading={isSigningOut}
              disabled={isSigningOut || isSubmitting}
              contentStyle={styles.buttonContent}
            >
              {t("auth.signOut")}
            </Button>
          </View>
        </ScrollView>
        <ConfirmSignOutDialog {...dialogProps} unsentCount={unsentCount} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    gap: spacing("space-6"),
    padding: spacing("space-6"),
  },
  intro: {
    gap: spacing("space-2"),
  },
  footer: {
    marginTop: "auto",
    gap: spacing("space-2"),
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
