import { useWindowDimensions, View } from "react-native";
import { Icon } from "react-native-paper";

import { ICON_SIZE_SMALL } from "@/lib/theme";

/** The icons follow the font size, but not beyond this, so a row stays calm at the largest font. */
const MAX_DETAIL_ICON_SIZE = 24;

type Props = { testID?: string; source: string; color: string };

/** Small decorative icon that grows with the system font size, up to a maximum (design-system.md). */
export function DetailIcon({ testID, source, color }: Props) {
  const { fontScale } = useWindowDimensions();
  const size = Math.min(ICON_SIZE_SMALL * fontScale, MAX_DETAIL_ICON_SIZE);
  return (
    <View testID={testID}>
      <Icon source={source} size={size} color={color} />
    </View>
  );
}
