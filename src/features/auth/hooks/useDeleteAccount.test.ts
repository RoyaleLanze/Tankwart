import { act, renderHook } from "@testing-library/react-native";

import { signOut } from "../api/authApi";
import { deleteAccount, DeleteAccountError } from "../api/deleteAccountApi";
import { useDeleteAccount } from "./useDeleteAccount";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));
jest.mock("../api/authApi", () => ({ signOut: jest.fn() }));
jest.mock("../api/deleteAccountApi", () => ({
  ...jest.requireActual("../api/deleteAccountApi"),
  deleteAccount: jest.fn(),
}));

const mockDeleteAccount = jest.mocked(deleteAccount);
const mockSignOut = jest.mocked(signOut);

beforeEach(() => jest.resetAllMocks());

async function setup() {
  const hook = await renderHook(() => useDeleteAccount());
  await act(async () => hook.result.current.open());
  return hook;
}

describe("useDeleteAccount", () => {
  it("opens the dialog without deleting", async () => {
    const hook = await setup();

    expect(hook.result.current.dialogProps.visible).toBe(true);
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it("deletes the account and then signs out", async () => {
    mockDeleteAccount.mockResolvedValueOnce();
    mockSignOut.mockResolvedValueOnce();
    const hook = await setup();

    await act(async () => hook.result.current.dialogProps.onConfirm());

    expect(mockDeleteAccount).toHaveBeenCalledTimes(1);
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(hook.result.current.dialogProps.error).toBeUndefined();
    expect(hook.result.current.dialogProps.isDeleting).toBe(false);
  });

  it("treats unauthorized as success: the user is deleted already, so it signs out", async () => {
    mockDeleteAccount.mockRejectedValueOnce(new DeleteAccountError("unauthorized"));
    mockSignOut.mockResolvedValueOnce();
    const hook = await setup();

    await act(async () => hook.result.current.dialogProps.onConfirm());

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(hook.result.current.dialogProps.error).toBeUndefined();
    expect(hook.result.current.dialogProps.isDeleting).toBe(false);
  });

  it("keeps the dialog open with the error and does not sign out if deleting fails", async () => {
    mockDeleteAccount.mockRejectedValueOnce(new DeleteAccountError("network"));
    const hook = await setup();

    await act(async () => hook.result.current.dialogProps.onConfirm());

    expect(mockSignOut).not.toHaveBeenCalled();
    expect(hook.result.current.dialogProps.visible).toBe(true);
    expect(hook.result.current.dialogProps.error).toMatch(/Keine Verbindung/);
  });

  it("shows the error of a rejection that is not a DeleteAccountError as unknown", async () => {
    mockDeleteAccount.mockRejectedValueOnce(new Error("boom"));
    const hook = await setup();

    await act(async () => hook.result.current.dialogProps.onConfirm());

    expect(hook.result.current.dialogProps.error).toMatch(/nichts gelöscht/);
  });

  it("reports a failed sign-out after the deletion", async () => {
    mockDeleteAccount.mockResolvedValueOnce();
    mockSignOut.mockRejectedValueOnce(new Error("boom"));
    const hook = await setup();

    await act(async () => hook.result.current.dialogProps.onConfirm());

    expect(hook.result.current.dialogProps.error).toBeTruthy();
    expect(hook.result.current.dialogProps.isDeleting).toBe(false);
  });

  it("drops an old error when the dialog is closed", async () => {
    mockDeleteAccount.mockRejectedValueOnce(new DeleteAccountError("deleteFailed"));
    const hook = await setup();
    await act(async () => hook.result.current.dialogProps.onConfirm());

    await act(async () => hook.result.current.dialogProps.onDismiss());

    expect(hook.result.current.dialogProps.visible).toBe(false);
    expect(hook.result.current.dialogProps.error).toBeUndefined();
  });
});
