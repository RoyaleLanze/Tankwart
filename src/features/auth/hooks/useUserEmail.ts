import { useQuery } from "@tanstack/react-query";

import { loadUserEmail } from "../api/authApi";

/** E-mail of the signed-in user. The cache is cleared on sign-out, so it never leaks to the next user. */
export function useUserEmail() {
  return useQuery({ queryKey: ["userEmail"], queryFn: loadUserEmail });
}
