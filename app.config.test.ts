import { AndroidConfig } from "expo/config-plugins";
import { allowCleartext, forbidCleartext } from "./app.config";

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
