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
// Cleared after each test: a cached mutation keeps a 5 minute gc timer that would hold Jest open.
const client = new QueryClient();

type Options = Parameters<typeof useMutation>[0];

/**
 * Calls the hook outside of a component (no renderer in this project): useRef is a plain box
 * and useMutation is replaced (see mocks). Its `mutate` runs a real MutationObserver with the
 * options the hook passes, so onSettled fires like in the app.
 */
function callHook() {
  let observer: MutationObserver<unknown, Error, void, unknown> | undefined;
  const mutate = jest.fn(() => observer?.mutate());
  useMutationMock.mockReturnValue({ mutate, isPending: false, data: undefined } as never);
  const hook = hookUnderTest();
  const options = useMutationMock.mock.calls[0][0] as Options;
  observer = new MutationObserver(client, options as never);
  return { hook, mutate, options };
}

describe("useCurrentPosition", () => {
  afterEach(() => {
    client.clear();
    onlineManager.setOnline(true);
    jest.restoreAllMocks();
    useMutationMock.mockReset();
  });

  it("runs the locate mutation even when the device is offline", async () => {
    onlineManager.setOnline(false);
    locateMock.mockResolvedValue({ kind: "unavailable" });
    const { options } = callHook();

    const observer = new MutationObserver(client, options);

    await expect(observer.mutate(undefined)).resolves.toEqual({ kind: "unavailable" });
    expect(options.networkMode).toBe("always");
    expect(locateMock).toHaveBeenCalledTimes(1);
  });

  it("does not locate on mount", () => {
    const { mutate } = callHook();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("ignores a second locate() until the first one has settled", async () => {
    locateMock.mockResolvedValue({ kind: "unavailable" });
    const { hook, mutate } = callHook();

    hook.locate();
    hook.locate();
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(locateMock).toHaveBeenCalledTimes(1);

    await mutate.mock.results[0].value;
    hook.locate();
    expect(mutate).toHaveBeenCalledTimes(2);
    expect(locateMock).toHaveBeenCalledTimes(2);
    await mutate.mock.results[1].value;
  });
});
