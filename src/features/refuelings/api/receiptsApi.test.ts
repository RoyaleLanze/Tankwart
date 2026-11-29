import { ReceiptError } from "../logic/receiptError";
import {
  getReceiptPath,
  getReceiptUrl,
  listReceiptPaths,
  removeReceipt,
  removeReceiptObjects,
  uploadReceipt,
} from "./receiptsApi";

type Result = { data: unknown; error: unknown };

// Records every call of the Supabase stand-in in order, so the tests can check the sequence.
const mockLog: string[] = [];
const mockUpload = jest.fn();
const mockRemove = jest.fn();
const mockSignedUrl = jest.fn();
const mockRowUpdate = jest.fn();
let mockRowResult: Result = { data: null, error: null };

jest.mock("@/lib/supabase", () => {
  const builder: Record<string, unknown> = {
    then: (resolve: (value: unknown) => unknown) => resolve(mockRowResult),
  };
  for (const method of ["from", "select", "update", "eq", "not", "single", "maybeSingle"]) {
    builder[method] = (...args: unknown[]) => {
      if (method === "update") mockRowUpdate(...args);
      mockLog.push(`db.${method}`);
      return builder;
    };
  }
  return {
    supabase: {
      ...builder,
      auth: {
        getSession: () =>
          Promise.resolve({ data: { session: { user: { id: "u1" } } }, error: null }),
      },
      storage: {
        from: (bucket: string) => ({
          upload: (...args: unknown[]) => (
            mockLog.push(`storage.upload ${bucket}`),
            mockUpload(...args)
          ),
          remove: (...args: unknown[]) => (mockLog.push("storage.remove"), mockRemove(...args)),
          createSignedUrl: (...args: unknown[]) => mockSignedUrl(...args),
        }),
      },
    },
  };
});

const bytes = new ArrayBuffer(4);
const codeOf = async (promise: Promise<unknown>) => {
  const error = await promise.then(
    () => null,
    (thrown: unknown) => thrown,
  );
  expect(error).toBeInstanceOf(ReceiptError);
  return (error as ReceiptError).code;
};

beforeEach(() => {
  mockLog.length = 0;
  jest.resetAllMocks();
  mockRowResult = { data: { id: "r1" }, error: null };
  mockUpload.mockResolvedValue({ data: {}, error: null });
  mockRemove.mockResolvedValue({ data: [], error: null });
  global.fetch = jest.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(bytes) });
});

describe("uploadReceipt", () => {
  it("uploads image/jpeg with upsert to <uid>/<id>.jpg, then stores the path on the row", async () => {
    const path = await uploadReceipt("r1", "file:///photo.jpg");
    expect(path).toBe("u1/r1.jpg");
    expect(global.fetch).toHaveBeenCalledWith("file:///photo.jpg");
    expect(mockUpload).toHaveBeenCalledWith("u1/r1.jpg", bytes, {
      contentType: "image/jpeg",
      upsert: true,
    });
    expect(mockRowUpdate).toHaveBeenCalledWith({ receipt_path: "u1/r1.jpg" });
    expect(mockLog.indexOf("storage.upload receipts")).toBeLessThan(mockLog.indexOf("db.update"));
  });

  it("does not touch the row when the upload fails, and maps 413 to receiptTooLarge", async () => {
    mockUpload.mockResolvedValue({ data: null, error: { status: 413, statusCode: "413" } });
    expect(await codeOf(uploadReceipt("r1", "file:///photo.jpg"))).toBe("receiptTooLarge");
    expect(mockRowUpdate).not.toHaveBeenCalled();
  });

  it("maps a timeout to the network code", async () => {
    mockUpload.mockResolvedValue({
      data: null,
      error: Object.assign(new Error("t"), { name: "AbortError" }),
    });
    expect(await codeOf(uploadReceipt("r1", "file:///photo.jpg"))).toBe("network");
  });

  it("fails with rejected, not network, when the local file cannot be read", async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError("no such file"));
    expect(await codeOf(uploadReceipt("r1", "file:///gone.jpg"))).toBe("rejected");
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("reports a refueling that is gone after the upload as rejected", async () => {
    mockRowResult = { data: null, error: { code: "PGRST116", message: "no row" } };
    expect(await codeOf(uploadReceipt("r1", "file:///photo.jpg"))).toBe("rejected");
  });
});

describe("removeReceipt", () => {
  it("deletes the object first, then clears the path", async () => {
    await removeReceipt("r1");
    expect(mockRemove).toHaveBeenCalledWith(["u1/r1.jpg"]);
    expect(mockRowUpdate).toHaveBeenCalledWith({ receipt_path: null });
    expect(mockLog.indexOf("storage.remove")).toBeLessThan(mockLog.indexOf("db.update"));
  });

  it("keeps the path when the object delete fails", async () => {
    mockRemove.mockResolvedValue({ data: null, error: new TypeError("Network request failed") });
    expect(await codeOf(removeReceipt("r1"))).toBe("network");
    expect(mockRowUpdate).not.toHaveBeenCalled();
  });
});

describe("getReceiptUrl", () => {
  it("asks for a link that expires after the short TTL", async () => {
    mockSignedUrl.mockResolvedValue({ data: { signedUrl: "https://x/y" }, error: null });
    expect(await getReceiptUrl("u1/r1.jpg")).toBe("https://x/y");
    expect(mockSignedUrl).toHaveBeenCalledWith("u1/r1.jpg", 60);
  });

  it("turns a missing object into receiptNotFound instead of crashing", async () => {
    mockSignedUrl.mockResolvedValue({
      data: null,
      error: { status: 400, statusCode: "404", message: "Object not found" },
    });
    expect(await codeOf(getReceiptUrl("u1/r1.jpg"))).toBe("receiptNotFound");
  });
});

describe("helpers for deleting", () => {
  it("removeReceiptObjects removes all paths in one call and skips an empty list", async () => {
    await removeReceiptObjects([]);
    expect(mockRemove).not.toHaveBeenCalled();
    await removeReceiptObjects(["a", "b"]);
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledWith(["a", "b"]);
  });

  it("removeReceiptObjects throws the original error", async () => {
    const error = new Error("boom");
    mockRemove.mockResolvedValue({ data: null, error });
    await expect(removeReceiptObjects(["a"])).rejects.toBe(error);
  });

  it("listReceiptPaths returns only the paths that are set", async () => {
    mockRowResult = { data: [{ receipt_path: "u1/a.jpg" }, { receipt_path: null }], error: null };
    expect(await listReceiptPaths("v1")).toEqual(["u1/a.jpg"]);
  });

  it("getReceiptPath is null for no photo or a missing row", async () => {
    mockRowResult = { data: { receipt_path: "u1/a.jpg" }, error: null };
    expect(await getReceiptPath("r1")).toBe("u1/a.jpg");
    mockRowResult = { data: { receipt_path: null }, error: null };
    expect(await getReceiptPath("r1")).toBeNull();
    mockRowResult = { data: null, error: null };
    expect(await getReceiptPath("r1")).toBeNull();
  });
});
