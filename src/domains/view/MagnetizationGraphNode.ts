/**
 * MagnetizationGraphNode.ts
 *
 * |m| against sweeps over a sliding window.
 */

import { LinePlot } from "scenerystack/bamboo";
import { Range, Vector2 } from "scenerystack/dot";
import { GraphFrameNode } from "../../common/view/GraphFrameNode.js";
import IsingModelColors from "../../IsingModelColors.js";
import { HISTORY_WINDOW } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { DomainsModel } from "../model/DomainsModel.js";

const SWEEP_TICK_SPACING = 500;

export class MagnetizationGraphNode extends GraphFrameNode {
  private readonly disposeMagnetizationGraphNode: () => void;

  public constructor(model: DomainsModel, width: number, height: number) {
    const strings = StringManager.getInstance().getDomainsStrings();
    super({
      width,
      height,
      xAxis: { range: new Range(0, HISTORY_WINDOW), tickSpacing: SWEEP_TICK_SPACING, decimalPlaces: 0 },
      yAxis: { range: new Range(0, 1), tickSpacing: 0.25, decimalPlaces: 2 },
      xTitle: strings.sweepsAxisStringProperty,
      yTitle: strings.magnetizationAxisStringProperty,
    });
    const plot = new LinePlot(this.chartTransform, [], {
      stroke: IsingModelColors.traceColorProperty,
      lineWidth: 2,
    });
    this.plotLayer.addChild(plot);
    const update = () => {
      const last = model.history.at(-1)?.sweep ?? 0;
      const start = Math.max(0, last - HISTORY_WINDOW);
      this.chartTransform.setModelXRange(new Range(start, start + HISTORY_WINDOW));
      plot.setDataSet(model.history.map((point) => new Vector2(point.sweep, point.absoluteMagnetization)));
    };
    model.latticeChangedEmitter.addListener(update);
    update();
    this.disposeMagnetizationGraphNode = () => {
      model.latticeChangedEmitter.removeListener(update);
      plot.dispose();
    };
  }

  public override dispose(): void {
    this.disposeMagnetizationGraphNode();
    super.dispose();
  }
}
