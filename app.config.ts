import { ConfigContext, ExpoConfig } from "expo/config";
import { AndroidConfig, ConfigPlugin, withAndroidManifest } from "expo/config-plugins";
import tokens from "./docs/design/tokens.json";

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

type ThemedColor = { light: string; dark: string };

export function getColorToken(name: string): ThemedColor {
  const token = tokens.color.tokens.find((t) => t.name === name);
  if (!token) throw new Error(`Color token "${name}" not found in tokens.json`);
  return token.value as ThemedColor;
}

// The native date dialog (ADR 0021) only takes its accent color from the Android theme,
// so the primary token is passed to the plugin at prebuild time. The plugin builds the dialog
// on a fixed light parent theme, so it stays light in dark mode too: both variants use the
// light primary (the dark primary would be about 2:1 on white).
export function withDatePickerAccent(config: ExpoConfig): ExpoConfig {
  const { light } = getColorToken("primary");
  const plugin: [string, { android: { datePicker: { colorAccent: ThemedColor } } }] = [
    "@react-native-community/datetimepicker",
    { android: { datePicker: { colorAccent: { light, dark: light } } } },
  ];
  return { ...config, plugins: [...(config.plugins ?? []), plugin] };
}

export default ({ config }: ConfigContext): ExpoConfig =>
  withCleartextPolicy(withDatePickerAccent(config as ExpoConfig));
