import type { TFunction } from "i18next";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { Vehicle } from "@/features/vehicles/types";
import { FALLBACK_LANGUAGE, isSupportedLanguage } from "@/lib/language";
import { todayIsoDate } from "@/lib/today";

import { SharingUnavailableError, shareCsvFile } from "../api/csvShare";
import { buildRefuelingsCsv, CSV_FORMATS, csvFileName, type CsvTexts } from "../logic/csv";
import { useRefuelings } from "./useRefuelings";

function csvTexts(t: TFunction): CsvTexts {
  return {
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
}

/**
 * CSV export of all stored refuelings of the vehicle (ADR 0024), from the cached list the
 * screens already show. `onExport` is undefined while there is nothing to export. A failed
 * export sets `errorMessage` and shows it until `dismissError`; `errorAction` retries it, but is
 * missing if a retry cannot help (no share dialog on the device). The text stays after
 * dismissing, so the snackbar does not fade out as an empty bar. Known limit: the list is capped
 * at 1000 refuelings by PostgREST (see listRefuelings), so an export holds at most the newest 1000.
 */
export function useExportRefuelings(vehicle: Vehicle) {
  const { t, i18n } = useTranslation();
  const refuelings = useRefuelings(vehicle.id).data;
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isErrorVisible, setIsErrorVisible] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  // State is only updated after a render, so a double tap could start two exports before the
  // disabled button shows; the ref blocks the second one at once.
  const isRunning = useRef(false);

  async function exportCsv() {
    if (!refuelings || isRunning.current) return;
    isRunning.current = true;
    setIsExporting(true);
    setIsErrorVisible(false);
    try {
      const language = isSupportedLanguage(i18n.language) ? i18n.language : FALLBACK_LANGUAGE;
      const csv = buildRefuelingsCsv(refuelings, CSV_FORMATS[language], csvTexts(t));
      await shareCsvFile(csvFileName(vehicle.name, todayIsoDate()), csv, t("export.dialogTitle"));
    } catch (error) {
      console.warn("CSV export failed", error);
      const isUnavailable = error instanceof SharingUnavailableError;
      setErrorMessage(isUnavailable ? t("export.unavailable") : t("export.failed"));
      setCanRetry(!isUnavailable);
      setIsErrorVisible(true);
    } finally {
      isRunning.current = false;
      setIsExporting(false);
    }
  }

  return {
    onExport: refuelings?.some((entry) => !entry.syncState) ? exportCsv : undefined,
    isExporting,
    errorMessage,
    isErrorVisible,
    errorAction: canRetry ? { label: t("common.retry"), onPress: exportCsv } : undefined,
    dismissError: () => setIsErrorVisible(false),
  };
}
