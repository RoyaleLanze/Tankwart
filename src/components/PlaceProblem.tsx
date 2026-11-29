import { useTranslation } from "react-i18next";

import { MessageScreen } from "@/components/MessageScreen";
import { PlaceSearchField, type PlaceSearchProps } from "@/components/PlaceSearchField";
import type { PlaceProblem as PlaceProblemKind } from "@/features/stations/logic/searchOrigin";

type Props = {
  problem: PlaceProblemKind;
  onLocate: () => void;
  search: PlaceSearchProps;
};

/** Place not found or geocoder not reachable: the typed text stays, so a typo is fixed in place. */
export function PlaceProblem({ problem, onLocate, search }: Props) {
  const { t } = useTranslation();
  return (
    <MessageScreen
      icon="map-search-outline"
      message={t(`stations.place.${problem}`)}
      actionLabel={t("stations.place.search")}
      onAction={search.onSubmit}
      secondaryAction={{ label: t("stations.useLocation"), onPress: onLocate }}
    >
      <PlaceSearchField {...search} invalid={problem === "notFound"} />
    </MessageScreen>
  );
}
