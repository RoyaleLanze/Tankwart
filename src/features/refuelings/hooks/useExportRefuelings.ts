import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { Vehicle } from "@/features/vehicles/types";
import { FALLBACK_LANGUAGE, isSupportedLanguage } from "@/lib/language";
import { todayIsoDate } from "@/lib/today";

import { SharingUnavailableError, shareCsvFile } from "../api/csvShare";
import { buildRefuelingsCsv, CSV_FORMATS, csvFileName, type CsvTexts } from "../logic/csv";
import { useRefuelings } from "./useRefuelings";

/**
 * CSV export of all stored refuelings of the vehicle (ADR 0024), from the cached list the
 * screens already show. `onExport` is undefined while there is nothing to export; a failed
 * export sets `errorMessage` and shows it until `dismissError`. The text stays after dismissing,
 * so the snackbar does not fade out as an empty bar.
 */
export function useExportRefuelings(vehicle: Vehicle) {
  const { t, i18n } = useTranslation();
  const refuelings = useRefuelings(vehicle.id).data;
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isErrorVisible, setIsErrorVisible] = useState(false);

  const texts: CsvTexts = {
    headers: {
      date: t("export.columns.date"),
      odometer: t("export.columns.odometer"),
      liters: t("export.columns.liters"),
      pricePerLiter: t("export.columns.pricePerLiter"),
      total: t("export.columns.total"),
      fullTank: t("export.columns.fullTank"),
      station: t("export.columns.station"),
      address: t("export.columns.address"),
    },
    yes: t("export.yes"),
    no: t("export.no"),
  };

  async function exportCsv() {
    if (!refuelings) return;
    const language = isSupportedLanguage(i18n.language) ? i18n.language : FALLBACK_LANGUAGE;
    setIsExporting(true);
    try {
      const csv = buildRefuelingsCsv(refuelings, CSV_FORMATS[language], texts);
      await shareCsvFile(csvFileName(vehicle.name, todayIsoDate()), csv, t("export.dialogTitle"));
    } catch (error) {
      console.warn("CSV export failed", error);
      setErrorMessage(
        error instanceof SharingUnavailableError ? t("export.unavailable") : t("export.failed"),
      );
      setIsErrorVisible(true);
    } finally {
      setIsExporting(false);
    }
  }

  return {
    onExport: refuelings?.some((entry) => !entry.syncState) ? exportCsv : undefined,
    isExporting,
    errorMessage,
    isErrorVisible,
    dismissError: () => setIsErrorVisible(false),
  };
}
