import { useTranslation } from "react-i18next";
import { Divider } from "react-native-paper";

import { FilterMenuChip } from "@/components/FilterMenuChip";
import { MenuSwitchRow } from "@/components/MenuSwitchRow";
import { TANK_SHARE_OPTIONS_PERCENT } from "@/features/stations/logic/cheapestStation";
import type { SavingsSettings } from "@/features/stations/logic/savingsSettings";

type Props = {
  settings: SavingsSettings;
  onChange: (changes: Partial<SavingsSettings>) => void;
};

/**
 * "Tankmenge 80 %": the share of the tank the savings are calculated for (25/50/80/100 %) and,
 * below the amounts, the switch "Umweg einrechnen" (ADR 0022). Both only change the calculation
 * of the list, so there is no new search.
 */
export function TankShareChip({ settings, onChange }: Props) {
  const { t } = useTranslation();
  const { tankSharePercent, detourSetting } = settings;
  const options = TANK_SHARE_OPTIONS_PERCENT.map((share) => ({
    value: share,
    label: t("stations.filters.tankShareOption", { share }),
  }));
  const detourState = t(
    detourSetting === "on" ? "stations.filters.detourOnSpoken" : "stations.filters.detourOffSpoken",
  );

  return (
    <FilterMenuChip
      groupLabel={t("stations.filters.tankShare")}
      options={options}
      value={tankSharePercent}
      onChange={(share) => onChange({ tankSharePercent: share })}
      chip={{
        text: t(
          detourSetting === "on"
            ? "stations.filters.tankShareChip"
            : "stations.filters.tankShareChipDetourOff",
          { share: tankSharePercent },
        ),
        spokenLabel: t("stations.filters.tankShareSpoken", {
          share: tankSharePercent,
          detour: detourState,
        }),
      }}
      footer={
        <>
          <Divider />
          <MenuSwitchRow
            title={t("stations.filters.detour")}
            value={detourSetting === "on"}
            onValueChange={(on) => onChange({ detourSetting: on ? "on" : "off" })}
          />
        </>
      }
    />
  );
}
