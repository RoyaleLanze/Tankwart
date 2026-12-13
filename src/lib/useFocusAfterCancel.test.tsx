import { createRef, type ComponentRef } from "react";
import { AccessibilityInfo, TextInput } from "react-native";
import { render, renderHook } from "@testing-library/react-native";

import { useFocusAfterCancel } from "./useFocusAfterCancel";

function mountedField() {
  const ref = createRef<ComponentRef<typeof TextInput>>();
  return render(<TextInput ref={ref} />).then(() => ref);
}

// The test renderer has no native node, so findNodeHandle would return null.
jest.mock("react-native", () => {
  const actual = jest.requireActual("react-native");
  return new Proxy(actual, {
    get: (target, key) => (key === "findNodeHandle" ? () => 42 : target[key]),
  });
});

describe("useFocusAfterCancel", () => {
  let focus: jest.SpyInstance;
  beforeEach(() => {
    focus = jest.spyOn(AccessibilityInfo, "setAccessibilityFocus").mockImplementation(() => {});
    focus.mockClear(); // restoreAllMocks does not reset the calls of a spy that was reused
  });
  afterEach(() => jest.restoreAllMocks());

  it("focuses the field after the list was closed by cancel", async () => {
    const ref = await mountedField();
    const hook = await renderHook((open: boolean) => useFocusAfterCancel(open, jest.fn(), ref), {
      initialProps: true,
    });

    hook.result.current();
    expect(focus).not.toHaveBeenCalled();
    await hook.rerender(false);

    expect(focus).toHaveBeenCalledWith(42);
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
});
