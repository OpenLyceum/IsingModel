/**
 * DomainsScreenSummaryContent.ts
 *
 * Screen summary for Domains: size, temperature, sweeps, |m| and snapshots.
 */

import { DerivedProperty } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { StringManager } from "../../i18n/StringManager.js";
import type { DomainsModel } from "../model/DomainsModel.js";

const SWEEP_ROUNDING = 100;

export class DomainsScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: DomainsModel) {
    const a11y = StringManager.getInstance().getDomainsA11yStrings();
    // Rounded so the paragraph does not change on every sweep.
    const roundedSweepsProperty = new DerivedProperty(
      [model.sweepsAtTemperatureProperty],
      (sweeps) => Math.floor(sweeps / SWEEP_ROUNDING) * SWEEP_ROUNDING,
    );
    const currentDetailsProperty = new DerivedProperty(
      [
        model.sizeProperty,
        model.temperatureProperty,
        roundedSweepsProperty,
        model.timer.isPlayingProperty,
        model.snapshots.lengthProperty,
        a11y.currentDetailsPatternStringProperty,
      ],
      (size, temperature, sweeps, _isPlaying, snapshots, pattern) =>
        StringUtils.fillIn(pattern, {
          size,
          temperature: toFixed(temperature, 2),
          sweeps,
          magnetization: toFixed(model.lattice.absoluteMagnetizationPerSpin, 2),
          snapshots,
        }),
    );
    // Restarting and stepping can change |m| without changing any Property listed above.
    model.latticeChangedEmitter.addListener(() => {
      if (!model.timer.isPlayingProperty.value || model.timer.timeProperty.value === 0) {
        currentDetailsProperty.recomputeDerivation();
      }
    });
    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: currentDetailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}
