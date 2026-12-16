import { act, renderHook } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { deleteLocalFile } from "../api/localFiles";
import { captureReceiptPhoto } from "../api/receiptCamera";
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
const announceSpy = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
const STORED = "u1/r1.jpg";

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

  it('deletes on save after a failed upload and "Entfernen", the object may be in the bucket', async () => {
    applyMock.mockResolvedValue({ status: "failed", message: "x" });
    const hook = await takePhoto();
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    await act(async () => hook.result.current.field.onRemove());
    expect(hook.result.current.field.hasPhoto).toBe(false);
    applyMock.mockResolvedValue({ status: "saved" });
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(applyMock).toHaveBeenLastCalledWith("r1", { kind: "remove" });
  });

  it("does not delete anything for a photo that was taken and removed without an upload", async () => {
    applyMock.mockResolvedValue({ status: "saved" });
    const hook = await takePhoto();
    await act(async () => hook.result.current.field.onRemove());
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(applyMock).toHaveBeenLastCalledWith("r1", { kind: "keep" });
  });

  it('still deletes on save after a successful upload and "Entfernen", the mark is never reset', async () => {
    applyMock.mockResolvedValue({ status: "saved" });
    const hook = await takePhoto();
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    await act(async () => hook.result.current.field.onRemove());
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(applyMock).toHaveBeenLastCalledWith("r1", { kind: "remove" });
  });
});

describe("useReceiptPhoto pending hint and undo", () => {
  it("shows the pending hint after a failed upload and removal in a new refueling", async () => {
    applyMock.mockResolvedValue({ status: "failed", message: "x" });
    const hook = await takePhoto();
    expect(hook.result.current.field.hasPendingChange).toBe(false);
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    await act(async () => hook.result.current.field.onRemove());
    expect(hook.result.current.field.hasPendingChange).toBe(true);
  });

  it("shows no hint for a photo that was only taken and removed", async () => {
    const hook = await takePhoto();
    await act(async () => hook.result.current.field.onRemove());
    expect(hook.result.current.field.hasPendingChange).toBe(false);
  });

  it("brings the stored photo back with undo and then saves keep", async () => {
    applyMock.mockResolvedValue({ status: "saved" });
    const hook = await renderHook(() => useReceiptPhoto("v1", "r1", "u1/r1.jpg"));
    expect(hook.result.current.field.onUndoRemove).toBeUndefined();
    await act(async () => hook.result.current.field.onRemove());
    expect(hook.result.current.field.hasPhoto).toBe(false);
    await act(async () => hook.result.current.field.onUndoRemove?.());
    expect(hook.result.current.field.hasPhoto).toBe(true);
    expect(hook.result.current.field.onUndoRemove).toBeUndefined();
    expect(hook.result.current.field.hasPendingChange).toBe(false);
    expect(announceSpy).toHaveBeenCalledWith("Beleg wiederhergestellt.");
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(applyMock).toHaveBeenLastCalledWith("r1", { kind: "keep" });
  });

  it("restores the stored photo after replace and remove, deleting the taken file once", async () => {
    const hook = await renderHook(() => useReceiptPhoto("v1", "r1", STORED));
    await act(async () => hook.result.current.field.onTake());
    await act(async () => hook.result.current.field.onRemove());
    await act(async () => hook.result.current.field.onUndoRemove?.());
    expect(deleteMock).toHaveBeenCalledTimes(1);
    expect(deleteMock).toHaveBeenCalledWith("file:///p.jpg");
    expect(hook.result.current.field.hasPhoto).toBe(true);
    expect(hook.result.current.field.uri).not.toBe("file:///p.jpg");
    applyMock.mockResolvedValue({ status: "saved" });
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(applyMock).toHaveBeenLastCalledWith("r1", { kind: "keep" });
  });

  it("offers no undo after a failed save of the removal, which stays pending", async () => {
    applyMock.mockResolvedValue({ status: "failed", message: "x" });
    const hook = await renderHook(() => useReceiptPhoto("v1", "r1", STORED));
    await act(async () => hook.result.current.field.onRemove());
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(hook.result.current.field.onUndoRemove).toBeUndefined();
    expect(hook.result.current.field.hasPendingChange).toBe(true);
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(applyMock).toHaveBeenLastCalledWith("r1", { kind: "remove" });
  });

  it("offers no undo after a failed replacement and removal", async () => {
    applyMock.mockResolvedValue({ status: "failed", message: "x" });
    const hook = await renderHook(() => useReceiptPhoto("v1", "r1", STORED));
    await act(async () => hook.result.current.field.onTake());
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    await act(async () => hook.result.current.field.onRemove());
    expect(hook.result.current.field.onUndoRemove).toBeUndefined();
  });

  it("offers no undo without a stored photo", async () => {
    applyMock.mockResolvedValue({ status: "failed", message: "x" });
    const hook = await takePhoto();
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    await act(async () => hook.result.current.field.onRemove());
    expect(hook.result.current.field.onUndoRemove).toBeUndefined();
  });
});

describe("useReceiptPhoto edits", () => {
  it("counts every change by the user: take, replace, remove and undo", async () => {
    const hook = await renderHook(() => useReceiptPhoto("v1", "r1", STORED));
    expect(hook.result.current.edits).toBe(0);
    await act(async () => hook.result.current.field.onTake());
    expect(hook.result.current.edits).toBe(1);
    await act(async () => hook.result.current.field.onTake());
    expect(hook.result.current.edits).toBe(2);
    await act(async () => hook.result.current.field.onRemove());
    expect(hook.result.current.edits).toBe(3);
    await act(async () => hook.result.current.field.onUndoRemove?.());
    expect(hook.result.current.edits).toBe(4);
  });

  it("does not count a cancelled camera or the reset after a successful upload", async () => {
    captureMock.mockResolvedValueOnce({ kind: "cancelled" });
    const hook = await renderHook(() => useReceiptPhoto("v1", "r1", null));
    await act(async () => hook.result.current.field.onTake());
    expect(hook.result.current.edits).toBe(0);

    await act(async () => hook.result.current.field.onTake());
    applyMock.mockResolvedValue({ status: "saved" });
    await act(async () => {
      await hook.result.current.applyPhoto();
    });
    expect(hook.result.current.field.hasPhoto).toBe(false);
    expect(hook.result.current.edits).toBe(1);
  });

  it("does not count the loading of the signed link", async () => {
    const hook = await renderHook(() => useReceiptPhoto("v1", "r1", STORED));
    await hook.rerender({});
    expect(hook.result.current.edits).toBe(0);
  });
});
