/**
 * formatPeaks.ts
 *
 * The range of peak temperatures seen in repeated sweeps, such as "2.30" or
 * "2.30 to 2.40".
 */

import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { StringManager } from "../../i18n/StringManager.js";
import type { PeakSpread } from "../model/TransitionModel.js";

export function formatPeaks(spread: PeakSpread | null): string {
  const strings = StringManager.getInstance().getTransitionStrings();
  if (!spread) {
    return strings.noDataStringProperty.value;
  }
  const min = toFixed(spread.min, 2);
  const max = toFixed(spread.max, 2);
  return min === max ? min : StringUtils.fillIn(strings.spreadPatternStringProperty, { min, max });
}
