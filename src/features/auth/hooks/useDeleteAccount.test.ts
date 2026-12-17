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

type Outcome = "success" | "signOutFails" | Error;

/** Mocks what the API calls do, renders the hook and opens the dialog. */
async function setup(outcome: Outcome = "success") {
  if (outcome instanceof Error) mockDeleteAccount.mockRejectedValueOnce(outcome);
  else mockDeleteAccount.mockResolvedValueOnce();
  if (outcome === "signOutFails") mockSignOut.mockRejectedValueOnce(new Error("boom"));
  else mockSignOut.mockResolvedValueOnce();
  const hook = await renderHook(() => useDeleteAccount());
  await act(async () => hook.result.current.open());
  return hook;
}

async function confirm(hook: Awaited<ReturnType<typeof setup>>) {
  await act(async () => hook.result.current.dialogProps.onConfirm());
}

describe("useDeleteAccount", () => {
  it("opens the dialog without deleting", async () => {
    const hook = await setup();

    expect(hook.result.current.dialogProps.visible).toBe(true);
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it("deletes the account and then signs out", async () => {
    const hook = await setup();

    await confirm(hook);

    expect(mockDeleteAccount).toHaveBeenCalledTimes(1);
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(hook.result.current.dialogProps.error).toBeUndefined();
  });

  it("keeps isDeleting after success, so the button does not flash active before the redirect", async () => {
    const hook = await setup();

    await confirm(hook);

    expect(hook.result.current.dialogProps.isDeleting).toBe(true);
  });

  it("treats alreadyDeleted as success: the user is gone already, so it signs out", async () => {
    const hook = await setup(new DeleteAccountError("alreadyDeleted"));

    await confirm(hook);

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(hook.result.current.dialogProps.error).toBeUndefined();
  });

  it("shows unauthorized as an error and does not sign out: the account still exists", async () => {
    const hook = await setup(new DeleteAccountError("unauthorized"));

    await confirm(hook);

    expect(mockSignOut).not.toHaveBeenCalled();
    expect(hook.result.current.dialogProps.visible).toBe(true);
    expect(hook.result.current.dialogProps.error).toMatch(/Sitzung abgelaufen/);
  });

  it("keeps the dialog open with the error and does not sign out if deleting fails", async () => {
    const hook = await setup(new DeleteAccountError("network"));

    await confirm(hook);

    expect(mockSignOut).not.toHaveBeenCalled();
    expect(hook.result.current.dialogProps.visible).toBe(true);
    expect(hook.result.current.dialogProps.error).toMatch(/Keine Verbindung/);
  });

  it("shows the error of a rejection that is not a DeleteAccountError as unknown", async () => {
    const hook = await setup(new Error("boom"));

    await confirm(hook);

    expect(hook.result.current.dialogProps.error).toMatch(/Versuche es später erneut/);
  });

  it("reports a failed sign-out after the deletion", async () => {
    const hook = await setup("signOutFails");

    await confirm(hook);

    expect(hook.result.current.dialogProps.error).toMatch(/Konto ist gelöscht, aber das Abmelden/);
    expect(hook.result.current.dialogProps.isDeleting).toBe(false);
  });

  it("ignores a second confirm while the deletion is running", async () => {
    const hook = await setup();

    await act(async () => {
      hook.result.current.dialogProps.onConfirm();
      hook.result.current.dialogProps.onConfirm();
    });

    expect(mockDeleteAccount).toHaveBeenCalledTimes(1);
  });

  it("drops an old error when the dialog is closed", async () => {
    const hook = await setup(new DeleteAccountError("deleteFailed"));
    await confirm(hook);

    await act(async () => hook.result.current.dialogProps.onDismiss());

    expect(hook.result.current.dialogProps.visible).toBe(false);
    expect(hook.result.current.dialogProps.error).toBeUndefined();
  });
});
