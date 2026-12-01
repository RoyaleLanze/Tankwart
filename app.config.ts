import { ConfigContext, ExpoConfig } from "expo/config";
import { AndroidConfig, ConfigPlugin, withAndroidManifest } from "expo/config-plugins";

type Manifest = AndroidConfig.Manifest.AndroidManifest;

const CLEARTEXT_ATTRIBUTE = "android:usesCleartextTraffic";

// Release builds block plain HTTP, but the local Supabase (http://10.0.2.2:54321)
// has no TLS. Only the E2E build (E2E=1) allows cleartext traffic; the
// submission build must never contain this flag. The plugin always runs, so a
// flag left over from an earlier E2E prebuild is removed again.
const IS_E2E_BUILD = process.env.E2E === "1";

export function getMainApplication(manifest: Manifest) {
  const application = manifest.manifest.application?.[0];
  if (!application) {
    throw new Error("AndroidManifest.xml has no <application> element");
  }
  return application;
}

export function allowCleartext(manifest: Manifest): Manifest {
  getMainApplication(manifest).$[CLEARTEXT_ATTRIBUTE] = "true";
  return manifest;
}

export function forbidCleartext(manifest: Manifest): Manifest {
  delete getMainApplication(manifest).$[CLEARTEXT_ATTRIBUTE];
  return manifest;
}

const withCleartextPolicy: ConfigPlugin = (config) =>
  withAndroidManifest(config, (mod) => {
    mod.modResults = IS_E2E_BUILD
      ? allowCleartext(mod.modResults)
      : forbidCleartext(mod.modResults);
    return mod;
  });

export default ({ config }: ConfigContext): ExpoConfig => withCleartextPolicy(config as ExpoConfig);
