/**
 * NeighborsControlPanel.ts
 *
 * Predicting the energy change of a flip, checking it, flipping the spin, and the
 * chance that the Metropolis rule would accept that flip at a chosen temperature.
 */

import { DerivedProperty, Multilink } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, type Node, RichText, Text, VBox } from "scenerystack/scenery";
import { AquaRadioButtonGroup, type AquaRadioButtonGroupItem } from "scenerystack/sun";
import { IsingModelPanel } from "../../common/IsingModelPanel.js";
import { createPushButton } from "../../common/view/createPushButton.js";
import { formatSigned, formatSpoken, formatSpokenChange } from "../../common/view/formatNumber.js";
import { createHeading, createNumberControl, panelColumn } from "../../common/view/IsingControls.js";
import IsingModelColors from "../../IsingModelColors.js";
import {
  CONTROL_PANEL_WIDTH,
  FLIP_ENERGY_CHANGES,
  FONTS,
  NEIGHBORS_TEMPERATURE_RANGE,
  TEMPERATURE_STEP,
} from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { EnergyPrediction, NeighborsModel } from "../model/NeighborsModel.js";
import { describeSelection } from "./neighborsDescriptions.js";

const PANEL_WIDTH = CONTROL_PANEL_WIDTH + 100;
const CONTENT_WIDTH = PANEL_WIDTH - 24;

export class NeighborsControlPanel extends IsingModelPanel {
  /** Focusable controls in traversal order. */
  public readonly focusOrder: Node[];

  public constructor(model: NeighborsModel) {
    const strings = StringManager.getInstance().getNeighborsStrings();
    const common = StringManager.getInstance().getCommonStrings();
    const a11y = StringManager.getInstance().getNeighborsA11yStrings();

    const question = new RichText(strings.questionStringProperty, {
      font: FONTS.LABEL,
      fill: IsingModelColors.textColorProperty,
      lineWrap: CONTENT_WIDTH,
    });

    const items: AquaRadioButtonGroupItem<EnergyPrediction>[] = FLIP_ENERGY_CHANGES.map((value) => ({
      value,
      createNode: () =>
        new Text(formatSigned(value), {
          font: FONTS.READOUT,
          fill: IsingModelColors.textColorProperty,
        }),
      options: {
        accessibleName: new DerivedProperty(
          [
            StringManager.getInstance().getCommonA11yStrings().minusPatternStringProperty,
            StringManager.getInstance().getCommonA11yStrings().plusPatternStringProperty,
          ],
          () => formatSpokenChange(value),
        ),
      },
    }));
    // Aqua buttons, unlike rectangular ones, allow a group with nothing selected.
    const predictionGroup = new AquaRadioButtonGroup<EnergyPrediction>(model.predictionProperty, items, {
      orientation: "horizontal",
      spacing: 18,
      radioButtonOptions: { radius: 8, xSpacing: 6 },
      maxWidth: CONTENT_WIDTH,
      accessibleName: a11y.controls.predictionGroupStringProperty,
      accessibleHelpText: a11y.controls.predictionHelpStringProperty,
      // Once the answer is shown, the prediction is a record of what was checked.
      enabledProperty: DerivedProperty.not(model.checkedProperty),
    });

    const verdictWords = () =>
      model.predictionCorrect
        ? strings.correctStringProperty.value
        : StringUtils.fillIn(strings.incorrectPatternStringProperty, {
            value: formatSigned(model.predictionProperty.value ?? 0),
          });
    const checkButton = createPushButton(
      strings.checkStringProperty,
      a11y.controls.checkHelpStringProperty,
      () => {
        model.check();
        const aligned = model.lattice.alignedNeighbors(model.selectedSiteProperty.value);
        checkButton.addAccessibleContextResponse(
          StringUtils.fillIn(a11y.responses.checkedPatternStringProperty, {
            verdict: model.predictionCorrect
              ? strings.correctStringProperty.value
              : StringUtils.fillIn(strings.incorrectPatternStringProperty, {
                  value: formatSpokenChange(model.predictionProperty.value ?? 0),
                }),
            aligned,
            opposed: 4 - aligned,
            change: formatSpokenChange(model.energyChange),
            probability: toFixed(model.acceptanceProbability, 3),
          }),
        );
      },
      90,
    );
    Multilink.multilink([model.predictionProperty, model.checkedProperty], (prediction, checked) => {
      checkButton.enabled = prediction !== null && !checked;
    });
    const flipButton = createPushButton(
      strings.flipStringProperty,
      a11y.controls.flipHelpStringProperty,
      () => {
        model.flip();
        flipButton.addAccessibleContextResponse(
          StringUtils.fillIn(a11y.responses.flippedPatternStringProperty, {
            spin: describeSelection(model).spin,
            energy: formatSpoken(model.lattice.energy),
          }),
        );
      },
      140,
    );

    // ── The answer, hidden until the prediction is checked ──────────────────────
    const line = (bold = false) =>
      new RichText("", {
        font: bold ? FONTS.STATUS : FONTS.READOUT,
        fill: IsingModelColors.textColorProperty,
        maxWidth: CONTENT_WIDTH,
      });
    const verdictText = line(true);
    const bondsText = line();
    const beforeText = line();
    const afterText = line();
    const changeText = line(true);
    const answer = new VBox({
      align: "left",
      spacing: 4,
      excludeInvisibleChildrenFromBounds: false,
      children: [verdictText, bondsText, beforeText, afterText, changeText],
    });

    const scoreText = line();
    const temperatureControl = createNumberControl({
      title: common.temperatureStringProperty,
      property: model.temperatureProperty,
      range: NEIGHBORS_TEMPERATURE_RANGE,
      delta: TEMPERATURE_STEP,
      decimalPlaces: 2,
      valuePattern: common.temperaturePatternStringProperty,
      helpText: a11y.controls.temperatureHelpStringProperty,
    });
    const probabilityText = new RichText("", {
      font: FONTS.READOUT,
      fill: IsingModelColors.textColorProperty,
      lineWrap: CONTENT_WIDTH,
    });

    Multilink.multilinkAny(
      [
        model.checkedProperty,
        model.temperatureProperty,
        model.correctCountProperty,
        model.checkedCountProperty,
        strings.correctStringProperty,
        strings.incorrectPatternStringProperty,
        strings.bondsPatternStringProperty,
        strings.beforePatternStringProperty,
        strings.afterPatternStringProperty,
        strings.changePatternStringProperty,
        strings.scorePatternStringProperty,
        strings.probabilityPatternStringProperty,
        strings.probabilityHintStringProperty,
      ],
      () => {
        const checked = model.checkedProperty.value;
        answer.visible = checked;
        scoreText.string = StringUtils.fillIn(strings.scorePatternStringProperty, {
          correct: model.correctCountProperty.value,
          total: model.checkedCountProperty.value,
        });
        probabilityText.string = checked
          ? StringUtils.fillIn(strings.probabilityPatternStringProperty, {
              value: toFixed(model.acceptanceProbability, 3),
            })
          : strings.probabilityHintStringProperty.value;
        if (!checked) {
          return;
        }
        const aligned = model.lattice.alignedNeighbors(model.selectedSiteProperty.value);
        verdictText.string = verdictWords();
        verdictText.fill = model.predictionCorrect
          ? IsingModelColors.successColorProperty
          : IsingModelColors.warningColorProperty;
        bondsText.string = StringUtils.fillIn(strings.bondsPatternStringProperty, { aligned, opposed: 4 - aligned });
        beforeText.string = StringUtils.fillIn(strings.beforePatternStringProperty, {
          value: formatSigned(model.bondEnergy),
        });
        afterText.string = StringUtils.fillIn(strings.afterPatternStringProperty, {
          value: formatSigned(-model.bondEnergy),
        });
        changeText.string = StringUtils.fillIn(strings.changePatternStringProperty, {
          value: formatSigned(model.energyChange),
        });
      },
    );

    super(
      panelColumn([
        question,
        predictionGroup,
        new HBox({ spacing: 12, children: [checkButton, flipButton] }),
        answer,
        scoreText,
        createHeading(strings.metropolisHeadingStringProperty),
        temperatureControl,
        probabilityText,
      ]),
      { minWidth: PANEL_WIDTH, maxWidth: PANEL_WIDTH },
    );
    this.focusOrder = [predictionGroup, checkButton, flipButton, temperatureControl];
  }
}
