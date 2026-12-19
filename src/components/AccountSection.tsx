import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button, Icon, List, Text } from "react-native-paper";

import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { ConfirmSignOutDialog } from "@/components/ConfirmSignOutDialog";
import { HelperText } from "@/components/HelperText";
import { useSignOutConfirmation } from "@/features/auth/hooks/useSignOutConfirmation";
import { ICON_SIZE, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** Null or undefined while loading or unknown; the row is then left out. */
  email: string | null | undefined;
  onSignOut: () => void;
  isSigningOut: boolean;
  error: string | null;
  /** Refuelings not sent yet; the sign-out confirmation names them. */
  unsentCount: number;
  /** Opens the delete-account dialog (ADR 0025). */
  onDeleteAccount: () => void;
  deleteDialogProps: ComponentProps<typeof ConfirmDeleteDialog>;
};

/** "Konto" section of the settings (mockup 7.9): who is signed in, and the sign-out button. */
export function AccountSection({
  email,
  onSignOut,
  isSigningOut,
  error,
  unsentCount,
  onDeleteAccount,
  deleteDialogProps,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { requestSignOut, dialogProps } = useSignOutConfirmation(onSignOut);
  // Deleting the account also drops the queue, so the unsent refuelings come first.
  const deleteWarning =
    unsentCount > 0
      ? `${t("settings.deleteAccount.unsent", { count: unsentCount })} ${t("auth.signOutUnsentHint", { count: unsentCount })}`
      : undefined;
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
          onPress={requestSignOut}
          loading={isSigningOut}
          disabled={isSigningOut || deleteDialogProps.isDeleting}
          contentStyle={styles.buttonContent}
        >
          {t("auth.signOut")}
        </Button>
        {/* Text button in the error colour: destructive, but not the primary action here. */}
        <Button
          icon="account-remove-outline"
          textColor={colors.error}
          onPress={onDeleteAccount}
          disabled={isSigningOut || deleteDialogProps.isDeleting}
          contentStyle={styles.buttonContent}
        >
          {t("settings.deleteAccount.action")}
        </Button>
      </View>
      <ConfirmSignOutDialog {...dialogProps} unsentCount={unsentCount} />
      <ConfirmDeleteDialog {...deleteDialogProps} warning={deleteWarning} />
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
    // Wider than between other buttons: keeps a mis-tap on "Konto löschen" unlikely.
    gap: spacing("space-4"),
    paddingHorizontal: spacing("space-4"),
    paddingTop: spacing("space-2"),
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
