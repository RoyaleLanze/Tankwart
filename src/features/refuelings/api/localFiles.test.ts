import { clearPhotoCaches, clearUnsentPhotos, deleteLocalFile } from "./localFiles";

const mockFileDelete = jest.fn();
const mockDirDelete = jest.fn();
let mockExists = true;

jest.mock("expo-file-system", () => ({
  Paths: { cache: "file:///cache" },
  File: jest.fn().mockImplementation((uri: string) => ({
    uri,
    get exists() {
      return mockExists;
    },
    delete: (...args: unknown[]) => mockFileDelete(uri, ...args),
  })),
  Directory: jest.fn().mockImplementation((base: string, name: string) => ({
    get exists() {
      return mockExists;
    },
    delete: () => mockDirDelete(`${base}/${name}`),
  })),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockExists = true;
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("deleteLocalFile", () => {
  it("deletes an existing file", () => {
    deleteLocalFile("file:///a.jpg");
    expect(mockFileDelete).toHaveBeenCalledWith("file:///a.jpg");
  });

  it("does nothing for a file that is already gone", () => {
    mockExists = false;
    deleteLocalFile("file:///a.jpg");
    expect(mockFileDelete).not.toHaveBeenCalled();
  });

  it("logs a failed delete instead of throwing", () => {
    mockFileDelete.mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() => deleteLocalFile("file:///a.jpg")).not.toThrow();
    expect(console.warn).toHaveBeenCalled();
  });
});

describe("clearPhotoCaches", () => {
  it("deletes the picker, manipulator and image cache folders", () => {
    clearPhotoCaches();
    expect(mockDirDelete).toHaveBeenCalledWith("file:///cache/ImagePicker");
    expect(mockDirDelete).toHaveBeenCalledWith("file:///cache/ImageManipulator");
    expect(mockDirDelete).toHaveBeenCalledWith("file:///cache/image_cache");
  });

  it("deletes the exports folder", () => {
    clearPhotoCaches();
    expect(mockDirDelete).toHaveBeenCalledWith("file:///cache/exports");
  });

  it("goes on with the next folder and logs when one fails", () => {
    mockDirDelete.mockImplementationOnce(() => {
      throw new Error("denied");
    });
    expect(() => clearPhotoCaches()).not.toThrow();
    expect(mockDirDelete).toHaveBeenCalledTimes(4);
    expect(console.warn).toHaveBeenCalledTimes(1);
  });
});

describe("clearUnsentPhotos", () => {
  it("leaves the image cache alone", () => {
    clearUnsentPhotos();
    expect(mockDirDelete).toHaveBeenCalledTimes(3);
    expect(mockDirDelete).toHaveBeenCalledWith("file:///cache/exports");
    expect(mockDirDelete).not.toHaveBeenCalledWith("file:///cache/image_cache");
  });
});
