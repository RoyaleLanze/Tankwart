import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button, HelperText, List } from "react-native-paper";

import { sizes, spacing } from "@/lib/theme";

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
  return (
    <List.Section>
      {/* Paper's section title is no heading for TalkBack, so it is set here. */}
      <List.Subheader accessibilityRole="header">{t("settings.account")}</List.Subheader>
      {email ? (
        <List.Item
          title={t("auth.signedInAs", { email })}
          left={(props) => <List.Icon {...props} icon="account-circle-outline" />}
        />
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
          onPress={onSignOut}
          loading={isSigningOut}
          disabled={isSigningOut}
          contentStyle={styles.buttonContent}
        >
          {t("auth.signOut")}
        </Button>
      </View>
    </List.Section>
  );
}

const styles = StyleSheet.create({
  actions: {
    paddingHorizontal: spacing("space-4"),
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
