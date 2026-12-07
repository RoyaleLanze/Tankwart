import appJson from "./app.json";
import { AndroidConfig } from "expo/config-plugins";
import {
  allowCleartext,
  buildDataExtractionRules,
  EXCLUDED_DOMAINS,
  forbidCleartext,
  referenceExtractionRules,
  withDatePickerAccent,
} from "./app.config";

type Manifest = AndroidConfig.Manifest.AndroidManifest;

const CLEARTEXT = "android:usesCleartextTraffic";

function manifestWith(attributes: Record<string, string>): Manifest {
  return {
    manifest: { application: [{ $: { "android:name": ".Main", ...attributes } }] },
  } as Manifest;
}

describe("cleartext policy", () => {
  it("sets the flag on the main application", () => {
    const result = allowCleartext(manifestWith({}));
    expect(result.manifest.application?.[0].$[CLEARTEXT]).toBe("true");
  });

  it("leaves the flag unset when it was never set", () => {
    const result = forbidCleartext(manifestWith({}));
    expect(result.manifest.application?.[0].$).not.toHaveProperty(CLEARTEXT);
  });

  it("removes a flag left over from an earlier E2E prebuild", () => {
    const result = forbidCleartext(manifestWith({ [CLEARTEXT]: "true" }));
    expect(result.manifest.application?.[0].$).not.toHaveProperty(CLEARTEXT);
    expect(result.manifest.application?.[0].$["android:name"]).toBe(".Main");
  });

  it.each([allowCleartext, forbidCleartext])(
    "throws when the manifest has no application element",
    (apply) => {
      const empty = { manifest: {} } as Manifest;
      expect(() => apply(empty)).toThrow("no <application>");
    },
  );
});

describe("date picker accent", () => {
  it("passes the light primary token for both variants to the datetimepicker plugin", () => {
    const result = withDatePickerAccent({ name: "x", slug: "x", plugins: ["expo-router"] });
    expect(result.plugins).toContainEqual([
      "@react-native-community/datetimepicker",
      { android: { datePicker: { colorAccent: { light: "#4338CA", dark: "#4338CA" } } } },
    ]);
    expect(result.plugins).toContain("expo-router");
  });
});

describe("data extraction rules", () => {
  it("excludes all nine domains from cloud backup and device transfer", () => {
    expect(EXCLUDED_DOMAINS).toHaveLength(9);
    const xml = buildDataExtractionRules();
    for (const section of ["cloud-backup", "device-transfer"]) {
      const body = xml.split(`<${section}>`)[1].split(`</${section}>`)[0];
      for (const domain of EXCLUDED_DOMAINS) {
        expect(body).toContain(`<exclude domain="${domain}" path="." />`);
      }
    }
  });

  it("references the rules on the main application", () => {
    const result = referenceExtractionRules(manifestWith({}));
    expect(result.manifest.application?.[0].$["android:dataExtractionRules"]).toBe(
      "@xml/data_extraction_rules",
    );
  });
});

describe("expo-router sitemap", () => {
  it("is disabled so tankwart://_sitemap is not reachable", () => {
    expect(appJson.expo.plugins).toContainEqual(["expo-router", { sitemap: false }]);
  });
});
