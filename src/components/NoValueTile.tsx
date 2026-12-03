import type { StyleProp, ViewStyle } from "react-native";

import { NO_VALUE } from "@/lib/format";

import { KpiTile } from "./KpiTile";

type Props = {
  label: string;
  /** Spoken instead of the label where it is read badly (e.g. the "Ø" sign); default: the label. */
  spokenLabel?: string;
  /** The short reason there is no value; shown below the dash and spoken. */
  hint: string;
  style?: StyleProp<ViewStyle>;
};

/** A key figure tile without a value: the dash, and in the unit line why there is none. */
export function NoValueTile({ label, spokenLabel, hint, style }: Props) {
  return (
    <KpiTile
      style={style}
      label={label}
      spokenLabel={spokenLabel}
      value={NO_VALUE}
      unit={hint}
      spokenValue={hint}
    />
  );
}
