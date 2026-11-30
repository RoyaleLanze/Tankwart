import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { readLocationAccess } from "../api/location";

/**
 * The location permission as the system has it, read without asking. Read again whenever the
 * app returns to the foreground, so a change made in the system settings shows up at once.
 * Reading needs no internet, so the query runs offline, too.
 */
export function useLocationAccess() {
  const { data, isPending, isFetching, isError, refetch } = useQuery({
    queryKey: ["locationAccess"],
    queryFn: readLocationAccess,
    networkMode: "always",
    staleTime: 0,
  });

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refetch();
    });
    return () => subscription.remove();
  }, [refetch]);

  return { access: data, isLoading: isPending, isFetching, isError, retry: () => void refetch() };
}
