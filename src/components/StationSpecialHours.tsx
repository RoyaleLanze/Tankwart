import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { DetailRow } from "@/components/DetailRow";
import { DetailSection } from "@/components/DetailSection";
import {
  currentSpecialOpeningTimes,
  isClosedText,
  specialRangeKind,
} from "@/features/stations/logic/specialOpeningTimes";
import { formatDayAndTime, formatDayRelativeTo, formatTimeOfDay } from "@/lib/format";

type Props = {
  /** The `overrides` of the station detail, as sent. */
  overrides: readonly string[];
  /** The moment "current" refers to; read once per render, no running clock. */
  now?: Date;
};

type Labels = { label: string; spokenLabel: string };

/** Like the regular times: "von … bis … Uhr", not a dash between numbers. */
function spokenTimes(t: TFunction, start: string, end: string): string {
  return t("stationDetail.timeRange", { times: t("stationDetail.spokenRange", { start, end }) });
}

/** The shown and the spoken range, worded by specialRangeKind (date once, "all day", dates only). */
function rangeLabels(t: TFunction, start: Date, end: Date, now: Date): Labels {
  const startDay = formatDayRelativeTo(start, now);
  const endDay = formatDayRelativeTo(end, now);
  switch (specialRangeKind(start, end)) {
    case "allDay": {
      const label = t("stationDetail.specialAllDay", { date: startDay });
      return { label, spokenLabel: label };
    }
    case "allDays":
      return {
        label: t("stationDetail.specialRange", { start: startDay, end: endDay }),
        spokenLabel: t("stationDetail.specialAllDaysSpoken", { start: startDay, end: endDay }),
      };
    case "sameDay": {
      const times = { start: formatTimeOfDay(start), end: formatTimeOfDay(end) };
      return {
        label: t("stationDetail.specialSameDay", { date: startDay, ...times }),
        spokenLabel: t("stationDetail.specialSameDaySpoken", {
          date: startDay,
          times: spokenTimes(t, times.start, times.end),
        }),
      };
    }
    case "range": {
      const from = formatDayAndTime(start, now);
      const to = formatDayAndTime(end, now);
      return {
        label: t("stationDetail.specialRange", { start: from, end: to }),
        spokenLabel: spokenTimes(t, from, to),
      };
    }
  }
}

/** Holidays and closures that run now or come later; nothing is shown if there are none. */
export function StationSpecialHours({ overrides, now = new Date() }: Props) {
  const { t } = useTranslation();
  const entries = currentSpecialOpeningTimes(overrides, now);
  if (entries.length === 0) return null;

  return (
    <DetailSection title={t("stationDetail.specialHours")}>
      {entries.map(({ start, end, text, isActive }, index) => (
        <DetailRow
          key={`${index}-${start.getTime()}-${end.getTime()}`}
          {...rangeLabels(t, start, end, now)}
          mark={isActive ? t("stationDetail.specialNow") : undefined}
          // The text is German free text from the API; only the known "geschlossen" is translated.
          value={isClosedText(text) ? t("stationDetail.closed") : text}
        />
      ))}
    </DetailSection>
  );
}
