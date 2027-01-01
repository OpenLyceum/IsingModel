/**
 * NeighborsScreenView.ts
 *
 * The lattice on the left with its totals below, the prediction panel on the
 * right, and New Random Spins and Reset All at the bottom.
 */

import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, Node, Rectangle, RichText, VBox } from "scenerystack/scenery";
import { ResetAllButton } from "scenerystack/scenery-phet";
import { ScreenView, type ScreenViewOptions } from "scenerystack/sim";
import { FLAT_RESET_ALL_BUTTON_OPTIONS } from "../../common/IsingModelButtonOptions.js";
import { createPushButton } from "../../common/view/createPushButton.js";
import { formatNumber, formatSpoken } from "../../common/view/formatNumber.js";
import { createValueButtonRow } from "../../common/view/IsingControls.js";
import IsingModelColors from "../../IsingModelColors.js";
import { FONTS, NEIGHBORS_SIZES, SCREEN_VIEW_MARGIN } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { NeighborsModel } from "../model/NeighborsModel.js";
import { NeighborsControlPanel } from "./NeighborsControlPanel.js";
import { NeighborsLatticeNode } from "./NeighborsLatticeNode.js";
import { NeighborsScreenSummaryContent } from "./NeighborsScreenSummaryContent.js";
import { describeSelection } from "./neighborsDescriptions.js";

const LATTICE_SIDE = 480;
const TEXT_WIDTH = 560;
/** Distance of the lattice from the left margin, so lattice and panel look centered together. */
const LATTICE_INSET = 50;

export type NeighborsScreenViewOptions = ScreenViewOptions;

export class NeighborsScreenView extends ScreenView {
  public constructor(model: NeighborsModel, providedOptions?: NeighborsScreenViewOptions) {
    const options = optionize<NeighborsScreenViewOptions, EmptySelfOptions, ScreenViewOptions>()(
      { screenSummaryContent: new NeighborsScreenSummaryContent(model) },
      providedOptions,
    );
    super(options);

    const strings = StringManager.getInstance().getNeighborsStrings();
    const a11y = StringManager.getInstance().getNeighborsA11yStrings();

    const background = new Rectangle(0, 0, this.layoutBounds.width, this.layoutBounds.height, {
      fill: IsingModelColors.backgroundColorProperty,
    });

    const latticeNode = new NeighborsLatticeNode(model, LATTICE_SIDE);
    latticeNode.left = SCREEN_VIEW_MARGIN + LATTICE_INSET;
    latticeNode.top = SCREEN_VIEW_MARGIN / 2;

    const text = (bold = false) =>
      new RichText("", {
        font: bold ? FONTS.STATUS : FONTS.LABEL,
        fill: IsingModelColors.textColorProperty,
        maxWidth: TEXT_WIDTH,
      });
    const energyText = text(true);
    const magnetizationText = text(true);
    const rule = text();
    rule.stringProperty = strings.energyRuleStringProperty;
    const edgeNote = text();
    edgeNote.stringProperty = strings.edgeNoteStringProperty;
    const updateTotals = () => {
      energyText.string = StringUtils.fillIn(strings.energyPatternStringProperty, {
        value: formatNumber(model.lattice.energy),
      });
      magnetizationText.string = StringUtils.fillIn(strings.magnetizationPatternStringProperty, {
        value: formatNumber(model.lattice.magnetization),
      });
    };
    model.latticeChangedEmitter.addListener(updateTotals);
    strings.energyPatternStringProperty.link(updateTotals);
    strings.magnetizationPatternStringProperty.link(updateTotals);
    const readouts = new VBox({
      spacing: 7,
      children: [new HBox({ spacing: 36, children: [energyText, magnetizationText] }), rule, edgeNote],
    });
    readouts.localBoundsProperty.link(() => {
      readouts.centerX = latticeNode.centerX;
      readouts.top = latticeNode.bottom + 12;
    });

    const controlPanel = new NeighborsControlPanel(model);
    controlPanel.right = this.layoutBounds.maxX - SCREEN_VIEW_MARGIN;
    controlPanel.top = SCREEN_VIEW_MARGIN;

    const newSpinsButton = createPushButton(
      strings.newSpinsStringProperty,
      a11y.controls.newSpinsHelpStringProperty,
      () => {
        model.randomizeSpins();
        newSpinsButton.addAccessibleContextResponse(
          StringUtils.fillIn(a11y.responses.newSpinsPatternStringProperty, {
            spin: describeSelection(model).spin,
            energy: formatSpoken(model.lattice.energy),
          }),
        );
      },
      180,
    );
    newSpinsButton.left = controlPanel.left;

    const resetAllButton = new ResetAllButton({
      ...FLAT_RESET_ALL_BUTTON_OPTIONS,
      accessibleHelpText: a11y.controls.resetAllHelpStringProperty,
      accessibleContextResponse: a11y.responses.resetAllStringProperty,
      listener: () => {
        this.interruptSubtreeInput();
        model.reset();
      },
      right: this.layoutBounds.maxX - SCREEN_VIEW_MARGIN,
      bottom: this.layoutBounds.maxY - SCREEN_VIEW_MARGIN,
    });
    newSpinsButton.centerY = resetAllButton.centerY;
    const sizeRow = createValueButtonRow(
      model.sizeProperty,
      NEIGHBORS_SIZES,
      StringManager.getInstance().getCommonStrings().latticeSizeStringProperty,
      a11y.controls.sizeHelpStringProperty,
    );
    sizeRow.left = controlPanel.left;
    sizeRow.bottom = newSpinsButton.top - 14;

    this.children = [
      ...this.children,
      background,
      latticeNode,
      readouts,
      controlPanel,
      sizeRow,
      newSpinsButton,
      resetAllButton,
    ];
    this.addChild(
      new Node({ pdomOrder: [latticeNode, ...controlPanel.focusOrder, sizeRow, newSpinsButton, resetAllButton] }),
    );
  }
}
