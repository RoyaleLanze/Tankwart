import { useNavigation, type NativeStackNavigationProp } from "expo-router";
import { useEffect, useState } from "react";

const INITIAL_KEY = 0;
const REMOUNTED_KEY = 1;

// Any route parameters; the hook only listens to events (ParamListBase of React Navigation).
type AnyParams = Record<string, object | undefined>;

/**
 * Key that changes once the screen's opening transition has ended. Giving it to a subtree
 * remounts its native views after the screen is attached to the window.
 *
 * Why: react-native-screens attaches a screen only after React Native has laid out its views,
 * and attaching clears Android's "laid out" flag. Android starts autofill (password managers)
 * only for a focused field that is laid out, so without a fresh layout no suggestion appears
 * (#365, react-native-screens#4612). Views mounted into the attached screen are laid out again.
 * Only the first opening transition remounts: returning to the screen (e.g. back from a pushed
 * screen) fires transitionEnd again, but the views are already laid out then.
 */
export function useRemountAfterTransition(): number {
  const navigation = useNavigation<NativeStackNavigationProp<AnyParams>>();
  const [key, setKey] = useState(INITIAL_KEY);

  useEffect(
    () =>
      navigation.addListener("transitionEnd", (event) => {
        // Setting the same value again is a no-op in React, so later transitions do not remount.
        if (!event.data.closing) setKey(REMOUNTED_KEY);
      }),
    [navigation],
  );

  return key;
}
