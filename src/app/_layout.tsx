import { useIsRestoring, useQueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { useTranslation } from "react-i18next";
import { PaperProvider } from "react-native-paper";

import { AppBar } from "@/components/AppBar";
import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { UserIdProvider } from "@/features/auth/hooks/sessionContext";
import { useSession, type SessionState } from "@/features/auth/hooks/useSession";
import { useSignOut } from "@/features/auth/hooks/useSignOut";
import { registerCreateRefuelingDefaults } from "@/features/refuelings/hooks/createRefuelingMutation";
import {
  registerQueueRefuelingDefaults,
  resumeQueuedRefuelings,
  shouldPersistMutation,
} from "@/features/refuelings/hooks/queueRefuelingMutation";
import { refuelingsKey } from "@/features/refuelings/hooks/refuelingsKey";
import { clearAllRefuelingDrafts } from "@/features/refuelings/hooks/useClearDraft";
import {
  clearAllLocalPhotos,
  clearUnsentLocalPhotos,
} from "@/features/refuelings/hooks/useClearLocalPhotos";
import { clearAllStoredPrices } from "@/features/stations/hooks/useClearPriceCache";
import {
  ACTIVE_VEHICLE_ID_KEY,
  useActiveVehicleId,
} from "@/features/vehicles/hooks/useActiveVehicle";
import { useVehicles, VEHICLES_KEY } from "@/features/vehicles/hooks/useVehicles";
import { LOAD_ERROR_TEXT } from "@/features/vehicles/messages";
import "@/lib/i18n";
import { connectOnlineManager } from "@/lib/onlineManager";
import { createQueryClient } from "@/lib/queryClient";
import { clearPersistedCache, persistQueries } from "@/lib/queryPersister";
import { darkTheme, lightTheme, type AppTheme } from "@/lib/theme";

// Gives the navigation containers (screen backgrounds, headers) the same colors as Paper.
function navigationTheme(theme: AppTheme, base: typeof DefaultTheme): typeof DefaultTheme {
  const { colors } = theme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.onSurface,
      border: colors.outlineVariant,
      notification: colors.error,
    },
  };
}

const navigationThemes = {
  light: navigationTheme(lightTheme, DefaultTheme),
  dark: navigationTheme(darkTheme, DarkTheme),
};

// Anchor route: a deep link to a deeper screen (tankwart://refuelings/<id>/edit) starts with the
// tabs below it, so back leads there instead of leaving the app. Signed out or without a vehicle
// the tabs are guarded, so the link still ends on login or onboarding (M14).
export const unstable_settings = { anchor: "(tabs)" };

connectOnlineManager();
const queryClient = createQueryClient();
registerCreateRefuelingDefaults(queryClient);
registerQueueRefuelingDefaults(queryClient);

// What a restart without network needs (ADR 0023): the vehicles and the active one decide which
// screens are reachable, the refuelings fill home, history and statistics. Refuelings recorded
// offline are stored too, and continue once restored.
const persistOptions = persistQueries(
  queryClient,
  [VEHICLES_KEY[0], ACTIVE_VEHICLE_ID_KEY[0], refuelingsKey(undefined)[0]],
  shouldPersistMutation,
);
const resumeAfterRestore = () => resumeQueuedRefuelings(queryClient);

// Keeps the splash screen visible until the stored session has been read.
SplashScreen.preventAutoHideAsync();

// Longest time the splash may cover the start. Restoring an expired session offline takes about
// 25 s of retries in supabase-js; after this time the user sees a loading message instead.
const MAX_SPLASH_MS = 2000;

export default function RootLayout() {
  const isDark = useColorScheme() === "dark";
  const session = useSession();
  const isLoading = session.status === "loading";

  // A photo of a killed app (camera open, app removed) must not stay in the cache.
  useEffect(() => {
    clearUnsentLocalPhotos();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hide();
      return;
    }
    const timer = setTimeout(SplashScreen.hide, MAX_SPLASH_MS);
    return () => clearTimeout(timer);
  }, [isLoading]);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
      onSuccess={resumeAfterRestore}
    >
      <PaperProvider theme={isDark ? darkTheme : lightTheme}>
        <ThemeProvider value={isDark ? navigationThemes.dark : navigationThemes.light}>
          <StatusBar style="auto" />
          <SessionGate {...session} />
        </ThemeProvider>
      </PaperProvider>
    </PersistQueryClientProvider>
  );
}

// The navigator waits for the session. Otherwise the guard would show the login screen on every
// cold start and switch to the tabs while they are still mounting. If an expired session could
// not be renewed offline, the user is still signed in and gets an error instead (M15, #111).
function SessionGate({ status, userId, retry }: SessionState) {
  const { t } = useTranslation();
  const { signOut, error: signOutError } = useSignOut();

  if (status === "loading") return <LoadingScreen label={t("auth.checking")} />;
  if (status === "unreachable") {
    // Signing out works offline: the local session is deleted, then the guard shows the login.
    return (
      <ErrorScreen
        message={signOutError ?? t("auth.sessionUnreachable")}
        onRetry={retry}
        secondaryAction={{ label: t("auth.signOut"), onPress: signOut }}
      />
    );
  }
  // Always mounted, so signing in or out does not rebuild the navigator. Protected screens only
  // render while signed in, which is when userId is set.
  return (
    <UserIdProvider userId={userId}>
      <RootNavigator isSignedIn={status === "signedIn"} />
    </UserIdProvider>
  );
}

function RootNavigator({ isSignedIn }: { isSignedIn: boolean }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isRestoring = useIsRestoring();
  const vehicles = useVehicles({ enabled: isSignedIn });
  const activeVehicleId = useActiveVehicleId({ enabled: isSignedIn });
  const { signOut, error: signOutError } = useSignOut();

  // The cache holds the data of the signed-in user. The next user must not see it. The same goes
  // for what is stored on the device (drafts, last prices, ADR 0010; the stored cache, ADR 0023).
  // Here and not in the sign-out action, so it also happens if the session ends otherwise (revoked
  // token, failed sign-out). The screens that close with the session may still flush a draft;
  // this runs after they unmounted. It waits until the stored cache is restored: restoring after
  // clearing would bring the previous user's data back.
  useEffect(() => {
    if (isSignedIn || isRestoring) return;
    queryClient.clear();
    clearPersistedCache();
    clearAllRefuelingDrafts();
    clearAllStoredPrices();
    clearAllLocalPhotos();
  }, [isSignedIn, isRestoring, queryClient]);

  // No screen until the stored cache is restored, also when signed out: the stored cache belongs to
  // the previous user, and only the effect above (which waits for the restore) removes it. If the
  // login were usable meanwhile, someone signing in fast would skip that effect and see that data.
  if (isRestoring) return <LoadingScreen label={t("auth.checking")} />;

  // Like the session, the vehicles decide which screens are reachable, so the navigator waits
  // for them. Otherwise the onboarding would flash up on every start. It also waits for the
  // stored choice (M2), so the vehicle switcher does not show the fallback vehicle first.
  if (isSignedIn && (vehicles.data === undefined || activeVehicleId.data === undefined)) {
    // Retrying shows the loading screen again: TanStack resets the error while it fetches.
    // Signing out is the way out when loading keeps failing (M14). Its own rare error, if any,
    // replaces the message so it is not lost.
    return vehicles.isError || activeVehicleId.isError ? (
      <ErrorScreen
        message={signOutError ?? LOAD_ERROR_TEXT}
        onRetry={() => {
          // Only the failed one: the other may be loaded already or still loading.
          if (vehicles.isError) vehicles.refetch();
          if (activeVehicleId.isError) activeVehicleId.refetch();
        }}
        secondaryAction={{ label: t("auth.signOut"), onPress: signOut }}
      />
    ) : (
      <LoadingScreen label={t("vehicles.loading")} />
    );
  }
  const hasVehicle = (vehicles.data?.length ?? 0) > 0;

  return (
    <Stack
      screenOptions={{
        header: ({ navigation, options, back }) => (
          <AppBar title={options.title ?? ""} onBack={back ? navigation.goBack : undefined} />
        ),
      }}
    >
      {/* Auth guard (M14): a screen is reachable only while its guard is true. When the session
          or the vehicles change, Expo Router moves to the first reachable screen by itself. */}
      <Stack.Protected guard={isSignedIn && hasVehicle}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: t("common.settings") }} />
        <Stack.Screen name="vehicles/index" options={{ title: t("vehicles.title") }} />
        <Stack.Screen name="vehicles/new" options={{ title: t("vehicles.add") }} />
        <Stack.Screen name="vehicles/[id]" options={{ title: t("vehicles.editTitle") }} />
        {/* The comparison draws its own app bar, it has the export action. */}
        <Stack.Screen name="stats/compare" options={{ headerShown: false }} />
        <Stack.Screen name="stations/[id]" options={{ title: t("stationDetail.title") }} />
        <Stack.Screen name="refuelings/new" options={{ title: t("refuelingForm.title") }} />
        {/* The detail screen draws its own app bar, it has the edit and delete actions. */}
        <Stack.Screen name="refuelings/[id]/index" options={{ headerShown: false }} />
        <Stack.Screen
          name="refuelings/[id]/edit"
          options={{ title: t("refuelingForm.editTitle") }}
        />
        <Stack.Screen
          name="refuelings/[id]/correct"
          options={{ title: t("refuelings.sync.correctTitle") }}
        />
      </Stack.Protected>
      {/* Without a vehicle the app leads straight to adding one (M1). */}
      <Stack.Protected guard={isSignedIn && !hasVehicle}>
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
      {/* Outside the guards: readable signed in and out (login, settings). When a guard changes,
          Expo Router moves to the first unguarded route, sorted by the length of the route name
          (not by the order here). "privacy" (7) would beat "onboarding" (10), so the screen is
          the folder route "privacy/index" (13), like "vehicles/index". */}
      <Stack.Screen name="privacy/index" options={{ title: t("privacy.title") }} />
      {/* Unknown deep links: no title to show, so no empty app bar. */}
      <Stack.Screen name="+not-found" options={{ headerShown: false }} />
    </Stack>
  );
}
