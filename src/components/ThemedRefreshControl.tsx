import { RefreshControl, type RefreshControlProps } from "react-native";

import { useAppTheme } from "@/lib/theme";

/** Pull-to-refresh with the colors of the theme instead of Android's defaults. */
export function ThemedRefreshControl(props: RefreshControlProps) {
  const { colors } = useAppTheme();
  return (
    <RefreshControl colors={[colors.primary]} progressBackgroundColor={colors.surface} {...props} />
  );
}
