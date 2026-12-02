import { useTranslation } from "react-i18next";

import type { AuthMode } from "@/features/auth/types";

import { ChoiceSwitch } from "./ChoiceSwitch";

export const MODE_LABEL_KEYS = { signIn: "auth.signIn", signUp: "auth.signUp" } as const;
const MODES: AuthMode[] = ["signIn", "signUp"];

type Props = { mode: AuthMode; onChange: (mode: AuthMode) => void; disabled: boolean };

/** Sign in / register tabs. */
export function AuthModeSwitch({ mode, onChange, disabled }: Props) {
  const { t } = useTranslation();

  return (
    <ChoiceSwitch
      value={mode}
      options={MODES.map((value) => ({ value, label: t(MODE_LABEL_KEYS[value]) }))}
      onChange={onChange}
      disabled={disabled}
      groupLabel={t("auth.modeGroup")}
    />
  );
}
