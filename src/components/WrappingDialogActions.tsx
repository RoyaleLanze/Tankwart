import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { Dialog } from "react-native-paper";

import { spacing } from "@/lib/theme";

type Props = {
  /** Cancel first, confirm last (the order in a row). */
  children: ReactNode;
};

/**
 * Dialog actions that stack instead of overflowing, e.g. with a large font size. Paper's
 * `Dialog.Actions` never wraps, so the cancel label was squeezed out of the dialog.
 * `wrap-reverse` puts the confirm action on top when they stack (Material 3).
 */
export function WrappingDialogActions({ children }: Props) {
  return <Dialog.Actions style={styles.actions}>{children}</Dialog.Actions>;
}

const styles = StyleSheet.create({
  actions: {
    flexWrap: "wrap-reverse",
    rowGap: spacing("space-2"),
  },
});
