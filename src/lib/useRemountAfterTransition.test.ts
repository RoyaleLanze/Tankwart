import { act, renderHook } from "@testing-library/react-native";
import { useNavigation } from "expo-router";

import { useRemountAfterTransition } from "./useRemountAfterTransition";

jest.mock("expo-router", () => ({ useNavigation: jest.fn() }));

type TransitionListener = (event: { data: { closing: boolean } }) => void;

/** Captures the transitionEnd listener the hook registers. */
async function setup() {
  const unsubscribe = jest.fn();
  const addListener = jest.fn().mockReturnValue(unsubscribe);
  jest.mocked(useNavigation).mockReturnValue({ addListener } as never);
  const hook = await renderHook(() => useRemountAfterTransition());
  expect(addListener).toHaveBeenCalledWith("transitionEnd", expect.any(Function));
  const listener = addListener.mock.calls[0][1] as TransitionListener;
  return { hook, listener, unsubscribe };
}

describe("useRemountAfterTransition", () => {
  it("changes the key when the opening transition ends", async () => {
    const { hook, listener } = await setup();
    const initialKey = hook.result.current;
    await act(() => listener({ data: { closing: false } }));
    expect(hook.result.current).not.toBe(initialKey);
  });

  it("keeps the key when the screen opens again", async () => {
    const { hook, listener } = await setup();
    await act(() => listener({ data: { closing: false } }));
    const remountedKey = hook.result.current;
    await act(() => listener({ data: { closing: false } }));
    expect(hook.result.current).toBe(remountedKey);
  });

  it("keeps the key when the screen closes", async () => {
    const { hook, listener } = await setup();
    const initialKey = hook.result.current;
    await act(() => listener({ data: { closing: true } }));
    expect(hook.result.current).toBe(initialKey);
  });

  it("stops listening when the screen unmounts", async () => {
    const { hook, unsubscribe } = await setup();
    await hook.unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });
});
