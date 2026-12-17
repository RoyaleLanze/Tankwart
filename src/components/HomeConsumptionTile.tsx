import { useTranslation } from "react-i18next";

import { formatConsumptionParts, formatConsumptionSpoken } from "@/lib/format";

import { KpiTile, type KpiTileProps } from "./KpiTile";
import { NoValueTile } from "./NoValueTile";

type Props = {
  /** 12-month average in ml per 100 km, or null with the reason in `noValueHint`. */
  consumption: number | null;
  noValueHint: string;
  /** Layout and placement shared with the other tiles of the row. */
  tileProps: Pick<KpiTileProps, "layout" | "style">;
};

/** The consumption tile of the home screen: the average, or why there is none. */
export function HomeConsumptionTile({ consumption, noValueHint, tileProps }: Props) {
  const { t } = useTranslation();
  const common = {
    ...tileProps,
    icon: "speedometer",
    label: t("home.consumption"),
    spokenLabel: t("home.consumptionSpokenLabel"),
  };

  if (consumption === null) return <NoValueTile {...common} hint={noValueHint} />;

  return (
    <KpiTile
      {...common}
      {...formatConsumptionParts(consumption)}
      spokenValue={formatConsumptionSpoken(consumption)}
    />
  );
}
