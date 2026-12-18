import { useTranslation } from "react-i18next";
import { Text } from "react-native-paper";

import { DetailRow } from "@/components/DetailRow";
import { DetailSection } from "@/components/DetailSection";
import {
  formatOpeningRange,
  prepareOpeningHours,
  translateDays,
} from "@/features/stations/logic/openingHours";
import type { StationDetail } from "@/features/stations/types";

type Props = Pick<StationDetail, "openingTimes" | "wholeDay">;

/** Opening times by days; around the clock and missing times are said in words (M11). */
export function StationOpeningHours({ openingTimes, wholeDay }: Props) {
  const { t } = useTranslation();
  const hours = prepareOpeningHours(openingTimes, wholeDay);
  const dayNames = {
    Mo: t("stationDetail.days.mo"),
    Di: t("stationDetail.days.di"),
    Mi: t("stationDetail.days.mi"),
    Do: t("stationDetail.days.do"),
    Fr: t("stationDetail.days.fr"),
    Sa: t("stationDetail.days.sa"),
    So: t("stationDetail.days.so"),
  };

  return (
    <DetailSection title={t("stationDetail.openingHours")}>
      {hours.kind === "rows" ? (
        hours.rows.map(({ days, ranges }) => (
          <DetailRow
            key={days}
            label={translateDays(days, dayNames)}
            value={t("stationDetail.timeRange", {
              times: ranges.map(formatOpeningRange).join(", "),
            })}
            // "06:00–22:00" would be read as a dash between numbers.
            valueLabel={t("stationDetail.timeRange", {
              times: ranges
                .map((range) => t("stationDetail.spokenRange", range))
                .join(t("stationDetail.spokenRangeJoin")),
            })}
          />
        ))
      ) : (
        <Text variant="bodyLarge">
          {hours.kind === "wholeDay" ? t("stationDetail.wholeDay") : t("stationDetail.noHours")}
        </Text>
      )}
    </DetailSection>
  );
}
