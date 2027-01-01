/**
 * GraphFrameNode.ts
 *
 * Plotting area, grid, tick labels and axis titles shared by the graphs. Plots go
 * in plotLayer, which is clipped to the plotting area. Call setXAxis and setYAxis
 * to change a range together with its tick spacing.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { ChartRectangle, ChartTransform, GridLineSet, TickLabelSet } from "scenerystack/bamboo";
import { type Range, toFixed } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { Orientation } from "scenerystack/phet-core";
import { Node, Text } from "scenerystack/scenery";
import IsingModelColors from "../../IsingModelColors.js";
import { FONTS } from "../../IsingModelConstants.js";

const LEFT_GUTTER = 50;
const BOTTOM_GUTTER = 36;
const TOP_GUTTER = 8;
const RIGHT_GUTTER = 14;

export type GraphAxis = { range: Range; tickSpacing: number; decimalPlaces: number };

export type GraphFrameOptions = {
  width: number;
  height: number;
  xAxis: GraphAxis;
  yAxis: GraphAxis;
  xTitle: TReadOnlyProperty<string>;
  yTitle: TReadOnlyProperty<string>;
};

export class GraphFrameNode extends Node {
  public readonly chartTransform: ChartTransform;
  public readonly plotWidth: number;
  public readonly plotHeight: number;
  /** Add plots here, in the chart transform's view coordinates. */
  public readonly plotLayer: Node;

  private readonly horizontalGrid: GridLineSet;
  private readonly verticalGrid: GridLineSet;
  private readonly xLabels: TickLabelSet;
  private readonly yLabels: TickLabelSet;
  private xDecimals: number;
  private yDecimals: number;
  private readonly disposeGraphFrameNode: () => void;

  public constructor(options: GraphFrameOptions) {
    super();
    const { width, height, xAxis, yAxis } = options;
    this.plotWidth = width - LEFT_GUTTER - RIGHT_GUTTER;
    this.plotHeight = height - BOTTOM_GUTTER - TOP_GUTTER;
    this.xDecimals = xAxis.decimalPlaces;
    this.yDecimals = yAxis.decimalPlaces;
    this.chartTransform = new ChartTransform({
      viewWidth: this.plotWidth,
      viewHeight: this.plotHeight,
      modelXRange: xAxis.range,
      modelYRange: yAxis.range,
    });
    const label = (value: number, decimals: number) =>
      new Text(toFixed(value, decimals), { font: FONTS.SMALL, fill: IsingModelColors.textColorProperty });
    const background = new ChartRectangle(this.chartTransform, {
      fill: IsingModelColors.graphBackgroundColorProperty,
      stroke: IsingModelColors.graphAxisColorProperty,
    });
    const gridOptions = { stroke: IsingModelColors.graphGridColorProperty };
    this.horizontalGrid = new GridLineSet(this.chartTransform, Orientation.VERTICAL, yAxis.tickSpacing, gridOptions);
    this.verticalGrid = new GridLineSet(this.chartTransform, Orientation.HORIZONTAL, xAxis.tickSpacing, gridOptions);
    this.xLabels = new TickLabelSet(this.chartTransform, Orientation.HORIZONTAL, xAxis.tickSpacing, {
      edge: "min",
      createLabel: (value: number) => label(value, this.xDecimals),
    });
    this.yLabels = new TickLabelSet(this.chartTransform, Orientation.VERTICAL, yAxis.tickSpacing, {
      edge: "min",
      createLabel: (value: number) => label(value, this.yDecimals),
    });
    this.plotLayer = new Node({ clipArea: Shape.rect(0, 0, this.plotWidth, this.plotHeight) });
    const plotArea = new Node({
      x: LEFT_GUTTER,
      y: TOP_GUTTER,
      children: [background, this.horizontalGrid, this.verticalGrid, this.plotLayer, this.xLabels, this.yLabels],
    });
    const xTitle = new Text(options.xTitle, {
      font: FONTS.LABEL,
      fill: IsingModelColors.textColorProperty,
      maxWidth: this.plotWidth,
    });
    xTitle.localBoundsProperty.link(() => {
      xTitle.centerX = LEFT_GUTTER + this.plotWidth / 2;
      xTitle.bottom = height;
    });
    const yTitle = new Text(options.yTitle, {
      font: FONTS.LABEL,
      fill: IsingModelColors.textColorProperty,
      rotation: -Math.PI / 2,
      maxWidth: this.plotHeight,
    });
    yTitle.localBoundsProperty.link(() => {
      yTitle.left = 0;
      yTitle.centerY = TOP_GUTTER + this.plotHeight / 2;
    });
    this.children = [plotArea, xTitle, yTitle];
    this.disposeGraphFrameNode = () => {
      xTitle.dispose();
      yTitle.dispose();
      this.horizontalGrid.dispose();
      this.verticalGrid.dispose();
      this.xLabels.dispose();
      this.yLabels.dispose();
      background.dispose();
      this.chartTransform.dispose();
    };
  }

  public setXAxis({ range, tickSpacing, decimalPlaces }: GraphAxis): void {
    this.xDecimals = decimalPlaces;
    this.chartTransform.setModelXRange(range);
    this.verticalGrid.setSpacing(tickSpacing);
    this.xLabels.setSpacing(tickSpacing);
  }

  public setYAxis({ range, tickSpacing, decimalPlaces }: GraphAxis): void {
    this.yDecimals = decimalPlaces;
    this.chartTransform.setModelYRange(range);
    this.horizontalGrid.setSpacing(tickSpacing);
    this.yLabels.setSpacing(tickSpacing);
    // Labels are cached by value, so a new number of decimals needs new ones.
    this.yLabels.invalidateTickLabelSet();
  }

  public override dispose(): void {
    this.disposeGraphFrameNode();
    super.dispose();
  }
}
