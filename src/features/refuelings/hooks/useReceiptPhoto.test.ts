import { act, renderHook } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";

import { deleteLocalFile } from "../api/localFiles";
import { captureReceiptPhoto, isCameraPermissionGranted } from "../api/receiptCamera";
import { applyReceiptChange } from "./receiptSave";
import { useReceiptPhoto } from "./useReceiptPhoto";

jest.mock("../api/localFiles", () => ({ deleteLocalFile: jest.fn() }));
jest.mock("../api/receiptCamera", () => ({
  captureReceiptPhoto: jest.fn(),
  isCameraPermissionGranted: jest.fn(),
}));
jest.mock("./receiptSave", () => ({ applyReceiptChange: jest.fn() }));
jest.mock("./useRefuelings", () => ({ useInvalidateRefuelings: () => jest.fn() }));
jest.mock("./useReceiptUrl", () => ({
  receiptUrlKey: (path: string) => ["receipt", path],
  useReceiptUrl: () => ({ data: undefined, isPending: false, isError: false }),
}));
jest.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ removeQueries: jest.fn() }),
}));

const applyMock = jest.mocked(applyReceiptChange);
const deleteMock = jest.mocked(deleteLocalFile);
const captureMock = jest.mocked(captureReceiptPhoto);
const permissionMock = jest.mocked(isCameraPermissionGranted);

async function takePhoto() {
  const hook = await renderHook(() => useReceiptPhoto("v1", "r1", null));
  await act(async () => hook.result.current.field.onTake());
  return hook;
}

beforeEach(() => {
  jest.clearAllMocks();
  captureMock.mockResolvedValue({ kind: "photo", uri: "file:///p.jpg" });
});

describe("useReceiptPhoto", () => {
  it("deletes the local photo when the form is left without saving", async () => {
    const hook = await takePhoto();
    await hook.unmount();
    expect(deleteMock).toHaveBeenCalledWith("file:///p.jpg");
  });

  it("keeps the file when the form is left while the upload runs", async () => {
    let finish: (value: { status: "saved" }) => void = () => undefined;
    applyMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const hook = await takePhoto();
    let saving: Promise<unknown> = Promise.resolve();
    await act(async () => {
      saving = hook.result.current.applyPhoto();
    });
    await hook.unmount();
    expect(deleteMock).not.toHaveBeenCalled();
    finish({ status: "saved" });
    await saving;
  });

  it("forgets the photo after a successful upload, so a second save does not use it", async () => {
    applyMock.mockResolvedValue({ status: "saved" });
    const hook = await takePhoto();
    expect(hook.result.current.field.hasPhoto).toBe(true);
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(hook.result.current.field.hasPhoto).toBe(false);
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(applyMock).toHaveBeenLastCalledWith("r1", { kind: "keep" });
  });

  it("keeps a photo that was taken while the save was running", async () => {
    let finish: (value: { status: "saved" }) => void = () => undefined;
    applyMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const hook = await takePhoto();
    let saving: Promise<unknown> = Promise.resolve();
    await act(async () => {
      saving = hook.result.current.applyPhoto();
    });
    await act(async () => hook.result.current.field.onTake());
    await act(async () => {
      finish({ status: "saved" });
      await saving;
    });
    expect(hook.result.current.field.hasPhoto).toBe(true);
  });

  it("keeps the photo after a failed upload, so the retry has it", async () => {
    applyMock.mockResolvedValue({ status: "failed", message: "x" });
    const hook = await takePhoto();
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(hook.result.current.field.hasPhoto).toBe(true);
  });

  it("opens the camera only once when the button is tapped twice quickly", async () => {
    const hook = await renderHook(() => useReceiptPhoto("v1", "r1", null));
    await act(async () => {
      hook.result.current.field.onTake();
      hook.result.current.field.onTake();
    });
    expect(captureMock).toHaveBeenCalledTimes(1);
    await act(async () => hook.result.current.field.onTake());
    expect(captureMock).toHaveBeenCalledTimes(2); // the guard is released again
  });

  describe("denied camera permission", () => {
    let toForeground: (state: AppStateStatus) => void = () => undefined;

    async function deniedHook() {
      jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
        toForeground = listener;
        return { remove: jest.fn() };
      });
      captureMock.mockResolvedValue({ kind: "problem", problem: "denied" });
      const hook = await renderHook(() => useReceiptPhoto("v1", "r1", null));
      await act(async () => hook.result.current.field.onTake());
      expect(hook.result.current.field.cameraProblem).toBe("denied");
      return hook;
    }

    it("clears the hint when the permission was granted in the settings", async () => {
      const hook = await deniedHook();
      permissionMock.mockResolvedValue(true);
      await act(async () => toForeground("active"));
      expect(hook.result.current.field.cameraProblem).toBeNull();
    });

    it("keeps the hint when the permission is still denied", async () => {
      const hook = await deniedHook();
      permissionMock.mockResolvedValue(false);
      await act(async () => toForeground("active"));
      expect(permissionMock).toHaveBeenCalled();
      expect(hook.result.current.field.cameraProblem).toBe("denied");
    });
  });
});
