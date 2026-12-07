import { renderHook } from "@testing-library/react-native";
import { BackHandler } from "react-native";

import { useCloseOnBack } from "./useCloseOnBack";

describe("useCloseOnBack", () => {
  let handlers: Parameters<typeof BackHandler.addEventListener>[1][];
  const remove = jest.fn();

  beforeEach(() => {
    handlers = [];
    remove.mockClear();
    jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, handler) => {
      handlers.push(handler);
      return { remove };
    });
  });

  it("closes the menu on back and reports the press as handled", async () => {
    const close = jest.fn();
    await renderHook(() => useCloseOnBack(true, close));

    expect(handlers).toHaveLength(1);
    expect(handlers[0](undefined as never)).toBe(true);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("does not listen while the menu is closed", async () => {
    await renderHook(() => useCloseOnBack(false, jest.fn()));

    expect(handlers).toHaveLength(0);
  });

  it("stops listening when the menu closes", async () => {
    const close = jest.fn();
    let isOpen = true;
    const { rerender } = await renderHook(() => useCloseOnBack(isOpen, close));

    isOpen = false;
    await rerender({});

    expect(remove).toHaveBeenCalledTimes(1);
    expect(handlers).toHaveLength(1);
  });

  it("removes the listener when unmounted while the menu is open", async () => {
    const { unmount } = await renderHook(() => useCloseOnBack(true, jest.fn()));

    expect(remove).not.toHaveBeenCalled();
    await unmount();

    expect(remove).toHaveBeenCalledTimes(1);
  });
});
