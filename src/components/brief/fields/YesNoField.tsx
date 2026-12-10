"use client";

import { YES_NO, YES_NO_UNKNOWN } from "@/lib/brief/options";
import { ChoiceField } from "./ChoiceField";
import type { BaseFieldProps } from "./Field";

/** Oui / Non (`yesno`), ou Oui / Non / Je ne sais pas avec `withUnknown` (`yesnou`). */
export function YesNoField({ withUnknown, ...props }: BaseFieldProps & { withUnknown?: boolean }) {
  return <ChoiceField {...props} options={withUnknown ? YES_NO_UNKNOWN : YES_NO} variant="pills" />;
}
