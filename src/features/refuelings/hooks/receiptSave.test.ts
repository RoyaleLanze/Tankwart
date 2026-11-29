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
  const resetFailure = jest.fn();
  const steps = { applyPhoto, resetFailure };

  beforeEach(() => {
    applyPhoto.mockReset().mockResolvedValue({ status: "saved" });
    resetFailure.mockReset();
  });

  it("handles the photo only after the refueling is saved", async () => {
    const save = jest.fn().mockResolvedValue({ status: "saved" });
    await expect(withReceipt(save, steps)(input)).resolves.toEqual({ status: "saved" });
    expect(save.mock.invocationCallOrder[0]).toBeLessThan(applyPhoto.mock.invocationCallOrder[0]);
  });

  it("forgets an earlier photo failure when a save starts, before anything is sent", async () => {
    const save = jest.fn().mockResolvedValue({ status: "saved" });
    await withReceipt(save, steps)(input);
    expect(resetFailure.mock.invocationCallOrder[0]).toBeLessThan(save.mock.invocationCallOrder[0]);
  });

  it("leaves the photo alone when the refueling is not saved", async () => {
    const failed: SaveOutcome = { status: "failed", message: "x" };
    const save = jest.fn().mockResolvedValue(failed);
    await expect(withReceipt(save, steps)(input)).resolves.toBe(failed);
    expect(applyPhoto).not.toHaveBeenCalled();
  });

  it("returns the photo failure, the refueling stays saved", async () => {
    const failed: SaveOutcome = { status: "failed", message: "Foto nicht hochgeladen" };
    applyPhoto.mockResolvedValue(failed);
    const save = jest.fn().mockResolvedValue({ status: "saved" });
    await expect(withReceipt(save, steps)(input)).resolves.toBe(failed);
  });

  it("uploads the photo also when the row exists but differs, and keeps that message", async () => {
    const differs: SaveOutcome = { status: "differs", message: "Schon gespeichert" };
    const save = jest.fn().mockResolvedValue(differs);
    await expect(withReceipt(save, steps)(input)).resolves.toBe(differs);
    expect(applyPhoto).toHaveBeenCalledTimes(1);
  });

  it("shows the photo failure instead of the differs message, so the retry is offered", async () => {
    const failed: SaveOutcome = { status: "failed", message: "Foto nicht hochgeladen" };
    applyPhoto.mockResolvedValue(failed);
    const save = jest.fn().mockResolvedValue({ status: "differs", message: "x" });
    await expect(withReceipt(save, steps)(input)).resolves.toBe(failed);
  });
});
