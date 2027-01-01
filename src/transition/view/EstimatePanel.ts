/**
 * EstimatePanel.ts
 *
 * The student's estimate of the transition temperature with its uncertainty, the
 * Check button and the checkbox that shows the exact result after a check.
 */

import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import type { Node } from "scenerystack/scenery";
import { IsingModelPanel } from "../../common/IsingModelPanel.js";
import { CRITICAL_TEMPERATURE } from "../../common/model/ExactIsing.js";
import { createPushButton } from "../../common/view/createPushButton.js";
import { createCheckbox, createHeading, createNumberControl, panelColumn } from "../../common/view/IsingControls.js";
import { CONTROL_PANEL_WIDTH, ESTIMATE_RANGE, ESTIMATE_STEP, UNCERTAINTY_RANGE } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { EstimateVerdict, TransitionModel } from "../model/TransitionModel.js";

/** The verdict in words, or an empty string before a check. */
export function describeVerdict(verdict: EstimateVerdict): string {
  const strings = StringManager.getInstance().getTransitionStrings();
  const exact = toFixed(CRITICAL_TEMPERATURE, 3);
  switch (verdict) {
    case "tight":
      return StringUtils.fillIn(strings.tightPatternStringProperty, { exact });
    case "wide":
      return StringUtils.fillIn(strings.widePatternStringProperty, { exact });
    case "outside":
      return strings.outsideStringProperty.value;
    default:
      return "";
  }
}

export class EstimatePanel extends IsingModelPanel {
  /** Focusable controls in traversal order. */
  public readonly focusOrder: Node[];

  public constructor(model: TransitionModel) {
    const strings = StringManager.getInstance().getTransitionStrings();
    const common = StringManager.getInstance().getCommonStrings();
    const a11y = StringManager.getInstance().getTransitionA11yStrings();

    const estimateControl = createNumberControl({
      title: strings.estimateStringProperty,
      property: model.estimateProperty,
      range: ESTIMATE_RANGE,
      delta: ESTIMATE_STEP,
      decimalPlaces: 2,
      valuePattern: common.temperaturePatternStringProperty,
      helpText: a11y.controls.estimateHelpStringProperty,
    });
    const uncertaintyControl = createNumberControl({
      title: strings.uncertaintyStringProperty,
      property: model.uncertaintyProperty,
      range: UNCERTAINTY_RANGE,
      delta: ESTIMATE_STEP,
      decimalPlaces: 2,
      valuePattern: strings.uncertaintyPatternStringProperty,
      helpText: a11y.controls.uncertaintyHelpStringProperty,
    });
    const checkButton = createPushButton(
      strings.checkStringProperty,
      a11y.controls.checkHelpStringProperty,
      () => checkButton.addAccessibleContextResponse(describeVerdict(model.checkEstimate())),
      CONTROL_PANEL_WIDTH - 50,
    );
    model.canCheckProperty.link((canCheck) => {
      checkButton.enabled = canCheck;
    });
    const exactCheckbox = createCheckbox(
      model.showExactProperty,
      strings.showExactStringProperty,
      a11y.controls.showExactHelpStringProperty,
      model.hasCheckedProperty,
    );
    super(
      panelColumn([
        createHeading(strings.estimateHeadingStringProperty),
        estimateControl,
        uncertaintyControl,
        checkButton,
        exactCheckbox,
      ]),
      { minWidth: CONTROL_PANEL_WIDTH, maxWidth: CONTROL_PANEL_WIDTH },
    );
    this.focusOrder = [estimateControl, uncertaintyControl, checkButton, exactCheckbox];
  }
}
