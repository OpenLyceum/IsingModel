/**
 * TransitionScreenView.ts
 *
 * The sweep graph on the left, with the lattice being simulated, the status and
 * the table of peaks below it. Sweep controls and the estimate are on the right.
 */

import { toFixed } from "scenerystack/dot";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { StringUtils } from "scenerystack/phetcommon";
import { Node, Rectangle, RichText } from "scenerystack/scenery";
import { ResetAllButton } from "scenerystack/scenery-phet";
import { ScreenView, type ScreenViewOptions } from "scenerystack/sim";
import { FLAT_RESET_ALL_BUTTON_OPTIONS } from "../../common/IsingModelButtonOptions.js";
import { SpinLatticeNode } from "../../common/view/SpinLatticeNode.js";
import IsingModelColors from "../../IsingModelColors.js";
import { FONTS, SCREEN_VIEW_MARGIN } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { TransitionModel } from "../model/TransitionModel.js";
import { describeVerdict, EstimatePanel } from "./EstimatePanel.js";
import { formatPeaks } from "./formatPeaks.js";
import { PeaksTableNode } from "./PeaksTableNode.js";
import { SweepControlPanel } from "./SweepControlPanel.js";
import { SweepGraphNode } from "./SweepGraphNode.js";
import { TransitionScreenSummaryContent } from "./TransitionScreenSummaryContent.js";

const GRAPH_HEIGHT = 380;
const LATTICE_SIDE = 130;
const STATUS_WIDTH = 190;
const COLUMN_GAP = 16;

export type TransitionScreenViewOptions = ScreenViewOptions;

export class TransitionScreenView extends ScreenView {
  public constructor(model: TransitionModel, providedOptions?: TransitionScreenViewOptions) {
    const options = optionize<TransitionScreenViewOptions, EmptySelfOptions, ScreenViewOptions>()(
      { screenSummaryContent: new TransitionScreenSummaryContent(model) },
      providedOptions,
    );
    super(options);

    const strings = StringManager.getInstance().getTransitionStrings();
    const a11y = StringManager.getInstance().getTransitionA11yStrings();

    const background = new Rectangle(0, 0, this.layoutBounds.width, this.layoutBounds.height, {
      fill: IsingModelColors.backgroundColorProperty,
    });

    const sweepPanel = new SweepControlPanel(model);
    sweepPanel.right = this.layoutBounds.maxX - SCREEN_VIEW_MARGIN;
    sweepPanel.top = SCREEN_VIEW_MARGIN / 2;
    const estimatePanel = new EstimatePanel(model);
    estimatePanel.right = sweepPanel.right;
    estimatePanel.top = sweepPanel.bottom + 8;

    const graphWidth = sweepPanel.left - COLUMN_GAP - SCREEN_VIEW_MARGIN;
    const graph = new SweepGraphNode(model, graphWidth, GRAPH_HEIGHT);
    graph.x = SCREEN_VIEW_MARGIN;
    graph.y = SCREEN_VIEW_MARGIN / 2;

    // ── Lattice, status and table under the graph ───────────────────────────────
    const latticeNode = new SpinLatticeNode(() => model.displayedLattice, LATTICE_SIDE);
    latticeNode.left = SCREEN_VIEW_MARGIN;
    latticeNode.top = graph.y + GRAPH_HEIGHT + 20;
    const status = new RichText("", {
      font: FONTS.LABEL,
      fill: IsingModelColors.textColorProperty,
      lineWrap: STATUS_WIDTH,
      left: latticeNode.right + COLUMN_GAP,
      top: latticeNode.top,
    });
    const tableLeft = latticeNode.right + 2 * COLUMN_GAP + STATUS_WIDTH;
    const table = new PeaksTableNode(model, sweepPanel.left - COLUMN_GAP - tableLeft);
    table.left = tableLeft;
    table.top = latticeNode.top;

    /** The running temperature, then the verdict, then what to do next. */
    const updateStatus = () => {
      const sweep = model.currentSweep;
      const verdict = model.verdictProperty.value;
      status.fill =
        sweep || verdict === "none"
          ? IsingModelColors.textColorProperty
          : verdict === "tight"
            ? IsingModelColors.successColorProperty
            : IsingModelColors.warningColorProperty;
      status.string = sweep
        ? StringUtils.fillIn(strings.runningPatternStringProperty, {
            size: sweep.size,
            temperature: toFixed(sweep.temperature, 2),
            percent: Math.floor(100 * sweep.progress),
          })
        : describeVerdict(verdict) || strings.idleStatusStringProperty.value;
    };
    model.latticeChangedEmitter.addListener(() => {
      latticeNode.update();
      updateStatus();
    });
    model.verdictProperty.link(updateStatus);
    model.isRunningProperty.lazyLink(updateStatus);
    for (const string of [
      strings.runningPatternStringProperty,
      strings.tightPatternStringProperty,
      strings.widePatternStringProperty,
      strings.outsideStringProperty,
      strings.idleStatusStringProperty,
    ]) {
      string.lazyLink(updateStatus);
    }
    model.sweepCompletedEmitter.addListener((sweep) => {
      this.addAccessibleContextResponse(
        StringUtils.fillIn(a11y.responses.completedPatternStringProperty, {
          size: sweep.size,
          susceptibility: formatPeaks(model.peakSpread(sweep.size, "susceptibility")),
          heatCapacity: formatPeaks(model.peakSpread(sweep.size, "heatCapacity")),
        }),
      );
    });

    const resetAllButton = new ResetAllButton({
      ...FLAT_RESET_ALL_BUTTON_OPTIONS,
      accessibleHelpText: a11y.controls.resetAllHelpStringProperty,
      accessibleContextResponse: a11y.responses.resetAllStringProperty,
      listener: () => {
        this.interruptSubtreeInput();
        model.reset();
      },
      right: this.layoutBounds.maxX - SCREEN_VIEW_MARGIN,
      bottom: this.layoutBounds.maxY - SCREEN_VIEW_MARGIN / 2,
    });

    this.children = [
      ...this.children,
      background,
      graph,
      latticeNode,
      status,
      table,
      sweepPanel,
      estimatePanel,
      resetAllButton,
    ];
    this.addChild(new Node({ pdomOrder: [...sweepPanel.focusOrder, ...estimatePanel.focusOrder, resetAllButton] }));
  }
}
