import { resolveLanguage } from "./language";

describe("resolveLanguage", () => {
  it("returns a supported device language", () => {
    expect(resolveLanguage([{ languageCode: "de" }])).toBe("de");
  });

  it("skips unsupported languages and takes the first supported one", () => {
    expect(resolveLanguage([{ languageCode: "fr" }, { languageCode: "de" }])).toBe("de");
  });

  it("returns English for an English device, in the user's order", () => {
    expect(resolveLanguage([{ languageCode: "en" }])).toBe("en");
    expect(resolveLanguage([{ languageCode: "fr" }, { languageCode: "en" }])).toBe("en");
    expect(resolveLanguage([{ languageCode: "en" }, { languageCode: "de" }])).toBe("en");
    expect(resolveLanguage([{ languageCode: "de" }, { languageCode: "en" }])).toBe("de");
  });

  it("falls back to German when nothing matches or the list is empty", () => {
    expect(resolveLanguage([{ languageCode: "fr" }, { languageCode: null }])).toBe("de");
    expect(resolveLanguage([])).toBe("de");
  });
});
