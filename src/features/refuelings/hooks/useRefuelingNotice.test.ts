import { act, renderHook } from "@testing-library/react-native";

import { useUserId } from "@/features/auth/hooks/sessionContext";

import { postNotice, takeNotice } from "./noticeSlot";
import { useRefuelingNotice } from "./useRefuelingNotice";

jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: jest.fn() }));
// useFocusEffect runs its callback while `mockFocused` is true and runs the cleanup when it turns
// false, so a test can move the screen in and out of the focus with rerender.
let mockFocused = true;
jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  return {
    useFocusEffect: (effect: () => void | (() => void)) => {
      const isFocused = mockFocused; // Read while rendering, so it counts as a dependency.
      useEffect(() => (isFocused ? effect() : undefined), [effect, isFocused]);
    },
  };
});

const userIdMock = jest.mocked(useUserId);

beforeEach(() => {
  mockFocused = true;
  userIdMock.mockReturnValue("user-a");
  takeNotice("user-a"); // Empty the module slot, so no test sees the notice of another one.
});

describe("useRefuelingNotice", () => {
  it("shows nothing when no notice was posted", async () => {
    const { result } = await renderHook(() => useRefuelingNotice());
    expect(result.current).toMatchObject({ message: "", isVisible: false });
  });

  it.each([
    ["saved", "Betankung gespeichert"],
    ["queued", "Gespeichert. Wird gesendet, sobald du online bist."],
    ["deleted", "Betankung gelöscht"],
    ["discarded", "Betankung verworfen"],
  ] as const)("shows the text of the posted '%s' notice", async (notice, text) => {
    postNotice("user-a", notice);
    const { result } = await renderHook(() => useRefuelingNotice());
    expect(result.current).toMatchObject({ message: text, isVisible: true });
  });

  it("takes the notice out of the slot, so no other screen shows it again", async () => {
    postNotice("user-a", "deleted");
    await renderHook(() => useRefuelingNotice());
    expect(takeNotice("user-a")).toBeNull();
  });

  it("hides the notice on dismiss but keeps the text for the fade-out", async () => {
    postNotice("user-a", "deleted");
    const { result } = await renderHook(() => useRefuelingNotice());
    await act(() => result.current.dismiss());
    expect(result.current).toMatchObject({ message: "Betankung gelöscht", isVisible: false });
  });

  it("hides the notice when the screen loses the focus, keeping the text", async () => {
    postNotice("user-a", "saved");
    const { result, rerender } = await renderHook(() => useRefuelingNotice());
    mockFocused = false;
    await rerender({});
    expect(result.current).toMatchObject({ message: "Betankung gespeichert", isVisible: false });
  });

  it("does not take the notice while the screen has no focus", async () => {
    mockFocused = false;
    postNotice("user-a", "saved");
    const { result } = await renderHook(() => useRefuelingNotice());
    expect(result.current.isVisible).toBe(false);
    expect(takeNotice("user-a")).toBe("saved");
  });

  it("takes the notice of the new user when the user changes while the screen is focused", async () => {
    const { result, rerender } = await renderHook(() => useRefuelingNotice());
    userIdMock.mockReturnValue("user-b");
    postNotice("user-b", "saved");
    await rerender({});
    expect(result.current).toMatchObject({ message: "Betankung gespeichert", isVisible: true });
  });

  it("never shows the notice of another user", async () => {
    postNotice("user-b", "deleted");
    const { result } = await renderHook(() => useRefuelingNotice());
    expect(result.current).toMatchObject({ message: "", isVisible: false });
  });
});
