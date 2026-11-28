import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { deleteRefueling } from "../api/refuelingsApi";
import { deleteErrorKey } from "../logic/deleteError";
import { useInvalidateRefuelings } from "./useRefuelings";

/**
 * Deletes a refueling of the vehicle and loads the list again, so the list drops it. Deleting a
 * refueling that is already gone counts as deleted (deleteRefueling). `remove(id, { onSuccess })`
 * lets the screen leave once the list is fresh; `errorText` is null unless the last try failed,
 * and names the network only if the request did not get through (deleteErrorKind).
 */
export function useDeleteRefueling(vehicleId: string) {
  const { t } = useTranslation();
  const onSuccess = useInvalidateRefuelings(vehicleId);
  const mutation = useMutation({ mutationFn: deleteRefueling, onSuccess });

  return {
    remove: mutation.mutate,
    isDeleting: mutation.isPending,
    isDeleted: mutation.isSuccess,
    errorText: mutation.isError ? t(deleteErrorKey(mutation.error)) : null,
    reset: mutation.reset,
  };
}
