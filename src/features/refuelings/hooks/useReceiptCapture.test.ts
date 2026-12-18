import { act, renderHook } from "@testing-library/react-native";
import { AccessibilityInfo, AppState, type AppStateStatus } from "react-native";

import {
  captureReceiptPhoto,
  type CaptureResult,
  isCameraPermissionGranted,
} from "../api/receiptCamera";
import { useReceiptCapture } from "./useReceiptCapture";

jest.mock("../api/receiptCamera", () => ({
  captureReceiptPhoto: jest.fn(),
  isCameraPermissionGranted: jest.fn(),
}));
jest.mock("@/lib/i18n", () => ({ translate: (key: string) => key }));

const captureMock = jest.mocked(captureReceiptPhoto);
const permissionMock = jest.mocked(isCameraPermissionGranted);
let toForeground: (state: AppStateStatus) => void = () => undefined;
let announce: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  captureMock.mockResolvedValue({ kind: "photo", uri: "file:///p.jpg" });
  announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation();
  jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
    toForeground = listener;
    return { remove: jest.fn() };
  });
});
afterEach(() => jest.restoreAllMocks());

describe("useReceiptCapture", () => {
  it("passes the photo on and opens the camera only once for two quick taps", async () => {
    const onPhoto = jest.fn();
    const hook = await renderHook(() => useReceiptCapture(onPhoto));
    await act(async () => {
      void hook.result.current.take();
      void hook.result.current.take();
    });
    expect(captureMock).toHaveBeenCalledTimes(1);
    expect(onPhoto).toHaveBeenCalledWith("file:///p.jpg");
    await act(async () => hook.result.current.take());
    expect(captureMock).toHaveBeenCalledTimes(2); // the guard is released again
    expect(announce).not.toHaveBeenCalled();
  });

  describe("denied camera permission", () => {
    async function deniedHook() {
      captureMock.mockResolvedValue({ kind: "problem", problem: "denied" });
      const hook = await renderHook(() => useReceiptCapture(jest.fn()));
      await act(async () => hook.result.current.take());
      expect(hook.result.current.cameraProblem).toBe("denied");
      return hook;
    }

    it("clears the hint and announces it when the settings granted the permission", async () => {
      const hook = await deniedHook();
      permissionMock.mockResolvedValue(true);
      await act(async () => toForeground("active"));
      expect(hook.result.current.cameraProblem).toBeNull();
      expect(announce).toHaveBeenCalledWith("receipt.cameraGranted");
    });

    it("keeps the hint without an announcement when the permission is still denied", async () => {
      const hook = await deniedHook();
      permissionMock.mockResolvedValue(false);
      await act(async () => toForeground("active"));
      expect(hook.result.current.cameraProblem).toBe("denied");
      expect(announce).not.toHaveBeenCalled();
    });

    it("does nothing while take() runs, as the permission dialog returns the app, too", async () => {
      const hook = await deniedHook();
      let finish: (result: CaptureResult) => void = () => undefined;
      captureMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));
      permissionMock.mockResolvedValue(true);
      await act(async () => void hook.result.current.take());
      await act(async () => toForeground("active"));
      expect(announce).not.toHaveBeenCalled();
      expect(hook.result.current.cameraProblem).toBe("denied");
      await act(async () => finish({ kind: "cancelled" }));
      expect(hook.result.current.cameraProblem).toBeNull();
    });

    it("ignores a late answer after take() changed the hint", async () => {
      const hook = await deniedHook();
      let answer: (granted: boolean) => void = () => undefined;
      permissionMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
      await act(async () => toForeground("active"));
      captureMock.mockResolvedValue({ kind: "problem", problem: "unavailable" });
      await act(async () => hook.result.current.take());
      await act(async () => answer(true));
      expect(hook.result.current.cameraProblem).toBe("unavailable");
      expect(announce).not.toHaveBeenCalled();
    });
  });
});
