import { createRef, type ComponentRef } from "react";
import { AccessibilityInfo, View } from "react-native";
import { render, renderHook } from "@testing-library/react-native";

import { useFocusAfterCancel } from "./useFocusAfterCancel";

function mountedField() {
  const ref = createRef<ComponentRef<typeof View>>();
  return render(<View ref={ref} />).then(() => ref);
}

describe("useFocusAfterCancel", () => {
  const focus = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent").mockImplementation();
  afterEach(() => focus.mockClear());

  it("focuses the field after the list was closed by cancel", async () => {
    const ref = await mountedField();
    const hook = await renderHook((open: boolean) => useFocusAfterCancel(open, jest.fn(), ref), {
      initialProps: true,
    });

    hook.result.current();
    expect(focus).not.toHaveBeenCalled();
    await hook.rerender(false);

    expect(focus).toHaveBeenCalledWith(ref.current, "focus");
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("does not move the focus when the list closes without cancel (a place was picked)", async () => {
    const ref = await mountedField();
    const hook = await renderHook((open: boolean) => useFocusAfterCancel(open, jest.fn(), ref), {
      initialProps: true,
    });

    await hook.rerender(false);

    expect(focus).not.toHaveBeenCalled();
  });

  it("calls the wrapped cancel", async () => {
    const ref = await mountedField();
    const cancel = jest.fn();
    const hook = await renderHook(() => useFocusAfterCancel(true, cancel, ref));

    hook.result.current();

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("does not focus when a cancel while closed is followed by a later close", async () => {
    const ref = await mountedField();
    const hook = await renderHook((open: boolean) => useFocusAfterCancel(open, jest.fn(), ref), {
      initialProps: false,
    });

    hook.result.current(); // e.g. back pressed twice, the second one after the list was closed
    await hook.rerender(true);
    await hook.rerender(false); // closed by picking a place

    expect(focus).not.toHaveBeenCalled();
  });
});
