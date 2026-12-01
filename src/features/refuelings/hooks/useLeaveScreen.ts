import { type Href, useNavigation, usePreventRemove, useRouter } from "expo-router";

/**
 * Returns `leave`, which closes the screen: back, or the home screen if there is no previous
 * one (deep link). With `target` it returns to that screen instead of one step back, for when
 * the previous screen no longer makes sense (the detail of a refueling that was just deleted).
 * Going back is blocked while `isBusy` (saving, deleting): the answer would otherwise arrive
 * at a closed screen.
 *
 * `leave(beforeLeaving)` calls `beforeLeaving` only if the screen really closes, and just before
 * it does, so something posted there is waiting when the screen below gets the focus.
 */
export function useLeaveScreen(isBusy: boolean, target?: Href) {
  const navigation = useNavigation();
  const router = useRouter();
  const allowLeaving = usePreventRemove(isBusy);

  return function leave(beforeLeaving?: () => void) {
    // Not focused anymore, e.g. after a sign-out meanwhile: nothing to close.
    if (!navigation.isFocused()) return;
    allowLeaving();
    beforeLeaving?.();
    if (target) router.dismissTo(target);
    else if (navigation.canGoBack()) navigation.goBack();
    else router.replace("/");
  };
}
