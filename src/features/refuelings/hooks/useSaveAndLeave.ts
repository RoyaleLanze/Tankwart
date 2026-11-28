import { useLeaveScreen } from "./useLeaveScreen";

/** Saves with `submit` (see useRefuelingForm) and leaves the screen once it is saved. */
export function useSaveAndLeave(submit: () => Promise<boolean>, isSubmitting: boolean) {
  const leave = useLeaveScreen(isSubmitting);

  return async function saveAndLeave() {
    if (await submit()) leave();
  };
}
