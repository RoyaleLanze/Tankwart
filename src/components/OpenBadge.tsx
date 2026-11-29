import { useTranslation } from "react-i18next";

import { StatusBadge } from "@/components/StatusBadge";

type Props = {
  isOpen: boolean;
};

/** "Geöffnet" / "Geschlossen". Closed is neutral in the design system, not a warning. */
export function OpenBadge({ isOpen }: Props) {
  const { t } = useTranslation();
  return (
    <StatusBadge
      icon={isOpen ? "check-circle-outline" : "close-circle-outline"}
      label={isOpen ? t("stationCard.open") : t("stationCard.closed")}
      tone={isOpen ? "success" : "neutral"}
    />
  );
}
