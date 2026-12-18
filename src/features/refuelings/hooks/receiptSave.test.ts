import { removeReceipt, uploadReceipt } from "../api/receiptsApi";
import { ReceiptError } from "../logic/receiptError";
import type { SaveOutcome } from "../logic/saveOutcome";
import type { RefuelingInput } from "../types";
import { applyReceiptChange, withReceipt } from "./receiptSave";

// Factory mock: automocking would load the Supabase client.
jest.mock("../api/receiptsApi", () => ({ uploadReceipt: jest.fn(), removeReceipt: jest.fn() }));
const uploadMock = jest.mocked(uploadReceipt);
const removeMock = jest.mocked(removeReceipt);

const URI = "file:///cache/photo.jpg";

beforeEach(() => {
  uploadMock.mockReset();
  removeMock.mockReset();
});

describe("applyReceiptChange", () => {
  it("does nothing for an unchanged photo", async () => {
    await expect(applyReceiptChange("r1", { kind: "keep" })).resolves.toEqual({ status: "saved" });
    expect(uploadMock).not.toHaveBeenCalled();
    expect(removeMock).not.toHaveBeenCalled();
  });

  it("uploads a new or replaced photo under the refueling id", async () => {
    await expect(applyReceiptChange("r1", { kind: "replace", uri: URI })).resolves.toEqual({
      status: "saved",
    });
    expect(uploadMock).toHaveBeenCalledWith("r1", URI);
  });

  it("removes the stored photo", async () => {
    await expect(applyReceiptChange("r1", { kind: "remove" })).resolves.toEqual({
      status: "saved",
    });
    expect(removeMock).toHaveBeenCalledWith("r1");
  });

  it("reports a failed upload as a network problem the user can retry", async () => {
    uploadMock.mockRejectedValue(new ReceiptError("network"));
    const outcome = await applyReceiptChange("r1", { kind: "replace", uri: URI });
    expect(outcome).toMatchObject({ status: "failed" });
    expect(outcome).toHaveProperty("message", expect.stringContaining("Foto nicht hochgeladen"));
    expect(outcome).toHaveProperty("message", expect.stringContaining("Internetverbindung"));
  });

  it("tells the user a too large photo has to be replaced", async () => {
    uploadMock.mockRejectedValue(new ReceiptError("receiptTooLarge"));
    const outcome = await applyReceiptChange("r1", { kind: "replace", uri: URI });
    expect(outcome).toHaveProperty("message", expect.stringContaining("zu groß"));
  });

  it("sorts an error that is no ReceiptError instead of throwing", async () => {
    uploadMock.mockRejectedValue(new TypeError("Network request failed"));
    const outcome = await applyReceiptChange("r1", { kind: "replace", uri: URI });
    expect(outcome).toHaveProperty("message", expect.stringContaining("Internetverbindung"));
  });

  it("names the removal if the photo could not be deleted", async () => {
    removeMock.mockRejectedValue(new ReceiptError("rejected"));
    const outcome = await applyReceiptChange("r1", { kind: "remove" });
    expect(outcome).toHaveProperty("message", expect.stringContaining("Foto nicht entfernt"));
  });
});

describe("withReceipt", () => {
  const input = {} as RefuelingInput;
  const applyPhoto = jest.fn<Promise<SaveOutcome>, []>();

  beforeEach(() => applyPhoto.mockReset().mockResolvedValue({ status: "saved" }));

  const saved: SaveOutcome = { status: "saved" };
  const differs: SaveOutcome = { status: "differs", message: "Schon gespeichert" };
  const fieldError: SaveOutcome = {
    status: "fieldError",
    error: { field: "odometerKm", code: "odometerNotAbovePrevious" },
  };
  const failed: SaveOutcome = { status: "failed", message: "x" };
  // Queued: not stored yet and the queue keeps no photo (ADR 0023), so there is nothing to attach.
  const queued: SaveOutcome = { status: "queued" };

  it.each([
    ["saved", saved, true],
    ["differs", differs, true],
    ["fieldError", fieldError, false],
    ["failed", failed, false],
    ["queued", queued, false],
  ])(
    "%s: handles the photo = %s, and returns the outcome of the save",
    async (_n, outcome, handled) => {
      const save = jest.fn().mockResolvedValue(outcome);
      await expect(withReceipt(save, applyPhoto)(input)).resolves.toBe(outcome);
      expect(applyPhoto).toHaveBeenCalledTimes(handled ? 1 : 0);
    },
  );

  it("handles the photo only after the refueling is saved", async () => {
    const save = jest.fn().mockResolvedValue(saved);
    await withReceipt(save, applyPhoto)(input);
    expect(save.mock.invocationCallOrder[0]).toBeLessThan(applyPhoto.mock.invocationCallOrder[0]);
  });

  it.each([saved, differs])(
    "returns the photo failure when the row is stored (%j)",
    async (outcome) => {
      const photoFailed: SaveOutcome = { status: "failed", message: "Foto nicht hochgeladen" };
      applyPhoto.mockResolvedValue(photoFailed);
      const save = jest.fn().mockResolvedValue(outcome);
      await expect(withReceipt(save, applyPhoto)(input)).resolves.toBe(photoFailed);
    },
  );
});
