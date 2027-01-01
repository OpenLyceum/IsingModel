/**
 * SweepControlPanel.ts
 *
 * Lattice size, running and stopping a temperature sweep, the quantity shown on
 * the graph and clearing the data.
 */

import { DerivedProperty, Multilink } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, type Node } from "scenerystack/scenery";
import { IsingModelPanel } from "../../common/IsingModelPanel.js";
import { createPushButton } from "../../common/view/createPushButton.js";
import {
  createCheckbox,
  createRadioGroup,
  createValueButtonRow,
  panelColumn,
} from "../../common/view/IsingControls.js";
import { CONTROL_PANEL_WIDTH, TRANSITION_SIZES, type TransitionSize } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { Quantity } from "../model/TemperatureSweep.js";
import type { TransitionModel } from "../model/TransitionModel.js";

export class SweepControlPanel extends IsingModelPanel {
  /** Focusable controls in traversal order. */
  public readonly focusOrder: Node[];

  public constructor(model: TransitionModel) {
    const strings = StringManager.getInstance().getTransitionStrings();
    const common = StringManager.getInstance().getCommonStrings();
    const a11y = StringManager.getInstance().getTransitionA11yStrings();

    const sizeRow = createValueButtonRow(
      model.sizeProperty,
      TRANSITION_SIZES,
      common.latticeSizeStringProperty,
      a11y.controls.sizeHelpStringProperty,
    );
    const runButton = createPushButton(
      strings.runSweepStringProperty,
      a11y.controls.runSweepHelpStringProperty,
      () => {
        model.startSweep();
        runButton.addAccessibleContextResponse(
          StringUtils.fillIn(a11y.responses.startedPatternStringProperty, { size: model.sizeProperty.value }),
        );
      },
      CONTROL_PANEL_WIDTH - 50,
    );
    Multilink.multilink(
      [model.isRunningProperty, model.sizeProperty, model.completedCountProperty],
      (running, size) => {
        runButton.enabled = !running && model.canRun(size as TransitionSize);
      },
    );
    const stopButton = createPushButton(
      strings.stopSweepStringProperty,
      a11y.controls.stopSweepHelpStringProperty,
      () => {
        model.cancelSweep();
        stopButton.addAccessibleContextResponse(a11y.responses.stoppedStringProperty);
      },
      CONTROL_PANEL_WIDTH / 2 - 40,
    );
    model.isRunningProperty.link((running) => {
      stopButton.enabled = running;
    });
    const clearButton = createPushButton(
      strings.clearDataStringProperty,
      a11y.controls.clearDataHelpStringProperty,
      () => {
        model.clearData();
        clearButton.addAccessibleContextResponse(a11y.responses.clearedStringProperty);
      },
      CONTROL_PANEL_WIDTH / 2 - 40,
    );
    const quantityGroup = createRadioGroup<Quantity>(
      model.quantityProperty,
      [
        { value: "magnetization", label: strings.magnetizationStringProperty },
        { value: "susceptibility", label: strings.susceptibilityStringProperty },
        { value: "heatCapacity", label: strings.heatCapacityStringProperty },
      ],
      a11y.controls.quantityGroupStringProperty,
      a11y.controls.quantityHelpStringProperty,
    );
    const scaleCheckbox = createCheckbox(
      model.scalePeaksProperty,
      strings.scalePeaksStringProperty,
      a11y.controls.scalePeaksHelpStringProperty,
      new DerivedProperty([model.quantityProperty], (quantity) => quantity !== "magnetization"),
    );
    super(
      panelColumn([
        sizeRow,
        runButton,
        new HBox({ spacing: 8, children: [stopButton, clearButton] }),
        quantityGroup,
        scaleCheckbox,
      ]),
      { minWidth: CONTROL_PANEL_WIDTH, maxWidth: CONTROL_PANEL_WIDTH },
    );
    this.focusOrder = [sizeRow, runButton, stopButton, clearButton, quantityGroup, scaleCheckbox];
  }
}
