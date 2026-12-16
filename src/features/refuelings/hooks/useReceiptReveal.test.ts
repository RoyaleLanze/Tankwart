import { act, renderHook } from "@testing-library/react-native";
import type { LayoutChangeEvent } from "react-native";

import type { ReceiptFieldModel } from "@/features/refuelings/types";

import { useReceiptReveal } from "./useReceiptReveal";

const event = {} as LayoutChangeEvent;

function setup(isOffline = false, onUndoRemove?: () => void) {
  const onTake = jest.fn();
  const receipt = { onTake, onUndoRemove, isOffline } as unknown as ReceiptFieldModel;
  // Reports growth whenever the target is active, like the real handler for a growing block.
  const onTargetLayoutFor = jest.fn((_id: string, active: boolean) => active);
  return { receipt, onTake, onTargetLayoutFor };
}

describe("useReceiptReveal", () => {
  it("is inactive until the user took a photo", async () => {
    const { receipt, onTargetLayoutFor } = setup();
    const { result } = await renderHook(() => useReceiptReveal(receipt, onTargetLayoutFor));

    result.current.onLayout(event);

    expect(onTargetLayoutFor).toHaveBeenLastCalledWith("receipt", false, event);
  });

  it("arms on take, forwards the tap and is consumed by the first growth", async () => {
    const { receipt, onTake, onTargetLayoutFor } = setup();
    const { result } = await renderHook(() => useReceiptReveal(receipt, onTargetLayoutFor));

    await act(async () => result.current.onTake());
    expect(onTake).toHaveBeenCalledTimes(1);

    await act(async () => result.current.onLayout(event));
    expect(onTargetLayoutFor).toHaveBeenLastCalledWith("receipt", true, event);

    await act(async () => result.current.onLayout(event));
    expect(onTargetLayoutFor).toHaveBeenLastCalledWith("receipt", false, event);
  });

  it("stays armed while the block does not grow", async () => {
    const { receipt, onTargetLayoutFor } = setup();
    onTargetLayoutFor.mockReturnValueOnce(false);
    const { result } = await renderHook(() => useReceiptReveal(receipt, onTargetLayoutFor));
    await act(async () => result.current.onTake());

    await act(async () => result.current.onLayout(event));
    await act(async () => result.current.onLayout(event));

    expect(onTargetLayoutFor).toHaveBeenLastCalledWith("receipt", true, event);
  });

  it("is inactive while offline", async () => {
    const { receipt, onTargetLayoutFor } = setup(true);
    const { result } = await renderHook(() => useReceiptReveal(receipt, onTargetLayoutFor));
    await act(async () => result.current.onTake());

    result.current.onLayout(event);

    expect(onTargetLayoutFor).toHaveBeenLastCalledWith("receipt", false, event);
  });

  it("arms on undo remove, forwards the tap and is consumed by the first growth", async () => {
    const onUndoRemove = jest.fn();
    const { receipt, onTargetLayoutFor } = setup(false, onUndoRemove);
    const { result } = await renderHook(() => useReceiptReveal(receipt, onTargetLayoutFor));

    await act(async () => result.current.onUndoRemove?.());
    expect(onUndoRemove).toHaveBeenCalledTimes(1);

    await act(async () => result.current.onLayout(event));
    expect(onTargetLayoutFor).toHaveBeenLastCalledWith("receipt", true, event);

    await act(async () => result.current.onLayout(event));
    expect(onTargetLayoutFor).toHaveBeenLastCalledWith("receipt", false, event);
  });

  it("keeps onUndoRemove undefined when the receipt has none", async () => {
    const { receipt, onTargetLayoutFor } = setup();
    const { result } = await renderHook(() => useReceiptReveal(receipt, onTargetLayoutFor));

    expect(result.current.onUndoRemove).toBeUndefined();
  });
});
