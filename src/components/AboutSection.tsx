import { useTranslation } from "react-i18next";
import { List } from "react-native-paper";

type Props = {
  version: string;
  onOpenPrivacy: () => void;
};

/** "Über" section of the settings (mockup 7.9): version, price data source, privacy notice. */
export function AboutSection({ version, onOpenPrivacy }: Props) {
  const { t } = useTranslation();
  return (
    <List.Section>
      <List.Subheader accessibilityRole="header">{t("settings.about")}</List.Subheader>
      <List.Item title={t("settings.version", { version })} />
      <List.Item title={t("settings.priceSource")} titleNumberOfLines={2} />
      <List.Item
        title={t("auth.privacyLink")}
        right={(props) => <List.Icon {...props} icon="chevron-right" />}
        onPress={onOpenPrivacy}
        accessibilityRole="link"
      />
    </List.Section>
  );
}
