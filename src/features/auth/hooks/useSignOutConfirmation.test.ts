import { act, renderHook } from "@testing-library/react-native";

import { useSignOutConfirmation } from "./useSignOutConfirmation";

async function setup() {
  const signOut = jest.fn();
  const hook = await renderHook(() => useSignOutConfirmation(signOut));
  return { signOut, hook };
}

describe("useSignOutConfirmation", () => {
  it("opens the dialog without signing out", async () => {
    const { signOut, hook } = await setup();

    await act(async () => hook.result.current.requestSignOut());

    expect(hook.result.current.dialogProps.visible).toBe(true);
    expect(signOut).not.toHaveBeenCalled();
  });

  it("signs out once and closes, even if confirm is tapped twice", async () => {
    const { signOut, hook } = await setup();

    await act(async () => hook.result.current.requestSignOut());
    await act(async () => {
      hook.result.current.dialogProps.onConfirm();
      hook.result.current.dialogProps.onConfirm();
    });

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(hook.result.current.dialogProps.visible).toBe(false);
  });

  it("only closes on cancel", async () => {
    const { signOut, hook } = await setup();

    await act(async () => hook.result.current.requestSignOut());
    await act(async () => hook.result.current.dialogProps.onDismiss());

    expect(hook.result.current.dialogProps.visible).toBe(false);
    expect(signOut).not.toHaveBeenCalled();
  });

  it("asks again for a later sign-out attempt", async () => {
    const { signOut, hook } = await setup();

    await act(async () => hook.result.current.requestSignOut());
    await act(async () => hook.result.current.dialogProps.onConfirm());
    await act(async () => hook.result.current.requestSignOut());
    await act(async () => hook.result.current.dialogProps.onConfirm());

    expect(signOut).toHaveBeenCalledTimes(2);
  });
});
