import { useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { Button, HelperText, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { ConfirmSignOutDialog } from "@/components/ConfirmSignOutDialog";
import { VehicleRequiredFields } from "@/components/VehicleRequiredFields";
import { useSignOut } from "@/features/auth/hooks/useSignOut";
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
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);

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
          <VehicleRequiredFields control={control} setFocus={setFocus} onLastFieldSubmit={submit} />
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
              disabled={isSubmitting}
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
              onPress={() => setIsConfirmingSignOut(true)}
              loading={isSigningOut}
              disabled={isSigningOut || isSubmitting}
              contentStyle={styles.buttonContent}
            >
              {t("auth.signOut")}
            </Button>
          </View>
        </ScrollView>
        <ConfirmSignOutDialog
          visible={isConfirmingSignOut}
          onConfirm={() => {
            setIsConfirmingSignOut(false);
            signOut();
          }}
          onDismiss={() => setIsConfirmingSignOut(false)}
        />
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
