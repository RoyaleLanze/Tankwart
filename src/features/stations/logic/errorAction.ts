// Which way out the error state of the station list offers per code. Pure.
import type { StationsErrorCode } from "./pricesErrors";

/**
 * `retry` asks again. `focusPlace` replaces it where asking again changes nothing.
 * `retryWithSignOut` keeps retry as the main button and adds signing out below it.
 */
export type StationsErrorAction = "retry" | "focusPlace" | "retryWithSignOut";

/**
 * Outside Germany only another place helps (#148). Unauthorized may be a short auth outage, so
 * retry stays the main button: signing out would delete drafts and stored prices needlessly.
 */
export function stationsErrorAction(code: StationsErrorCode): StationsErrorAction {
  switch (code) {
    case "outsideGermany":
      return "focusPlace";
    case "unauthorized":
      return "retryWithSignOut";
    default:
      return "retry";
  }
}

/** Icon of an error that is about the account, not the network: "offline" would mislead. */
export const SIGN_OUT_ERROR_ICON = "account-alert-outline";
