/**
 * formatNumber.ts
 *
 * Numbers for readouts, with a true minus sign, and for speech, in words.
 */

import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { StringManager } from "../../i18n/StringManager.js";

/** A number with a fixed count of decimals and a typographic minus sign. */
export function formatNumber(value: number, decimalPlaces = 0): string {
  // toFixed can return "-0.00" for tiny negative values.
  const text = toFixed(value, decimalPlaces);
  return Number(text) < 0 ? text.replace("-", "\u2212") : text.replace("-", "");
}

/** Like {@link formatNumber}, with a plus sign on positive values. */
export function formatSigned(value: number): string {
  return value > 0 ? `+${formatNumber(value)}` : formatNumber(value);
}

/** A whole number for a screen reader, which may skip a minus sign. */
export function formatSpoken(value: number): string {
  return value < 0
    ? StringUtils.fillIn(StringManager.getInstance().getCommonA11yStrings().minusPatternStringProperty, {
        value: -value,
      })
    : `${value}`;
}

/** An energy change for a screen reader: "plus 4", "minus 4" or "0". */
export function formatSpokenChange(value: number): string {
  return value > 0
    ? StringUtils.fillIn(StringManager.getInstance().getCommonA11yStrings().plusPatternStringProperty, { value })
    : formatSpoken(value);
}
