import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { useUserId } from "@/features/auth/hooks/sessionContext";
import "@/lib/i18n"; // Initializes react-i18next, so the dialog texts are translated.

import { deleteRefueling } from "../api/refuelingsApi";
import { takeNotice } from "./noticeSlot";
import { useRefuelingDeletion } from "./useRefuelingDeletion";

jest.mock("../api/refuelingsApi", () => ({ deleteRefueling: jest.fn() }));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: jest.fn() }));
// Factory mock: the queue behind useRefuelings sends through it, and loading it would load the Supabase client.
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
const mockNavigation = { isFocused: jest.fn(), canGoBack: jest.fn(), goBack: jest.fn() };
const mockRouter = { dismissTo: jest.fn(), replace: jest.fn() };
jest.mock("expo-router", () => ({
  useNavigation: () => mockNavigation,
  useRouter: () => mockRouter,
  usePreventRemove: () => jest.fn(),
}));

const deleteMock = jest.mocked(deleteRefueling);
const navigation = mockNavigation;
const router = mockRouter;

const NETWORK_TEXT =
  "Die Betankung konnte nicht gelöscht werden. Prüfe deine Internetverbindung und versuche es erneut.";
const REJECTED_TEXT = "Die Betankung konnte nicht gelöscht werden. Versuche es später noch einmal.";

let queryClient: QueryClient;
let invalidateSpy: jest.SpyInstance;

function render(target?: Parameters<typeof useRefuelingDeletion>[1]) {
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return renderHook(() => useRefuelingDeletion("v1", target), { wrapper });
}

beforeEach(() => {
  jest.clearAllMocks();
  queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
  navigation.isFocused.mockReturnValue(true);
  navigation.canGoBack.mockReturnValue(true);
  jest.mocked(useUserId).mockReturnValue("user-a");
  takeNotice("user-a"); // Empty the module slot.
});

afterEach(() => queryClient.clear());

describe("useRefuelingDeletion", () => {
  it("opens and dismisses the confirmation dialog", async () => {
    const { result } = await render();
    expect(result.current.dialogProps("r1")).toMatchObject({
      visible: false,
      title: "Betankung löschen?",
    });
    await act(() => result.current.open());
    expect(result.current.isConfirming).toBe(true);
    expect(result.current.dialogProps("r1").visible).toBe(true);
    await act(() => result.current.dialogProps("r1").onDismiss());
    expect(result.current.isConfirming).toBe(false);
  });

  it("names station and date in the question when it gets the refueling", async () => {
    const { result } = await render();
    const subject = { stationName: "Aral", refueledOn: "2026-11-27" };
    expect(result.current.dialogProps("r1", subject).title).toMatch(/Aral.*27\. November 2026/);
  });

  it("deletes the refueling, reloads the list, posts 'deleted' and goes back", async () => {
    deleteMock.mockResolvedValue(undefined);
    const { result } = await render();
    await act(() => result.current.dialogProps("r1").onConfirm());
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalledTimes(1));
    expect(deleteMock).toHaveBeenCalledWith("r1", expect.anything());
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["refuelings", "v1"] });
    expect(takeNotice("user-a")).toBe("deleted");
  });

  it("goes to the target instead of back when there is one", async () => {
    deleteMock.mockResolvedValue(undefined);
    const { result } = await render("/history");
    await act(() => result.current.dialogProps("r1").onConfirm());
    await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith("/history"));
    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  it("posts no notice when the screen is not focused anymore", async () => {
    navigation.isFocused.mockReturnValue(false);
    deleteMock.mockResolvedValue(undefined);
    const { result } = await render();
    await act(() => result.current.dialogProps("r1").onConfirm());
    await waitFor(() => expect(result.current.isDeleted).toBe(true));
    expect(navigation.goBack).not.toHaveBeenCalled();
    expect(router.dismissTo).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(takeNotice("user-a")).toBeNull();
  });

  it("posts the notice for the user of the render, even if the user changes during the request", async () => {
    let resolveDelete: () => void = () => {};
    deleteMock.mockReturnValue(new Promise<void>((resolve) => (resolveDelete = resolve)));
    const { result, rerender } = await render();
    await act(() => result.current.dialogProps("r1").onConfirm());
    jest.mocked(useUserId).mockReturnValue("user-b");
    await rerender({});
    await act(async () => resolveDelete());
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalledTimes(1));
    expect(takeNotice("user-a")).toBe("deleted");
  });

  it("names the network when the request did not get through, and stays", async () => {
    deleteMock.mockRejectedValue(new TypeError("Network request failed"));
    const { result } = await render();
    await act(() => result.current.open());
    await act(() => result.current.dialogProps("r1").onConfirm());
    await waitFor(() => expect(result.current.dialogProps("r1").error).toBe(NETWORK_TEXT));
    expect(result.current.isConfirming).toBe(true);
    expect(navigation.goBack).not.toHaveBeenCalled();
    expect(invalidateSpy).not.toHaveBeenCalled();
    expect(takeNotice("user-a")).toBeNull();
  });

  it("lets the user retry after a failure and leaves once it works", async () => {
    deleteMock.mockRejectedValueOnce(new TypeError("Network request failed"));
    deleteMock.mockResolvedValueOnce(undefined);
    const { result } = await render();
    await act(() => result.current.dialogProps("r1").onConfirm());
    await waitFor(() => expect(result.current.dialogProps("r1").error).toBe(NETWORK_TEXT));
    expect(result.current.isDeleting).toBe(false);
    await act(() => result.current.dialogProps("r1").onConfirm());
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.dialogProps("r1").error).toBeUndefined());
    expect(deleteMock).toHaveBeenCalledTimes(2);
  });

  it("shows the rejected text when the server answered with an error", async () => {
    deleteMock.mockRejectedValue({ code: "42501", message: "denied" });
    const { result } = await render();
    await act(() => result.current.dialogProps("r1").onConfirm());
    await waitFor(() => expect(result.current.dialogProps("r1").error).toBe(REJECTED_TEXT));
  });

  it("clears the error when the dialog is dismissed", async () => {
    deleteMock.mockRejectedValue(new TypeError("Network request failed"));
    const { result } = await render();
    await act(() => result.current.open());
    await act(() => result.current.dialogProps("r1").onConfirm());
    await waitFor(() => expect(result.current.dialogProps("r1").error).toBe(NETWORK_TEXT));
    await act(() => result.current.dialogProps("r1").onDismiss());
    expect(result.current.dialogProps("r1").error).toBeUndefined();
    expect(result.current.isConfirming).toBe(false);
  });

  it("leave ignores the press event of the app bar and just goes back", async () => {
    const { result } = await render();
    const onPress: (event: object) => void = result.current.leave;
    await act(() => onPress({}));
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(takeNotice("user-a")).toBeNull();
  });
});
