import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { todayIsoDate } from "./today";

/**
 * Today's date (see `todayIsoDate`), read again whenever the app returns to the foreground.
 * Without that, a screen that stays mounted over a day change keeps showing the old day.
 * The state only changes when the date does, so there is no extra render on other days.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => todayIsoDate());

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setToday(todayIsoDate());
    });
    return () => subscription.remove();
  }, []);

  return today;
}
