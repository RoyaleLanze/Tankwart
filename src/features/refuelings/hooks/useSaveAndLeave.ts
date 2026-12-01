import type { Href } from "expo-router";

import { usePostRefuelingNotice } from "./refuelingNotice";
import { useLeaveScreen } from "./useLeaveScreen";

/**
 * Saves with `submit` (see useRefuelingForm) and leaves the screen once it is saved: one step
 * back, or to `target` if given. The screen it lands on shows "saved". A save that leaves the
 * form open (e.g. the photo upload failed) posts nothing: the form says what went wrong.
 */
export function useSaveAndLeave(
  submit: () => Promise<boolean>,
  isSubmitting: boolean,
  target?: Href,
) {
  const leave = useLeaveScreen(isSubmitting, target);
  const postNotice = usePostRefuelingNotice();

  return async function saveAndLeave() {
    if (!(await submit())) return;
    postNotice("saved");
    leave();
  };
}
