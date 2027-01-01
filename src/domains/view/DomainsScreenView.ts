/**
 * DomainsScreenView.ts
 *
 * The lattice and its readouts on the left, the |m| graph and the snapshots in
 * the middle, controls on the right, time controls and Reset All at the bottom.
 */

import { toFixed } from "scenerystack/dot";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, Node, Rectangle, RichText, Text, VBox } from "scenerystack/scenery";
import { ResetAllButton, TimeControlNode } from "scenerystack/scenery-phet";
import { ScreenView, type ScreenViewOptions } from "scenerystack/sim";
import {
  FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS,
  FLAT_RESET_ALL_BUTTON_OPTIONS,
  TIME_CONTROL_SPEED_RADIO_OPTIONS,
} from "../../common/IsingModelButtonOptions.js";
import { formatNumber } from "../../common/view/formatNumber.js";
import { SpinLatticeNode } from "../../common/view/SpinLatticeNode.js";
import IsingModelColors from "../../IsingModelColors.js";
import { AVERAGING_WINDOW, FONTS, SCREEN_VIEW_MARGIN } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { DomainsModel } from "../model/DomainsModel.js";
import { DomainsControlPanel } from "./DomainsControlPanel.js";
import { DomainsScreenSummaryContent } from "./DomainsScreenSummaryContent.js";
import { MagnetizationGraphNode } from "./MagnetizationGraphNode.js";
import { SnapshotStripNode } from "./SnapshotStripNode.js";

const LATTICE_SIDE = 384;
const GRAPH_HEIGHT = 250;
const COLUMN_GAP = 16;

export type DomainsScreenViewOptions = ScreenViewOptions;

export class DomainsScreenView extends ScreenView {
  public constructor(model: DomainsModel, providedOptions?: DomainsScreenViewOptions) {
    const options = optionize<DomainsScreenViewOptions, EmptySelfOptions, ScreenViewOptions>()(
      { screenSummaryContent: new DomainsScreenSummaryContent(model) },
      providedOptions,
    );
    super(options);

    const strings = StringManager.getInstance().getDomainsStrings();
    const a11y = StringManager.getInstance().getDomainsA11yStrings();

    const background = new Rectangle(0, 0, this.layoutBounds.width, this.layoutBounds.height, {
      fill: IsingModelColors.backgroundColorProperty,
    });

    // ── Lattice and readouts ──────────────────────────────────────────────────
    const latticeNode = new SpinLatticeNode(() => model.lattice, LATTICE_SIDE);
    latticeNode.left = SCREEN_VIEW_MARGIN;
    latticeNode.top = SCREEN_VIEW_MARGIN;
    const text = (bold = false) =>
      new Text("", {
        font: bold ? FONTS.STATUS : FONTS.LABEL,
        fill: IsingModelColors.textColorProperty,
        maxWidth: LATTICE_SIDE,
      });
    const magnetizationText = text(true);
    const energyText = text(true);
    const sweepsText = text();
    const averageText = text();
    const stuckText = new RichText(strings.stuckStringProperty, {
      font: FONTS.LABEL,
      fill: IsingModelColors.warningColorProperty,
      lineWrap: LATTICE_SIDE,
    });
    const readouts = new VBox({
      align: "left",
      spacing: 5,
      children: [
        new HBox({ spacing: 30, children: [magnetizationText, energyText] }),
        sweepsText,
        averageText,
        stuckText,
      ],
      left: latticeNode.left,
      top: latticeNode.bottom + 10,
    });

    // ── Graph and snapshots ───────────────────────────────────────────────────
    const controlPanel = new DomainsControlPanel(model);
    controlPanel.right = this.layoutBounds.maxX - SCREEN_VIEW_MARGIN;
    controlPanel.top = SCREEN_VIEW_MARGIN;

    const middleLeft = latticeNode.right + COLUMN_GAP;
    const middleWidth = controlPanel.left - COLUMN_GAP - middleLeft;
    const graphTitle = new Text(strings.graphTitleStringProperty, {
      font: FONTS.TITLE,
      fill: IsingModelColors.accentColorProperty,
      maxWidth: middleWidth,
      left: middleLeft,
      top: SCREEN_VIEW_MARGIN,
    });
    const graph = new MagnetizationGraphNode(model, middleWidth, GRAPH_HEIGHT);
    graph.x = middleLeft;
    graph.y = graphTitle.bottom + 4;
    const snapshots = new SnapshotStripNode(model, middleWidth);
    snapshots.left = middleLeft;
    snapshots.top = graph.y + GRAPH_HEIGHT + 14;

    const update = () => {
      const fill = (string: { value: string }, values: Record<string, string | number>) =>
        StringUtils.fillIn(string.value, values);
      magnetizationText.string = fill(strings.magnetizationPatternStringProperty, {
        value: toFixed(model.lattice.absoluteMagnetizationPerSpin, 3),
      });
      energyText.string = fill(strings.energyPatternStringProperty, {
        value: formatNumber(model.lattice.energyPerSpin, 3),
      });
      sweepsText.string = fill(strings.sweepsPatternStringProperty, { count: model.sweepsAtTemperatureProperty.value });
      const average = model.steadyMagnetization;
      averageText.string =
        average === null
          ? fill(strings.averageWaitingPatternStringProperty, { window: AVERAGING_WINDOW })
          : fill(strings.averagePatternStringProperty, { window: AVERAGING_WINDOW, value: toFixed(average, 3) });
      stuckText.visible = model.isStuckInDomains;
    };
    model.latticeChangedEmitter.addListener(() => {
      latticeNode.update();
      update();
    });
    model.sweepsAtTemperatureProperty.link(update);
    for (const string of [
      strings.magnetizationPatternStringProperty,
      strings.energyPatternStringProperty,
      strings.sweepsPatternStringProperty,
      strings.averagePatternStringProperty,
      strings.averageWaitingPatternStringProperty,
    ]) {
      string.lazyLink(update);
    }
    // Say the average once, when enough sweeps have been made at this temperature.
    model.sweepsAtTemperatureProperty.lazyLink((sweeps, previous) => {
      if (sweeps >= AVERAGING_WINDOW && previous < AVERAGING_WINDOW) {
        this.addAccessibleContextResponse(
          StringUtils.fillIn(a11y.responses.steadyPatternStringProperty, {
            window: AVERAGING_WINDOW,
            value: toFixed(model.steadyMagnetization ?? 0, 2),
          }),
        );
      }
    });

    // ── Time controls and Reset All ───────────────────────────────────────────
    const timeControl = new TimeControlNode(model.timer.isPlayingProperty, {
      ...TIME_CONTROL_SPEED_RADIO_OPTIONS,
      timeSpeedProperty: model.timer.timeSpeedProperty,
      timeSpeeds: [...model.timer.timeSpeeds],
      playPauseStepButtonOptions: {
        ...FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS,
        stepForwardButtonOptions: {
          ...FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS.stepForwardButtonOptions,
          listener: () => model.makeSweeps(1),
        },
      },
      centerX: latticeNode.centerX,
      bottom: this.layoutBounds.maxY - SCREEN_VIEW_MARGIN / 2,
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
      bottom: this.layoutBounds.maxY - SCREEN_VIEW_MARGIN,
    });

    this.children = [
      ...this.children,
      background,
      latticeNode,
      readouts,
      graphTitle,
      graph,
      snapshots,
      controlPanel,
      timeControl,
      resetAllButton,
    ];
    this.addChild(new Node({ pdomOrder: [...controlPanel.focusOrder, timeControl, resetAllButton] }));
  }
}
