import { MutationObserver, QueryClient, onlineManager, useMutation } from "@tanstack/react-query";

import { locateDevice } from "../api/location";
import { useCurrentPosition as hookUnderTest } from "./useCurrentPosition";

// Factory mocks: the real location module needs the native expo-location module.
jest.mock("../api/location", () => ({ locateDevice: jest.fn() }));
jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useRef: (initial: unknown) => ({ current: initial }), // outside a component hooks cannot run
}));
jest.mock("@tanstack/react-query", () => ({
  ...jest.requireActual("@tanstack/react-query"),
  useMutation: jest.fn(),
}));
const locateMock = jest.mocked(locateDevice);
const useMutationMock = jest.mocked(useMutation);

type Options = Parameters<typeof useMutation>[0];

/**
 * Calls the hook outside of a component (no renderer in this project): useRef is a plain box
 * and useMutation is replaced (see mocks), so the options the hook passes can be run by a MutationObserver.
 */
function callHook() {
  const mutate = jest.fn();
  useMutationMock.mockReturnValue({ mutate, isPending: false, data: undefined } as never);
  const hook = hookUnderTest();
  const options = useMutationMock.mock.calls[0][0] as Options;
  return { hook, mutate, options };
}

describe("useCurrentPosition", () => {
  afterEach(() => {
    onlineManager.setOnline(true);
    jest.restoreAllMocks();
    useMutationMock.mockReset();
  });

  it("runs the locate mutation even when the device is offline", async () => {
    onlineManager.setOnline(false);
    locateMock.mockResolvedValue({ kind: "unavailable" });
    const { options } = callHook();

    const observer = new MutationObserver(new QueryClient(), options);

    await expect(observer.mutate(undefined)).resolves.toEqual({ kind: "unavailable" });
    expect(options.networkMode).toBe("always");
    expect(locateMock).toHaveBeenCalledTimes(1);
  });

  it("does not locate on mount", () => {
    const { mutate } = callHook();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("ignores a second locate() until the first one has settled", () => {
    const { hook, mutate, options } = callHook();

    hook.locate();
    hook.locate();
    expect(mutate).toHaveBeenCalledTimes(1);

    (options.onSettled as () => void)();
    hook.locate();
    expect(mutate).toHaveBeenCalledTimes(2);
  });
});
