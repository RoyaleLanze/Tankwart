// Which way out the error state of the station list offers per code. Pure.
import type { StationsErrorCode } from "./pricesErrors";

/** `retry` asks again; the others replace it where asking again changes nothing. */
export type StationsErrorAction = "retry" | "focusPlace" | "signOut";

/** Retrying cannot help: the search was outside Germany, or the session is gone (#148). */
export function stationsErrorAction(code: StationsErrorCode): StationsErrorAction {
  switch (code) {
    case "outsideGermany":
      return "focusPlace";
    case "unauthorized":
      return "signOut";
    default:
      return "retry";
  }
}
