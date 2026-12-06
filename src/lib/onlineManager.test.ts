import { onlineManager } from "@tanstack/react-query";
import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from "expo-network";

import { connectOnlineManager, isOnline } from "./onlineManager";

jest.mock("expo-network", () => ({
  addNetworkStateListener: jest.fn(),
  getNetworkStateAsync: jest.fn(),
}));

const listen = jest.mocked(addNetworkStateListener);
const read = jest.mocked(getNetworkStateAsync);
const remove = jest.fn();

describe("isOnline", () => {
  it.each<[NetworkState, boolean]>([
    [{ isConnected: true, isInternetReachable: true }, true],
    [{ isConnected: true }, true],
    [{ isConnected: true, isInternetReachable: false }, false],
    [{ isConnected: false, isInternetReachable: true }, false],
    [{}, false],
  ])("%j is online: %s", (state, expected) => {
    expect(isOnline(state)).toBe(expected);
  });
});

describe("connectOnlineManager", () => {
  let emit: (state: NetworkState) => void;

  beforeEach(() => {
    listen.mockReset().mockImplementation((listener) => {
      emit = listener;
      return { remove };
    });
    read.mockReset();
    onlineManager.setOnline(true);
  });

  // setEventListener calls the setup right away, so after this the manager follows the network.
  function connect(initial: Promise<NetworkState>) {
    read.mockReturnValue(initial);
    connectOnlineManager();
  }

  it("takes the current state when no event came first", async () => {
    connect(Promise.resolve({ isConnected: false }));
    await Promise.resolve();
    expect(onlineManager.isOnline()).toBe(false);
  });

  it("follows network events", () => {
    connect(new Promise(() => {}));
    emit({ isConnected: false });
    expect(onlineManager.isOnline()).toBe(false);
    emit({ isConnected: true, isInternetReachable: true });
    expect(onlineManager.isOnline()).toBe(true);
  });

  it("ignores the first read when an event was newer", async () => {
    connect(Promise.resolve({ isConnected: false }));
    emit({ isConnected: true, isInternetReachable: true });
    await Promise.resolve();
    expect(onlineManager.isOnline()).toBe(true);
  });

  it("removes the listener when replaced", () => {
    connect(new Promise(() => {}));
    onlineManager.setEventListener(() => undefined);
    expect(remove).toHaveBeenCalled();
  });
});
