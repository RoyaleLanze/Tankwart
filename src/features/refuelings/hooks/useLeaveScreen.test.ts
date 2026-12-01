import { useNavigation, useRouter } from "expo-router";

import { useLeaveScreen } from "./useLeaveScreen";

// The expo-router hooks are plain functions here, so useLeaveScreen can be called without rendering.
jest.mock("expo-router", () => ({
  useNavigation: jest.fn(),
  useRouter: jest.fn(),
  usePreventRemove: () => jest.fn(),
}));

const navigation = { isFocused: jest.fn(), canGoBack: jest.fn(), goBack: jest.fn() };
const router = { dismissTo: jest.fn(), replace: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  navigation.isFocused.mockReturnValue(true);
  navigation.canGoBack.mockReturnValue(true);
  jest.mocked(useNavigation).mockReturnValue(navigation as never);
  jest.mocked(useRouter).mockReturnValue(router as never);
});

describe("useLeaveScreen", () => {
  it("runs beforeLeaving, then goes back", () => {
    const calls: string[] = [];
    navigation.goBack.mockImplementation(() => calls.push("back"));
    useLeaveScreen(false)(() => calls.push("before"));
    expect(calls).toEqual(["before", "back"]);
  });

  it("runs neither beforeLeaving nor the navigation without the focus", () => {
    navigation.isFocused.mockReturnValue(false);
    const beforeLeaving = jest.fn();
    useLeaveScreen(false, "/history")(beforeLeaving);
    expect(beforeLeaving).not.toHaveBeenCalled();
    expect(navigation.goBack).not.toHaveBeenCalled();
    expect(router.dismissTo).not.toHaveBeenCalled();
  });

  it("goes to the target when there is one", () => {
    useLeaveScreen(false, "/history")();
    expect(router.dismissTo).toHaveBeenCalledWith("/history");
    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  it("opens the home screen when there is no previous screen", () => {
    navigation.canGoBack.mockReturnValue(false);
    useLeaveScreen(false)();
    expect(router.replace).toHaveBeenCalledWith("/");
  });
});
