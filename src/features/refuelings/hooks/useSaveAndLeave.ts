import type { Href } from "expo-router";

import { useLeaveScreen } from "./useLeaveScreen";

/**
 * Saves with `submit` (see useRefuelingForm) and leaves the screen once it is saved: one step
 * back, or to `target` if given.
 */
export function useSaveAndLeave(
  submit: () => Promise<boolean>,
  isSubmitting: boolean,
  target?: Href,
) {
  const leave = useLeaveScreen(isSubmitting, target);

  return async function saveAndLeave() {
    if (await submit()) leave();
  };
}
