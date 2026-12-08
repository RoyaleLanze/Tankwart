import { renderHook } from "@testing-library/react-native";

import { useClearSaveErrorOnChange } from "./useClearSaveErrorOnChange";

describe("useClearSaveErrorOnChange", () => {
  it("clears the root error when the trigger changes, not on a re-render with the same one", async () => {
    const clearErrors = jest.fn();
    const hook = await renderHook(
      (trigger: string) => useClearSaveErrorOnChange(clearErrors, trigger),
      { initialProps: "photo" },
    );
    clearErrors.mockClear();

    await hook.rerender("photo");
    expect(clearErrors).not.toHaveBeenCalled();

    await hook.rerender("no-photo");
    expect(clearErrors).toHaveBeenCalledTimes(1);
    expect(clearErrors).toHaveBeenCalledWith("root");
  });
});
