import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button, HelperText, Icon, List, Text } from "react-native-paper";

import { ConfirmSignOutDialog } from "@/components/ConfirmSignOutDialog";
import { ICON_SIZE, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** Null or undefined while loading or unknown; the row is then left out. */
  email: string | null | undefined;
  onSignOut: () => void;
  isSigningOut: boolean;
  error: string | null;
};

/** "Konto" section of the settings (mockup 7.9): who is signed in, and the sign-out button. */
export function AccountSection({ email, onSignOut, isSigningOut, error }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const [isConfirming, setIsConfirming] = useState(false);
  return (
    <List.Section>
      {/* Paper's section title is no heading for TalkBack, so it is set here. */}
      <List.Subheader accessibilityRole="header">{t("settings.account")}</List.Subheader>
      {email ? (
        // Small label above the address, which wraps instead of being cut off (mockup 7.9).
        <View style={styles.account} accessible>
          <Icon source="account-circle-outline" size={ICON_SIZE} color={colors.onSurfaceVariant} />
          <View style={styles.accountText}>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {t("auth.signedInAs")}
            </Text>
            <Text variant="bodyLarge">{email}</Text>
          </View>
        </View>
      ) : null}
      <View style={styles.actions}>
        {error && (
          <HelperText type="error" accessibilityLiveRegion="assertive">
            {error}
          </HelperText>
        )}
        <Button
          mode="outlined"
          icon="logout"
          onPress={() => setIsConfirming(true)}
          loading={isSigningOut}
          disabled={isSigningOut}
          contentStyle={styles.buttonContent}
        >
          {t("auth.signOut")}
        </Button>
      </View>
      <ConfirmSignOutDialog
        visible={isConfirming}
        onConfirm={() => {
          setIsConfirming(false);
          onSignOut();
        }}
        onDismiss={() => setIsConfirming(false)}
      />
    </List.Section>
  );
}

const styles = StyleSheet.create({
  account: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-4"),
    paddingHorizontal: spacing("space-4"),
    paddingVertical: spacing("space-2"),
  },
  accountText: {
    flex: 1,
  },
  actions: {
    paddingHorizontal: spacing("space-4"),
    paddingTop: spacing("space-2"),
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
