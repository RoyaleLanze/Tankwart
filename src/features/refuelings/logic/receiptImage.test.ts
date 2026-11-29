import { RECEIPT_MAX_SIDE_PX, receiptResize } from "./receiptImage";

describe("receiptResize", () => {
  it("shrinks a landscape photo by its width", () => {
    expect(receiptResize(4000, 3000)).toEqual({ width: RECEIPT_MAX_SIDE_PX });
  });

  it("shrinks a portrait photo by its height", () => {
    expect(receiptResize(3000, 4000)).toEqual({ height: RECEIPT_MAX_SIDE_PX });
  });

  it("treats a square photo as landscape", () => {
    expect(receiptResize(3000, 3000)).toEqual({ width: RECEIPT_MAX_SIDE_PX });
  });

  it("leaves a photo at the limit or below alone, it is never enlarged", () => {
    expect(receiptResize(RECEIPT_MAX_SIDE_PX, 1000)).toBeNull();
    expect(receiptResize(640, 480)).toBeNull();
  });

  it("resizes one pixel above the limit", () => {
    expect(receiptResize(RECEIPT_MAX_SIDE_PX + 1, 10)).toEqual({ width: RECEIPT_MAX_SIDE_PX });
  });
});
