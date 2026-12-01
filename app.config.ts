import { ConfigContext, ExpoConfig } from "expo/config";
import { ConfigPlugin, withAndroidManifest } from "expo/config-plugins";

// Release builds block plain HTTP, but the local Supabase (http://10.0.2.2:54321)
// has no TLS. Only the E2E build (E2E=1) allows cleartext traffic; the
// submission build must never contain this flag.
const withCleartextTraffic: ConfigPlugin = (config) =>
  withAndroidManifest(config, (mod) => {
    const application = mod.modResults.manifest.application?.[0];
    if (application) {
      application.$["android:usesCleartextTraffic"] = "true";
    }
    return mod;
  });

export default ({ config }: ConfigContext): ExpoConfig => {
  const base = config as ExpoConfig;
  return process.env.E2E === "1" ? withCleartextTraffic(base) : base;
};
