import { postNotice } from "./noticeSlot";
import { useDiscardAndLeave } from "./useDiscardAndLeave";
import { useLeaveScreen } from "./useLeaveScreen";

// The hooks are plain functions here, so useDiscardAndLeave can be called without rendering.
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: () => "user-a" }));
jest.mock("./noticeSlot", () => ({ postNotice: jest.fn() }));
jest.mock("./useLeaveScreen", () => ({ useLeaveScreen: jest.fn() }));

let events: string[];
let isFocused: boolean;
const discard = (id: string) => void events.push(`discard ${id}`);

beforeEach(() => {
  events = [];
  isFocused = true;
  jest.mocked(postNotice).mockImplementation(() => void events.push("post"));
  // Like the real leave: nothing happens without the focus, else beforeLeaving, then navigate.
  jest.mocked(useLeaveScreen).mockReturnValue((beforeLeaving?: () => void) => {
    if (!isFocused) return;
    beforeLeaving?.();
    events.push("navigate");
  });
});

describe("useDiscardAndLeave", () => {
  it("leaves with the notice for the rendered user, then discards", () => {
    useDiscardAndLeave(discard)("r1");
    expect(events).toEqual(["post", "navigate", "discard r1"]);
    expect(postNotice).toHaveBeenCalledWith("user-a", "discarded");
  });

  it("still discards when the screen does not close, but posts nothing", () => {
    isFocused = false;
    useDiscardAndLeave(discard)("r1");
    expect(events).toEqual(["discard r1"]);
  });

  it("never blocks going back", () => {
    useDiscardAndLeave(discard);
    expect(useLeaveScreen).toHaveBeenCalledWith(false);
  });
});
