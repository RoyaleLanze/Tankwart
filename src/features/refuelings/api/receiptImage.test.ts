import { RECEIPT_JPEG_QUALITY, RECEIPT_MAX_SIDE_PX } from "../logic/receiptImage";
import { reencodeReceiptImage } from "./receiptImage";

// The native module is not available in Jest; the stand-ins record what the code asks for.
const mockRelease = jest.fn();
const mockSave = jest.fn();
const mockRender = jest.fn();
const mockResize = jest.fn();
const mockContext = { renderAsync: mockRender, resize: mockResize, release: mockRelease };

jest.mock("expo-image-manipulator", () => ({
  ImageManipulator: { manipulate: () => mockContext },
  SaveFormat: { JPEG: "jpeg" },
}));

const SAVED_URI = "file:///cache/ImageManipulator/new.jpg";
const SAVE_OPTIONS = { format: "jpeg", compress: RECEIPT_JPEG_QUALITY };

const imageOf = (width: number, height: number) => ({
  width,
  height,
  saveAsync: mockSave,
  release: jest.fn(),
});

beforeEach(() => {
  jest.resetAllMocks();
  mockResize.mockReturnValue(mockContext);
  mockSave.mockResolvedValue({ uri: SAVED_URI });
});

describe("reencodeReceiptImage", () => {
  it("saves a small photo as JPEG without resizing, so the metadata is dropped anyway", async () => {
    const original = imageOf(1392, 1856);
    mockRender.mockResolvedValue(original);
    await expect(reencodeReceiptImage("file:///cache/photo.jpg")).resolves.toBe(SAVED_URI);
    expect(original.release).toHaveBeenCalledTimes(1);
    expect(mockResize).not.toHaveBeenCalled();
    expect(mockSave).toHaveBeenCalledWith(SAVE_OPTIONS);
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("resizes a large photo to the limit and saves the resized image", async () => {
    const resized = {
      ...imageOf(2048, 1536),
      saveAsync: jest.fn().mockResolvedValue({ uri: SAVED_URI }),
    };
    const original = imageOf(4000, 3000);
    mockRender.mockResolvedValueOnce(original).mockResolvedValueOnce(resized);
    await expect(reencodeReceiptImage("file:///cache/photo.jpg")).resolves.toBe(SAVED_URI);
    expect(original.release).toHaveBeenCalledTimes(1);
    expect(resized.release).toHaveBeenCalledTimes(1);
    expect(mockResize).toHaveBeenCalledWith({ width: RECEIPT_MAX_SIDE_PX });
    expect(resized.saveAsync).toHaveBeenCalledWith(SAVE_OPTIONS);
    expect(mockSave).not.toHaveBeenCalled(); // the original is not saved
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("releases the context and passes the error on when decoding fails", async () => {
    mockRender.mockRejectedValue(new Error("decode failed"));
    await expect(reencodeReceiptImage("file:///cache/photo.jpg")).rejects.toThrow("decode failed");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("releases the context when saving fails", async () => {
    const original = imageOf(100, 100);
    mockRender.mockResolvedValue(original);
    mockSave.mockRejectedValue(new Error("disk full"));
    await expect(reencodeReceiptImage("file:///cache/photo.jpg")).rejects.toThrow("disk full");
    expect(mockRelease).toHaveBeenCalledTimes(1);
    expect(original.release).toHaveBeenCalledTimes(1);
  });
});
