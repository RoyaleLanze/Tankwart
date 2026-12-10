import { useVehicleFigures } from "./useVehicleFigures";
import { useVehicles } from "./useVehicles";

/**
 * Everything the vehicle list screen needs: the vehicles, the card figures and whether a reload
 * failed while old data is shown (M15). `retry` reloads whatever failed, the list and/or the
 * figures. Only data that is still shown counts: without a list, the root screen shows the error.
 */
export function useVehicleList() {
  const { data: vehicles, isError, refetch } = useVehicles();
  const { figuresOf, refreshFailed, retryFailed } = useVehicleFigures(vehicles ?? []);
  const listReloadFailed = isError && vehicles !== undefined;
  return {
    vehicles,
    figuresOf,
    refreshFailed: listReloadFailed || refreshFailed,
    retry: () => Promise.all([listReloadFailed && refetch(), retryFailed()]),
  };
}
