import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { spacing } from "@/lib/theme";

type Props = {
  title: string;
  children: ReactNode;
};

/** A titled block of a detail screen; new blocks (costs, navigation) are added as further sections. */
export function DetailSection({ title, children }: Props) {
  return (
    <View style={styles.section}>
      <Text variant="titleSmall" accessibilityRole="header">
        {title}
      </Text>
      <View>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing("space-1") },
});
