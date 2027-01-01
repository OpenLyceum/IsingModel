/**
 * DomainsControlPanel.ts
 *
 * Temperature, lattice size, the two starting states and the snapshot button.
 */

import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import type { Node } from "scenerystack/scenery";
import { IsingModelPanel } from "../../common/IsingModelPanel.js";
import { createPushButton } from "../../common/view/createPushButton.js";
import { createNumberControl, createValueButtonRow, panelColumn } from "../../common/view/IsingControls.js";
import {
  CONTROL_PANEL_WIDTH,
  DOMAINS_SIZES,
  DOMAINS_TEMPERATURE_RANGE,
  TEMPERATURE_STEP,
} from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { DomainsModel } from "../model/DomainsModel.js";

const BUTTON_TEXT_WIDTH = CONTROL_PANEL_WIDTH - 50;

export class DomainsControlPanel extends IsingModelPanel {
  /** Focusable controls in traversal order. */
  public readonly focusOrder: Node[];

  public constructor(model: DomainsModel) {
    const strings = StringManager.getInstance().getDomainsStrings();
    const common = StringManager.getInstance().getCommonStrings();
    const a11y = StringManager.getInstance().getDomainsA11yStrings();

    const temperatureControl = createNumberControl({
      title: common.temperatureStringProperty,
      property: model.temperatureProperty,
      range: DOMAINS_TEMPERATURE_RANGE,
      delta: TEMPERATURE_STEP,
      decimalPlaces: 2,
      valuePattern: common.temperaturePatternStringProperty,
      helpText: a11y.controls.temperatureHelpStringProperty,
    });
    const sizeRow = createValueButtonRow(
      model.sizeProperty,
      DOMAINS_SIZES,
      common.latticeSizeStringProperty,
      a11y.controls.sizeHelpStringProperty,
    );
    const randomButton = createPushButton(
      strings.randomSpinsStringProperty,
      a11y.controls.randomSpinsHelpStringProperty,
      () => {
        model.restart(true);
        randomButton.addAccessibleContextResponse(a11y.responses.randomSpinsStringProperty);
      },
      BUTTON_TEXT_WIDTH,
    );
    const alignedButton = createPushButton(
      strings.alignedSpinsStringProperty,
      a11y.controls.alignedSpinsHelpStringProperty,
      () => {
        model.restart(false);
        alignedButton.addAccessibleContextResponse(a11y.responses.alignedSpinsStringProperty);
      },
      BUTTON_TEXT_WIDTH,
    );
    const snapshotButton = createPushButton(
      strings.takeSnapshotStringProperty,
      a11y.controls.takeSnapshotHelpStringProperty,
      () => {
        const snapshot = model.takeSnapshot();
        snapshotButton.addAccessibleContextResponse(
          StringUtils.fillIn(a11y.responses.snapshotPatternStringProperty, {
            temperature: toFixed(snapshot.temperature, 2),
            magnetization: toFixed(snapshot.absoluteMagnetization, 2),
            sweeps: snapshot.sweepsAtTemperature,
          }),
        );
      },
      BUTTON_TEXT_WIDTH,
    );
    const focusOrder = [temperatureControl, sizeRow, randomButton, alignedButton, snapshotButton];
    super(panelColumn(focusOrder), { minWidth: CONTROL_PANEL_WIDTH, maxWidth: CONTROL_PANEL_WIDTH });
    this.focusOrder = focusOrder;
  }
}
