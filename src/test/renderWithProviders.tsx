// Renders a component the way the app does: with the Paper theme and the German texts.
import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { PaperProvider } from "react-native-paper";

import "@/lib/i18n"; // registers the translations globally, as the root layout does
import { lightTheme } from "@/lib/theme";

/** `render` is async since Testing Library 14, so tests `await` this. */
export function renderWithProviders(ui: ReactElement) {
  return render(<PaperProvider theme={lightTheme}>{ui}</PaperProvider>);
}
