/**
 * TransitionScreenSummaryContent.ts
 *
 * Screen summary for Transition: whether a sweep is running, how many were
 * completed and where the measured peaks are.
 */

import { DerivedProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { TRANSITION_SIZES } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { TransitionModel } from "../model/TransitionModel.js";
import { formatPeaks } from "./formatPeaks.js";

export class TransitionScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: TransitionModel) {
    const a11y = StringManager.getInstance().getTransitionA11yStrings();
    const strings = StringManager.getInstance().getTransitionStrings();
    const currentDetailsProperty = new DerivedProperty(
      [
        model.isRunningProperty,
        model.completedCountProperty,
        a11y.idleDetailsPatternStringProperty,
        a11y.runningDetailsPatternStringProperty,
        a11y.peakPatternStringProperty,
        strings.spreadPatternStringProperty,
      ],
      (running, count, idlePattern, runningPattern, peakPattern) =>
        running
          ? StringUtils.fillIn(runningPattern, { size: model.currentSweep?.size ?? model.sizeProperty.value, count })
          : StringUtils.fillIn(idlePattern, {
              count,
              peaks: TRANSITION_SIZES.filter((size) => model.sweepsFor(size).length > 0)
                .map((size) =>
                  StringUtils.fillIn(peakPattern, {
                    size,
                    susceptibility: formatPeaks(model.peakSpread(size, "susceptibility")),
                    heatCapacity: formatPeaks(model.peakSpread(size, "heatCapacity")),
                  }),
                )
                .join(" "),
            }),
    );
    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: currentDetailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}
