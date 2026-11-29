/**
 * Lets only one locate run at a time. A ref in the hook holds it, not `isPending`: that state only
 * updates on the next render, so a fast double tap would still start two requests (and two
 * permission dialogs).
 */
export function createLocateGuard() {
  let running = false;
  return {
    /** True if the caller may start now; false while another locate is running. */
    tryStart(): boolean {
      if (running) return false;
      running = true;
      return true;
    },
    finish(): void {
      running = false;
    },
  };
}
