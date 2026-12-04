import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { Text } from "react-native-paper";

import { useUserRetry } from "@/lib/useUserRetry";
import { renderWithProviders } from "@/test/renderWithProviders";

import { RefreshFailedBanner } from "./RefreshFailedBanner";

const MESSAGE = "Aktualisieren hat nicht geklappt.";
const RETRY_BUTTON = { name: "Erneut versuchen" };

/** A screen as in the app: old data stays, the banner shows while the reload is in error. */
function Screen({ queryFn }: { queryFn: () => Promise<string> }) {
  const { data, isError, refetch } = useQuery({ queryKey: ["probe"], queryFn, retry: false });
  const { retry, retrying } = useUserRetry(refetch);
  return (
    <>
      {isError && <RefreshFailedBanner message={MESSAGE} onRetry={retry} retrying={retrying} />}
      <Text>{data}</Text>
    </>
  );
}

/** Lets the request, TanStack's batched notification and the re-render run, all inside act. */
async function pressRetryAndSettle() {
  await act(async () => {
    fireEvent.press(screen.getByRole("button", RETRY_BUTTON));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/** Shows "old" data, then a failed background reload, so the banner is up. */
async function renderScreenWithFailedReload(queryFn: () => Promise<string>) {
  const client = new QueryClient();
  const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
  await renderWithProviders(
    <QueryClientProvider client={client}>
      <Screen queryFn={queryFn} />
    </QueryClientProvider>,
  );
  await screen.findByText("old");
  await act(async () => {
    await client.refetchQueries();
  });
  await screen.findByText(MESSAGE);
  announce.mockClear();
  return { client, announce };
}

describe("RefreshFailedBanner with a user retry", () => {
  afterEach(() => jest.restoreAllMocks());

  it("does not announce the failure when the retry succeeds", async () => {
    const queryFn = jest
      .fn<Promise<string>, []>()
      .mockResolvedValueOnce("old")
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue("new");
    const { client, announce } = await renderScreenWithFailedReload(queryFn);

    await pressRetryAndSettle();

    expect(screen.getByText("new")).toBeOnTheScreen();
    expect(screen.queryByText(MESSAGE)).not.toBeOnTheScreen();
    expect(announce).not.toHaveBeenCalled();
    client.clear();
  });

  it("announces the failure when the retry fails again", async () => {
    const queryFn = jest
      .fn<Promise<string>, []>()
      .mockResolvedValueOnce("old")
      .mockRejectedValue(new Error("offline"));
    const { client, announce } = await renderScreenWithFailedReload(queryFn);

    await pressRetryAndSettle();

    expect(announce).toHaveBeenCalledWith(MESSAGE);
    client.clear();
  });
});
