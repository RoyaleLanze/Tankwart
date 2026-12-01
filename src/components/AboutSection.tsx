import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { List, Text } from "react-native-paper";

import { RowIcon } from "@/components/RowIcon";
import { spacing } from "@/lib/theme";

type Props = {
  /** Left out of the list when the app config has none. */
  version: string | undefined;
  onOpenPrivacy: () => void;
};

/** "Über" section of the settings (mockup 7.9): version, price data source, privacy notice. */
export function AboutSection({ version, onOpenPrivacy }: Props) {
  const { t } = useTranslation();
  return (
    <List.Section>
      <List.Subheader accessibilityRole="header">{t("settings.about")}</List.Subheader>
      {/* Plain text rows: List.Item is always pressable, so TalkBack would announce it as a button. */}
      <View style={styles.info}>
        {version ? <Text variant="bodyLarge">{t("settings.version", { version })}</Text> : null}
        <Text variant="bodyLarge">{t("settings.priceSource")}</Text>
      </View>
      <List.Item
        title={t("auth.privacyLink")}
        right={(props) => <RowIcon {...props} icon="chevron-right" />}
        onPress={onOpenPrivacy}
        accessibilityRole="button"
      />
    </List.Section>
  );
}

const styles = StyleSheet.create({
  info: {
    gap: spacing("space-3"),
    paddingHorizontal: spacing("space-4"),
    paddingVertical: spacing("space-2"),
  },
});
