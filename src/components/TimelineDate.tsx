import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { ROW_VERTICAL_PADDING } from "@/components/TimelineRail";
import { formatDayShortParts } from "@/lib/format";
import { typeStyle, useAppTheme } from "@/lib/theme";

/** Fixed width of the date column, so all stations start at the same x. */
const DATE_COLUMN_WIDTH = 44;
/** Display font, bold like the mockup (the type tokens only define 600). */
const DAY_STYLE = { ...typeStyle("title-lg"), fontWeight: "700" } as const;

/** Date column of a history row: the day big, the month small below ("18" over "Nov."). */
export function TimelineDate({ isoDate }: { isoDate: string }) {
  const { colors } = useAppTheme();
  const { day, month } = formatDayShortParts(isoDate);

  return (
    <View style={styles.column}>
      <Text style={DAY_STYLE}>{day}</Text>
      <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
        {month}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { width: DATE_COLUMN_WIDTH, alignItems: "center", paddingTop: ROW_VERTICAL_PADDING },
});
