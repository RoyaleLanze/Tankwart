import { useState } from "react";

import { signOut } from "../api/authApi";
import { authErrorCode } from "../logic/authErrors";
import { authServerErrorText } from "../messages";

export function useSignOut() {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setIsSigningOut(true);
    setError(null);
    try {
      await signOut();
      // No navigation and no cleanup here: the root layout shows the login screen and deletes
      // the data stored on the device once the session is gone, however it ended.
    } catch (caught) {
      setError(authServerErrorText(authErrorCode(caught)));
    } finally {
      setIsSigningOut(false);
    }
  }

  return { signOut: handleSignOut, isSigningOut, error, clearError: () => setError(null) };
}
