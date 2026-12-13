import { useTranslation } from "react-i18next";

import { DetailRow } from "@/components/DetailRow";
import { DetailSection } from "@/components/DetailSection";
import {
  currentSpecialOpeningTimes,
  isClosedText,
} from "@/features/stations/logic/specialOpeningTimes";
import { formatDayAndTime } from "@/lib/format";

type Props = {
  /** The `overrides` of the station detail, as sent. */
  overrides: readonly string[];
  /** The moment "current" refers to; read once per render, no running clock. */
  now?: Date;
};

/** Holidays and closures that run now or come later; nothing is shown if there are none. */
export function StationSpecialHours({ overrides, now = new Date() }: Props) {
  const { t } = useTranslation();
  const entries = currentSpecialOpeningTimes(overrides, now);
  if (entries.length === 0) return null;

  return (
    <DetailSection title={t("stationDetail.specialHours")}>
      {entries.map(({ start, end, text, isActive }, index) => {
        const from = formatDayAndTime(start, now);
        const to = formatDayAndTime(end, now);
        return (
          <DetailRow
            key={`${index}-${start.getTime()}-${end.getTime()}`}
            label={t("stationDetail.specialRange", { start: from, end: to })}
            // Like the regular times: "von … bis … Uhr", not a dash between numbers.
            spokenLabel={t("stationDetail.timeRange", {
              times: t("stationDetail.spokenRange", { start: from, end: to }),
            })}
            mark={isActive ? t("stationDetail.specialNow") : undefined}
            // The text is German free text from the API; only the known "geschlossen" is translated.
            value={isClosedText(text) ? t("stationDetail.closed") : text}
          />
        );
      })}
    </DetailSection>
  );
}
