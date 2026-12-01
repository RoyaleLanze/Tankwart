import { StyleSheet } from "react-native";
import { Portal, Snackbar } from "react-native-paper";

import { LIST_BOTTOM_PADDING, sizes } from "@/lib/theme";

type Props = {
  /** The text to show; without it the snackbar is hidden. */
  message?: string;
  onDismiss: () => void;
  /** "aboveFab" on the tabs: clears the navigation bar and the FAB. "bottom" has neither. */
  placement: "aboveFab" | "bottom";
};

/**
 * Confirms a finished action (refueling saved or deleted) on the screen the user lands on.
 * Without an action: nothing to undo. Paper announces it to TalkBack as a polite live region.
 */
export function RefuelingNoticeSnackbar({ message, onDismiss, placement }: Props) {
  return (
    <Portal>
      <Snackbar
        visible={message !== undefined}
        onDismiss={onDismiss}
        wrapperStyle={placement === "aboveFab" ? styles.aboveFab : undefined}
      >
        {message ?? ""}
      </Snackbar>
    </Portal>
  );
}

const styles = StyleSheet.create({
  // Paper adds the bottom safe area itself. The FAB zone (FAB plus margins) is 88 dp high.
  aboveFab: { bottom: sizes("navigation-bar") + LIST_BOTTOM_PADDING },
});
