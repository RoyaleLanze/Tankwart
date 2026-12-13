import { StyleSheet } from "react-native";
import { Portal, Snackbar } from "react-native-paper";

import { LIST_BOTTOM_PADDING, sizes } from "@/lib/theme";

type Props = {
  /** The text. Keep it while hiding, so the snackbar does not fade out as an empty bar. */
  message: string;
  isVisible: boolean;
  dismiss: () => void;
  /**
   * Where the screen has something at the bottom: "aboveFab" a navigation bar and the FAB,
   * "aboveNavigationBar" only the bar, "bottom" neither.
   */
  placement: "aboveFab" | "aboveNavigationBar" | "bottom";
  /** A button in the snackbar, e.g. to try a failed export again. */
  action?: { label: string; onPress: () => void };
};

/**
 * Confirms a finished action (refueling saved or deleted) on the screen the user lands on.
 * Without an action: nothing to undo. Paper announces it to TalkBack as a polite live region.
 */
export function RefuelingNoticeSnackbar({ message, isVisible, dismiss, placement, action }: Props) {
  return (
    <Portal>
      <Snackbar
        visible={isVisible}
        onDismiss={dismiss}
        wrapperStyle={WRAPPER_STYLES[placement]}
        action={action}
      >
        {message}
      </Snackbar>
    </Portal>
  );
}

// Paper adds the bottom safe area itself. The FAB zone (FAB plus margins) is 88 dp high.
const WRAPPER_STYLES = StyleSheet.create({
  aboveFab: { bottom: sizes("navigation-bar") + LIST_BOTTOM_PADDING },
  aboveNavigationBar: { bottom: sizes("navigation-bar") },
  bottom: {},
});
