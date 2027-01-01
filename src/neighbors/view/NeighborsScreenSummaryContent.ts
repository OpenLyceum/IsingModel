/**
 * NeighborsScreenSummaryContent.ts
 *
 * Screen summary for Neighbors: the selected spin, its four neighbors and the
 * totals for the lattice.
 */

import { StringProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { formatSpoken } from "../../common/view/formatNumber.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { NeighborsModel } from "../model/NeighborsModel.js";
import { describeSelection } from "./neighborsDescriptions.js";

export class NeighborsScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: NeighborsModel) {
    const a11y = StringManager.getInstance().getNeighborsA11yStrings();
    const common = StringManager.getInstance().getCommonA11yStrings();
    const currentDetailsProperty = new StringProperty("");
    const update = () => {
      currentDetailsProperty.value = StringUtils.fillIn(a11y.currentDetailsPatternStringProperty, {
        ...describeSelection(model),
        energy: formatSpoken(model.lattice.energy),
        magnetization: formatSpoken(model.lattice.magnetization),
      });
    };
    model.selectedSiteProperty.link(update);
    model.latticeChangedEmitter.addListener(update);
    for (const string of [
      a11y.currentDetailsPatternStringProperty,
      common.upStringProperty,
      common.downStringProperty,
      common.minusPatternStringProperty,
    ]) {
      string.lazyLink(update);
    }
    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: currentDetailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}
