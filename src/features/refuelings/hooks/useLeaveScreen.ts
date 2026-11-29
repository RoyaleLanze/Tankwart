import { useNavigation, usePreventRemove, useRouter } from "expo-router";

/**
 * Returns `leave`, which closes the screen: back, or the home screen if there is no previous
 * one (deep link). Going back is blocked while `isBusy` (saving, deleting): the answer would
 * otherwise arrive at a closed screen.
 */
export function useLeaveScreen(isBusy: boolean) {
  const navigation = useNavigation();
  const router = useRouter();
  const allowLeaving = usePreventRemove(isBusy);

  return function leave() {
    // Not focused anymore, e.g. after a sign-out meanwhile: nothing to close.
    if (!navigation.isFocused()) return;
    allowLeaving();
    if (navigation.canGoBack()) navigation.goBack();
    else router.replace("/");
  };
}
