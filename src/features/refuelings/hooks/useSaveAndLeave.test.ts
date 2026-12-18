import { postNotice } from "./noticeSlot";
import { useLeaveScreen } from "./useLeaveScreen";
import { useSaveAndLeave } from "./useSaveAndLeave";

// The hooks are plain functions here, so useSaveAndLeave can be called without rendering.
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: () => "user-a" }));
jest.mock("./noticeSlot", () => ({ postNotice: jest.fn() }));
jest.mock("./useLeaveScreen", () => ({ useLeaveScreen: jest.fn() }));

const mockPost = jest.mocked(postNotice);
const mockUseLeaveScreen = jest.mocked(useLeaveScreen);

/** Order of what happened, so a notice posted after navigating shows up as a wrong order. */
let events: string[];
let isFocused: boolean;

beforeEach(() => {
  events = [];
  isFocused = true;
  mockPost.mockImplementation(() => void events.push("post"));
  // Like the real leave: nothing happens without the focus, else beforeLeaving, then navigate.
  mockUseLeaveScreen.mockReturnValue((beforeLeaving?: () => void) => {
    if (!isFocused) return;
    beforeLeaving?.();
    events.push("navigate");
  });
});

describe("useSaveAndLeave", () => {
  it("does nothing when the save leaves the form open", async () => {
    const saveAndLeave = useSaveAndLeave(async () => null, false);
    await saveAndLeave();
    expect(events).toEqual([]);
  });

  it("posts the notice before it leaves, for the user the form was rendered for", async () => {
    const saveAndLeave = useSaveAndLeave(async () => "saved" as const, false);
    await saveAndLeave();
    expect(events).toEqual(["post", "navigate"]);
    expect(mockPost).toHaveBeenCalledWith("user-a", "saved");
  });

  it("says it was queued when it was saved offline", async () => {
    const saveAndLeave = useSaveAndLeave(async () => "queued" as const, false);
    await saveAndLeave();
    expect(mockPost).toHaveBeenCalledWith("user-a", "queued");
  });

  it("leaves no notice behind when the screen does not close", async () => {
    isFocused = false;
    const saveAndLeave = useSaveAndLeave(async () => "saved" as const, false);
    await saveAndLeave();
    expect(events).toEqual([]);
  });

  it("hands the busy state and the target to the leave hook", () => {
    useSaveAndLeave(async () => "saved" as const, true, "/history");
    expect(mockUseLeaveScreen).toHaveBeenCalledWith(true, "/history");
  });
});
