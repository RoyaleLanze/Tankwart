import { useQuery } from "@tanstack/react-query";
import { AppState } from "react-native";

import { useLocationAccess as hookUnderTest } from "./useLocationAccess";

jest.mock("../api/location", () => ({ readLocationAccess: jest.fn() }));
jest.mock("@tanstack/react-query", () => ({
  ...jest.requireActual("@tanstack/react-query"),
  useQuery: jest.fn(),
}));
// Outside a component effects cannot run: capture the effect so the test runs it by hand.
let effect: (() => (() => void) | void) | undefined;
jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useEffect: (callback: () => (() => void) | void) => {
    effect = callback;
  },
}));
const useQueryMock = jest.mocked(useQuery);

type StateListener = (state: string) => void;

function callHook(overrides: Record<string, unknown> = {}) {
  const refetch = jest.fn();
  useQueryMock.mockReturnValue({
    data: "precise",
    isPending: false,
    isFetching: false,
    isError: false,
    refetch,
    ...overrides,
  } as never);
  const hook = hookUnderTest();
  return { hook, refetch };
}

/** Runs the effect and returns the AppState listener it registered plus the remove spy. */
function subscribe() {
  const remove = jest.fn();
  const add = jest.spyOn(AppState, "addEventListener").mockReturnValue({ remove });
  const cleanup = effect?.();
  const listener = add.mock.calls[add.mock.calls.length - 1][1] as StateListener;
  return { listener, remove, cleanup: cleanup as () => void, add };
}

describe("useLocationAccess", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    useQueryMock.mockReset();
    effect = undefined;
  });

  it("reads without internet and always treats the data as stale", () => {
    callHook();
    const options = useQueryMock.mock.calls[0][0];
    expect(options.networkMode).toBe("always");
    expect(options.staleTime).toBe(0);
  });

  it("does not read again on mount beyond the query itself", () => {
    const { refetch } = callHook();
    subscribe();
    expect(refetch).not.toHaveBeenCalled();
  });

  it("refetches when the app returns to the foreground", () => {
    const { refetch } = callHook();
    const { listener, add } = subscribe();

    listener("active");

    expect(add).toHaveBeenCalledWith("change", expect.any(Function));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it.each(["background", "inactive"])("does not refetch when the app goes to %s", (state) => {
    const { refetch } = callHook();
    const { listener } = subscribe();

    listener(state);

    expect(refetch).not.toHaveBeenCalled();
  });

  it("removes the AppState listener on unmount", () => {
    callHook();
    const { cleanup, remove } = subscribe();

    expect(remove).not.toHaveBeenCalled();
    cleanup();

    expect(remove).toHaveBeenCalledTimes(1);
  });

  it("returns the access, the fetching flag and the loading and error state", () => {
    const { hook } = callHook({ data: "denied", isPending: true, isFetching: true, isError: true });

    expect(hook.access).toBe("denied");
    expect(hook.isLoading).toBe(true);
    expect(hook.isFetching).toBe(true);
    expect(hook.isError).toBe(true);
  });

  it("retry triggers a refetch", () => {
    const { hook, refetch } = callHook();
    hook.retry();
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
