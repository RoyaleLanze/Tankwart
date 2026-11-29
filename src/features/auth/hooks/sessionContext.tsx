import { createContext, useContext, type ReactNode } from "react";

const UserIdContext = createContext<string | null>(null);

/** Provides the id of the signed-in user (null when signed out) to the screens below it (ADR 0008). */
export function UserIdProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  return <UserIdContext.Provider value={userId}>{children}</UserIdContext.Provider>;
}

/** The id of the signed-in user. Only valid below UserIdProvider, i.e. in protected screens. */
export function useUserId(): string {
  const userId = useContext(UserIdContext);
  if (userId === null) throw new Error("useUserId must be used inside UserIdProvider");
  return userId;
}
