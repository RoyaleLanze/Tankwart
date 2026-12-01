import type { ComponentProps } from "react";
import { StyleSheet } from "react-native";
import { List } from "react-native-paper";

import { useIsLargeFont } from "@/lib/fontScale";

type Props = ComponentProps<typeof List.Icon>;

/**
 * Icon for the `left` and `right` slot of a List.Item. Paper puts it at the top of the row, so
 * at a large system font, where rows get tall, it no longer sits next to the text (issue #55).
 * The icon is centered only then, so rows at normal size stay as they were.
 */
export function RowIcon({ style, ...props }: Props) {
  const isLargeFont = useIsLargeFont();
  return <List.Icon {...props} style={[isLargeFont && styles.center, style]} />;
}

const styles = StyleSheet.create({
  // The slot around the icon stretches to the row height; equal auto margins center the icon in it.
  center: { marginVertical: "auto" },
});
