/**
 * SweepGraphNode.ts
 *
 * The selected quantity against temperature, one curve per lattice size. Error
 * bars show the standard error of the mean once a size has repeated sweeps. The
 * student's estimate is a shaded band; after a check, the exact result can be
 * shown on top.
 */

import { DerivedProperty, Multilink } from "scenerystack/axon";
import { Range, Vector2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { Line, Path, Rectangle } from "scenerystack/scenery";
import { CRITICAL_TEMPERATURE, spontaneousMagnetization } from "../../common/model/ExactIsing.js";
import { type GraphAxis, GraphFrameNode } from "../../common/view/GraphFrameNode.js";
import IsingModelColors from "../../IsingModelColors.js";
import { TRANSITION_SIZES, TRANSITION_TEMPERATURE_RANGE } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { TransitionModel } from "../model/TransitionModel.js";
import { addMarker, SIZE_STYLES } from "./sizeStyles.js";

const MARKER_RADIUS = 3.2;
const EXACT_CURVE_STEPS = 400;
const UNIT_AXIS: GraphAxis = { range: new Range(0, 1.05), tickSpacing: 0.25, decimalPlaces: 2 };
/** Smallest top of the susceptibility and heat-capacity axes. */
const MINIMUM_TOP = 1;

/** An axis from 0 past `max` with a round tick spacing of 1, 2 or 5 × 10ⁿ. */
function axisFor(max: number): GraphAxis {
  const top = Math.max(max * 1.08, MINIMUM_TOP);
  const rough = top / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const multiple = [1, 2, 5, 10].find((candidate) => candidate * power >= rough) ?? 10;
  const tickSpacing = multiple * power;
  return { range: new Range(0, top), tickSpacing, decimalPlaces: tickSpacing < 1 ? 1 : 0 };
}

export class SweepGraphNode extends GraphFrameNode {
  private readonly disposeSweepGraphNode: () => void;

  public constructor(model: TransitionModel, width: number, height: number) {
    const strings = StringManager.getInstance().getTransitionStrings();
    const yTitleProperty = new DerivedProperty(
      [
        model.quantityProperty,
        model.scalePeaksProperty,
        strings.magnetizationAxisStringProperty,
        strings.susceptibilityAxisStringProperty,
        strings.heatCapacityAxisStringProperty,
        strings.scaledAxisStringProperty,
      ],
      (quantity, scaled, magnetization, susceptibility, heatCapacity, fraction) =>
        quantity === "magnetization"
          ? magnetization
          : scaled
            ? fraction
            : quantity === "susceptibility"
              ? susceptibility
              : heatCapacity,
    );
    super({
      width,
      height,
      xAxis: { range: TRANSITION_TEMPERATURE_RANGE, tickSpacing: 0.2, decimalPlaces: 1 },
      yAxis: UNIT_AXIS,
      xTitle: strings.temperatureAxisStringProperty,
      yTitle: yTitleProperty,
    });
    const { chartTransform, plotHeight } = this;
    const toView = (temperature: number, value: number) =>
      chartTransform.modelToViewPosition(new Vector2(temperature, value));

    // ── Estimate and exact result ───────────────────────────────────────────────
    const band = new Rectangle(0, 0, 0, plotHeight, { fill: IsingModelColors.estimateBandColorProperty });
    const estimateLine = new Line(0, 0, 0, plotHeight, {
      stroke: IsingModelColors.estimateLineColorProperty,
      lineWidth: 1.5,
      lineDash: [6, 4],
    });
    const bandMultilink = Multilink.multilink(
      [model.estimateProperty, model.uncertaintyProperty],
      (estimate, uncertainty) => {
        const left = toView(estimate - uncertainty, 0).x;
        band.setRect(left, 0, toView(estimate + uncertainty, 0).x - left, plotHeight);
        estimateLine.x = toView(estimate, 0).x;
      },
    );
    const criticalX = toView(CRITICAL_TEMPERATURE, 0).x;
    const exactLine = new Line(criticalX, 0, criticalX, plotHeight, {
      stroke: IsingModelColors.exactColorProperty,
      lineWidth: 2,
      visibleProperty: model.showExactProperty,
    });
    const exactCurveVisibleProperty = new DerivedProperty(
      [model.showExactProperty, model.quantityProperty],
      (show, quantity) => show && quantity === "magnetization",
    );
    const exactCurve = new Path(null, {
      stroke: IsingModelColors.exactColorProperty,
      lineWidth: 2,
      visibleProperty: exactCurveVisibleProperty,
    });

    // ── One line, marker set and error-bar set per size ─────────────────────────
    const curves = TRANSITION_SIZES.map((size) => {
      const { color } = SIZE_STYLES[size];
      return {
        size,
        line: new Path(null, { stroke: color, lineWidth: 1.5 }),
        errorBars: new Path(null, { stroke: color, lineWidth: 1.5 }),
        markers: new Path(null, { fill: color }),
      };
    });
    this.plotLayer.children = [
      band,
      estimateLine,
      exactLine,
      exactCurve,
      ...curves.flatMap(({ line, errorBars, markers }) => [line, errorBars, markers]),
    ];

    const update = () => {
      const quantity = model.quantityProperty.value;
      const scaled = model.scalePeaksProperty.value && quantity !== "magnetization";
      const data = curves.map(({ size }) => {
        const curve = model.curveFor(size, quantity);
        const peak = Math.max(0, ...curve.map((point) => point.mean));
        return { curve, scale: scaled && peak > 0 ? 1 / peak : 1 };
      });
      const highest = Math.max(
        0,
        ...data.flatMap(({ curve }) => curve.map((point) => point.mean + (point.standardError ?? 0))),
      );
      this.setYAxis(quantity === "magnetization" || scaled ? UNIT_AXIS : axisFor(highest));
      curves.forEach(({ size, line, errorBars, markers }, index) => {
        const { curve, scale } = data[index] as (typeof data)[number];
        const lineShape = new Shape();
        const markerShape = new Shape();
        const errorShape = new Shape();
        curve.forEach(({ temperature, mean, standardError }, pointIndex) => {
          const position = toView(temperature, mean * scale);
          if (pointIndex === 0) {
            lineShape.moveToPoint(position);
          } else {
            lineShape.lineToPoint(position);
          }
          addMarker(markerShape, position, SIZE_STYLES[size].marker, MARKER_RADIUS);
          if (standardError !== null) {
            errorShape.moveToPoint(toView(temperature, (mean - standardError) * scale));
            errorShape.lineToPoint(toView(temperature, (mean + standardError) * scale));
          }
        });
        line.shape = lineShape;
        markers.shape = markerShape;
        errorBars.shape = errorShape;
      });
      if (quantity === "magnetization") {
        // Steps in |m|'s own steep region would be too coarse, so include T_c itself.
        const exactShape = new Shape();
        const { min, max } = TRANSITION_TEMPERATURE_RANGE;
        for (let i = 0; i <= EXACT_CURVE_STEPS; i++) {
          const temperature = min + ((CRITICAL_TEMPERATURE - min) * i) / EXACT_CURVE_STEPS;
          const position = toView(temperature, spontaneousMagnetization(temperature));
          if (i === 0) {
            exactShape.moveToPoint(position);
          } else {
            exactShape.lineToPoint(position);
          }
        }
        exactCurve.shape = exactShape.lineToPoint(toView(max, 0));
      }
    };
    const dataMultilink = Multilink.multilink([model.quantityProperty, model.scalePeaksProperty], update);
    model.dataChangedEmitter.addListener(update);
    this.disposeSweepGraphNode = () => {
      model.dataChangedEmitter.removeListener(update);
      dataMultilink.dispose();
      bandMultilink.dispose();
      for (const node of [...this.plotLayer.children]) {
        node.dispose();
      }
      exactCurveVisibleProperty.dispose();
    };
    this.disposeEmitter.addListener(() => yTitleProperty.dispose());
  }

  public override dispose(): void {
    this.disposeSweepGraphNode();
    super.dispose();
  }
}
