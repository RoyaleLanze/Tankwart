import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

import { deleteAccount, DeleteAccountError } from "./deleteAccountApi";

jest.mock("@/lib/supabase", () => ({ supabase: { functions: { invoke: jest.fn() } } }));

const invoke = jest.mocked(supabase.functions.invoke);

function failWith(error: unknown) {
  invoke.mockResolvedValueOnce({ data: null, error });
}

function httpError(status: number, body: string) {
  return new FunctionsHttpError(new Response(body, { status }));
}

async function codeOf(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(DeleteAccountError);
  return (error as DeleteAccountError).code;
}

beforeEach(() => jest.resetAllMocks());

describe("deleteAccount", () => {
  it("calls the function without a body", async () => {
    invoke.mockResolvedValueOnce({ data: { deleted: true }, error: null });
    await expect(deleteAccount()).resolves.toBeUndefined();
    expect(invoke).toHaveBeenCalledWith("delete-account");
  });

  it("reads the code from the error body", async () => {
    failWith(httpError(500, JSON.stringify({ error: "delete_failed" })));
    expect(await codeOf(deleteAccount())).toBe("deleteFailed");
  });

  it("reads already_deleted from a 410", async () => {
    failWith(httpError(410, JSON.stringify({ error: "already_deleted" })));
    expect(await codeOf(deleteAccount())).toBe("alreadyDeleted");
  });

  it.each([401, 502])("reports status %i without our code as unknown", async (status) => {
    failWith(httpError(status, "<html>Gateway</html>"));
    expect(await codeOf(deleteAccount())).toBe("unknown");
  });

  it("reports a request that did not arrive as network", async () => {
    failWith(new FunctionsFetchError(new TypeError("Network request failed")));
    expect(await codeOf(deleteAccount())).toBe("network");
  });

  it("reports a thrown error as network", async () => {
    invoke.mockRejectedValueOnce(new TypeError("Network request failed"));
    expect(await codeOf(deleteAccount())).toBe("network");
  });

  it("reports other function errors as unknown", async () => {
    failWith(new FunctionsRelayError(new Response()));
    expect(await codeOf(deleteAccount())).toBe("unknown");
  });
});
