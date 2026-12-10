import { StorageApiError } from "@supabase/supabase-js";

import { ReceiptError } from "../logic/receiptError";
import { getReceiptUrl, removeReceipt, removeReceiptObjects, uploadReceipt } from "./receiptsApi";

// supabase-js reports a timeout or failed fetch as a plain error without status, statusCode or code.
function requestTimeout(): Error {
  return Object.assign(new Error("Request timed out"), { name: "StorageUnknownError" });
}

// The native module is not available in Jest; the stand-in returns the URI of the clean copy.
const CLEAN = "file:///clean.jpg";
const mockReencode = jest.fn();
jest.mock("./receiptImage", () => ({
  reencodeReceiptImage: (...args: unknown[]) => mockReencode(...args),
}));

const mockDelete = jest.fn();
jest.mock("./localFiles", () => ({
  deleteLocalFile: (...args: unknown[]) => mockDelete(...args),
}));

type Result = { data: unknown; error: unknown };

// Records every call of the Supabase stand-in in order, so the tests can check the sequence.
const mockLog: string[] = [];
const mockUpload = jest.fn();
const mockRemove = jest.fn();
const mockSignedUrl = jest.fn();
const mockRowUpdate = jest.fn();
const mockEq = jest.fn();
let mockRowResult: Result = { data: null, error: null };
let mockSession: Result = { data: null, error: null };

jest.mock("@/lib/supabase", () => {
  const builder: Record<string, unknown> = {
    then: (resolve: (value: unknown) => unknown) => resolve(mockRowResult),
  };
  for (const method of ["from", "select", "update", "eq", "single"]) {
    builder[method] = (...args: unknown[]) => {
      if (method === "update") mockRowUpdate(...args);
      if (method === "eq") mockEq(...args);
      mockLog.push(`db.${method}`);
      return builder;
    };
  }
  const bucket = (name: string) => ({
    upload: (...args: unknown[]) => {
      mockLog.push(`storage.upload ${name}`);
      return mockUpload(...args);
    },
    remove: (...args: unknown[]) => {
      mockLog.push("storage.remove");
      return mockRemove(...args);
    },
    createSignedUrl: (...args: unknown[]) => mockSignedUrl(...args),
  });
  return {
    supabase: Object.assign(builder, {
      auth: { getSession: () => Promise.resolve(mockSession) },
      storage: { from: bucket },
    }),
  };
});

const bytes = new ArrayBuffer(4);
const PHOTO = "file:///photo.jpg";
const signedIn: Result = { data: { session: { user: { id: "u1" } } }, error: null };

async function codeOf(promise: Promise<unknown>) {
  const error = await promise.then(
    () => null,
    (thrown: unknown) => thrown,
  );
  expect(error).toBeInstanceOf(ReceiptError);
  return (error as ReceiptError).code;
}

let fetchSpy: jest.SpyInstance;

function expectNothingSent() {
  expect(fetchSpy).not.toHaveBeenCalled();
  expect(mockUpload).not.toHaveBeenCalled();
  expect(mockRemove).not.toHaveBeenCalled();
  expect(mockRowUpdate).not.toHaveBeenCalled();
}

beforeEach(() => {
  mockLog.length = 0;
  jest.resetAllMocks();
  mockSession = signedIn;
  mockRowResult = { data: { id: "r1" }, error: null };
  mockUpload.mockResolvedValue({ data: {}, error: null });
  mockRemove.mockResolvedValue({ data: [], error: null });
  mockReencode.mockResolvedValue(CLEAN);
  fetchSpy = jest
    .spyOn(global, "fetch")
    .mockImplementation(() => Promise.resolve(new Response(bytes)));
});

afterEach(() => {
  fetchSpy.mockRestore();
});

describe("uploadReceipt", () => {
  it("uploads image/jpeg with upsert to <uid>/<id>.jpg, then stores the path on the row", async () => {
    const path = await uploadReceipt("r1", PHOTO);
    expect(path).toBe("u1/r1.jpg");
    expect(mockReencode).toHaveBeenCalledWith(PHOTO);
    // Only the re-encoded copy is read and uploaded, never the original.
    expect(fetchSpy).toHaveBeenNthCalledWith(1, CLEAN);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(mockUpload).toHaveBeenCalledWith("u1/r1.jpg", bytes, {
      contentType: "image/jpeg",
      upsert: true,
    });
    expect(mockRowUpdate).toHaveBeenCalledWith({ receipt_path: "u1/r1.jpg" });
    expect(mockEq).toHaveBeenCalledWith("id", "r1");
    expect(mockLog).toEqual([
      "storage.upload receipts",
      "db.from",
      "db.update",
      "db.eq",
      "db.select",
      "db.single",
    ]);
  });

  it("deletes the re-encoded copy after reading it and the original after the upload", async () => {
    await uploadReceipt("r1", PHOTO);
    expect(mockDelete).toHaveBeenCalledWith(CLEAN);
    expect(mockDelete).toHaveBeenLastCalledWith(PHOTO);
  });

  it("keeps the original after a failed upload (retry), but deletes the copy", async () => {
    mockUpload.mockResolvedValue({ data: null, error: new StorageApiError("boom", 500, "500") });
    await codeOf(uploadReceipt("r1", PHOTO));
    expect(mockDelete).toHaveBeenCalledWith(CLEAN);
    expect(mockDelete).not.toHaveBeenCalledWith(PHOTO);
  });

  it("does not touch the row when the upload fails, and maps 413 to receiptTooLarge", async () => {
    mockUpload.mockResolvedValue({ data: null, error: new StorageApiError("too big", 413, "413") });
    expect(await codeOf(uploadReceipt("r1", PHOTO))).toBe("receiptTooLarge");
    expect(mockRowUpdate).not.toHaveBeenCalled();
  });

  it("maps a timeout to the network code", async () => {
    const timeout = requestTimeout();
    mockUpload.mockResolvedValue({ data: null, error: timeout });
    expect(await codeOf(uploadReceipt("r1", PHOTO))).toBe("network");
  });

  it("fails with rejected when the photo cannot be re-encoded, and uploads nothing", async () => {
    mockReencode.mockRejectedValue(new Error("decode failed"));
    expect(await codeOf(uploadReceipt("r1", PHOTO))).toBe("rejected");
    expectNothingSent();
  });

  it("reads only file:// URIs and never fetches anything else", async () => {
    for (const uri of ["https://example.com/a.jpg", "content://media/1", "//host/a.jpg", ""]) {
      expect(await codeOf(uploadReceipt("r1", uri))).toBe("rejected");
    }
    expect(mockReencode).not.toHaveBeenCalled();
    expectNothingSent();
  });

  it("fails with rejected, not network, when the local file cannot be read", async () => {
    fetchSpy.mockRejectedValue(new TypeError("no such file"));
    expect(await codeOf(uploadReceipt("r1", "file:///gone.jpg"))).toBe("rejected");
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("rejects an empty file without uploading, and does not look at response.ok", async () => {
    fetchSpy.mockResolvedValue(new Response(new ArrayBuffer(0), { status: 404 }));
    expect(await codeOf(uploadReceipt("r1", PHOTO))).toBe("rejected");
    expect(mockUpload).not.toHaveBeenCalled();

    // A non-empty file with ok: false (platform dependent for file://) is still uploaded.
    fetchSpy.mockResolvedValue(new Response(bytes, { status: 404 }));
    await expect(uploadReceipt("r1", PHOTO)).resolves.toBe("u1/r1.jpg");
  });

  it("reports a refueling that is gone after the upload as rejected", async () => {
    mockRowResult = { data: null, error: { code: "PGRST116", message: "no row" } };
    expect(await codeOf(uploadReceipt("r1", PHOTO))).toBe("rejected");
  });

  it("keeps the object when storing the path fails with a network error; the retry uses the same path", async () => {
    mockRowResult = { data: null, error: new TypeError("Network request failed") };
    expect(await codeOf(uploadReceipt("r1", PHOTO))).toBe("network");
    expect(mockRemove).not.toHaveBeenCalled();

    mockRowResult = { data: { id: "r1" }, error: null };
    await expect(uploadReceipt("r1", PHOTO)).resolves.toBe("u1/r1.jpg");
    expect(mockUpload).toHaveBeenCalledTimes(2);
    expect(mockUpload).toHaveBeenLastCalledWith("u1/r1.jpg", bytes, {
      contentType: "image/jpeg",
      upsert: true,
    });
  });
});

describe("without a usable session", () => {
  const sessionError = { name: "AuthSessionMissingError", message: "x", status: 400 };

  it.each([
    ["no session", { data: { session: null }, error: null }, "rejected"],
    ["a getSession error", { data: { session: null }, error: sessionError }, "rejected"],
    ["a network error from getSession", { data: null, error: new TypeError("offline") }, "network"],
  ] as const)(
    "upload and remove fail with the right code for %s and send nothing",
    async (_, session, code) => {
      mockSession = session;
      expect(await codeOf(uploadReceipt("r1", PHOTO))).toBe(code);
      expect(await codeOf(removeReceipt("r1"))).toBe(code);
      expectNothingSent();
    },
  );
});

describe("removeReceipt", () => {
  it("deletes the object first, then clears the path of that refueling", async () => {
    await removeReceipt("r1");
    expect(mockRemove).toHaveBeenCalledWith(["u1/r1.jpg"]);
    expect(mockRowUpdate).toHaveBeenCalledWith({ receipt_path: null });
    expect(mockEq).toHaveBeenCalledWith("id", "r1");
    expect(mockLog).toEqual([
      "storage.remove",
      "db.from",
      "db.update",
      "db.eq",
      "db.select",
      "db.single",
    ]);
  });

  it("keeps the path when the object delete fails", async () => {
    mockRemove.mockResolvedValue({ data: null, error: new TypeError("Network request failed") });
    expect(await codeOf(removeReceipt("r1"))).toBe("network");
    expect(mockRowUpdate).not.toHaveBeenCalled();
  });

  it("clears the path without an error when the object is already gone", async () => {
    // Storage answers a remove of a missing name with an empty list, not an error.
    mockRemove.mockResolvedValue({ data: [], error: null });
    await expect(removeReceipt("r1")).resolves.toBeUndefined();
    expect(mockRowUpdate).toHaveBeenCalledWith({ receipt_path: null });
  });

  it.each([
    ["a rule violation", { code: "23514", message: "check" }, "rejected"],
    ["a refueling that is gone", { code: "PGRST116", message: "no row" }, "rejected"],
    ["a network error", new TypeError("Network request failed"), "network"],
  ] as const)(
    "reports %s while clearing the path with its own code, not wrapped twice",
    async (_, error, code) => {
      mockRowResult = { data: null, error };
      const thrown = await removeReceipt("r1").catch((e: unknown) => e);
      expect(thrown).toBeInstanceOf(ReceiptError);
      expect((thrown as ReceiptError).code).toBe(code);
      expect((thrown as ReceiptError).cause).toBe(error);
    },
  );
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

  it.each([
    ["a policy refusal (403 in the body)", new StorageApiError("denied", 400, "403"), "rejected"],
    ["a policy refusal (403 as status)", new StorageApiError("denied", 403, "403"), "rejected"],
    ["a server error (500)", new StorageApiError("boom", 500, "500"), "network"],
    ["a bad gateway (502)", new StorageApiError("gateway", 502, "502"), "network"],
    ["a timeout", requestTimeout(), "network"],
  ] as const)(
    "turns %s into a ReceiptError with the right code and the cause",
    async (_, error, code) => {
      mockSignedUrl.mockResolvedValue({ data: null, error });
      const thrown = await getReceiptUrl("u1/r1.jpg").catch((e: unknown) => e);
      expect(thrown).toBeInstanceOf(ReceiptError);
      expect((thrown as ReceiptError).code).toBe(code);
      expect((thrown as ReceiptError).cause).toBe(error);
    },
  );
});

describe("removeReceiptObjects", () => {
  it("removes the names of all refuelings in one call and skips an empty list", async () => {
    await removeReceiptObjects([]);
    expect(mockRemove).not.toHaveBeenCalled();
    await removeReceiptObjects(["a", "b"]);
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledWith(["u1/a.jpg", "u1/b.jpg"]);
  });

  it("throws the original Storage error", async () => {
    const error = new Error("boom");
    mockRemove.mockResolvedValue({ data: null, error });
    await expect(removeReceiptObjects(["a"])).rejects.toBe(error);
  });

  it("removes a photo whose path was never stored (upload ok, path update failed)", async () => {
    mockRowResult = { data: null, error: new TypeError("Network request failed") };
    await expect(uploadReceipt("r1", PHOTO)).rejects.toBeInstanceOf(ReceiptError);
    await removeReceiptObjects(["r1"]);
    expect(mockRemove).toHaveBeenCalledWith(["u1/r1.jpg"]);
  });
});
