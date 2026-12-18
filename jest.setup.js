// Pins the device language to German, so the tests do not depend on the language of the machine
// or of the Jest preset. English tests switch with i18n.changeLanguage("en").
jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageCode: "de", languageTag: "de-DE" }],
}));
