import { NO_VALUE } from "@/lib/format";

import { KpiTile, type KpiTileProps } from "./KpiTile";

type Props = Omit<KpiTileProps, "value" | "unit" | "spokenValue"> & {
  /** The short reason there is no value; shown below the dash and spoken. */
  hint: string;
};

/** A key figure tile without a value: the dash, and in the unit line why there is none. */
export function NoValueTile({ hint, ...tile }: Props) {
  return <KpiTile {...tile} value={NO_VALUE} unit={hint} spokenValue={hint} />;
}
