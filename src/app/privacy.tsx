import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { spacing, useAppTheme } from "@/lib/theme";

const SECTIONS = ["storage", "location", "refuelings"] as const;

/** Privacy notice: static text, reachable from the login and the settings. */
export default function PrivacyScreen() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  return (
    <ScrollView contentContainerStyle={styles.content}>
      {SECTIONS.map((section) => (
        <View key={section} style={styles.section}>
          <Text variant="titleMedium" accessibilityRole="header">
            {t(`privacy.${section}.title`)}
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {t(`privacy.${section}.body`)}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing("space-6"),
    padding: spacing("space-4"),
  },
  section: {
    gap: spacing("space-2"),
  },
});
