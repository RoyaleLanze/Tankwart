import { StyleSheet } from "react-native";

import { SwitchRow, type SwitchRowProps } from "@/components/SwitchRow";
import { spacing } from "@/lib/theme";

/** On/off entry of a Menu: a SwitchRow with the padding of the other menu items. */
export function MenuSwitchRow(props: Pick<SwitchRowProps, "label" | "value" | "onChange">) {
  return <SwitchRow {...props} contentStyle={styles.content} />;
}

const styles = StyleSheet.create({
  content: {
    gap: spacing("space-3"),
    paddingVertical: spacing("space-2"),
    paddingHorizontal: spacing("space-4"),
  },
});
