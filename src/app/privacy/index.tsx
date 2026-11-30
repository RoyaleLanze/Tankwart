import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { spacing } from "@/lib/theme";

const SECTIONS = ["storage", "receipts", "location", "prices", "refuelings"] as const;

/** Privacy notice: static text, reachable from the login and the settings. */
export default function PrivacyScreen() {
  const { t } = useTranslation();
  return (
    // The app is drawn edge to edge, so the text ends above the system navigation.
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {SECTIONS.map((section) => (
          <View key={section} style={styles.section}>
            <Text variant="titleMedium" accessibilityRole="header">
              {t(`privacy.${section}.title`)}
            </Text>
            <Text variant="bodyMedium">{t(`privacy.${section}.body`)}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: spacing("space-6"),
    padding: spacing("space-4"),
  },
  section: {
    gap: spacing("space-2"),
  },
});
