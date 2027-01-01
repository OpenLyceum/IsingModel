/**
 * IsingControls.ts
 *
 * Factories for the controls every screen's panel uses, so they share fonts,
 * colors, sizing and accessibility wiring.
 */

import type { Property, TReadOnlyProperty } from "scenerystack/axon";
import { Dimension2, type Range } from "scenerystack/dot";
import { type Node, Text, VBox } from "scenerystack/scenery";
import { NumberControl } from "scenerystack/scenery-phet";
import {
  type AquaRadioButtonGroupItem,
  Checkbox,
  RectangularRadioButtonGroup,
  type RectangularRadioButtonGroupItem,
  VerticalAquaRadioButtonGroup,
} from "scenerystack/sun";
import IsingModelColors from "../../IsingModelColors.js";
import { CONTROL_PANEL_WIDTH, CONTROL_SPACING, FONTS } from "../../IsingModelConstants.js";
import { FLAT_RECTANGULAR_BUTTON_OPTIONS } from "../IsingModelButtonOptions.js";

/** Width available to content inside a control panel. */
const PANEL_CONTENT_WIDTH = CONTROL_PANEL_WIDTH - 24;

/** Rows with more buttons than this use tighter margins to fit the panel. */
const COMPACT_ROW_THRESHOLD = 4;

export type NumberControlSpec = {
  title: TReadOnlyProperty<string>;
  property: Property<number>;
  range: Range;
  delta: number;
  decimalPlaces: number;
  /** Pattern with a {{value}} placeholder, e.g. "{{value}} m/s". */
  valuePattern?: TReadOnlyProperty<string>;
  helpText: TReadOnlyProperty<string>;
  /** Whether valuePattern contains RichText markup such as <sup>. */
  useRichText?: boolean;
  /** Values the slider may take now, when narrower than `range`. */
  enabledRangeProperty?: TReadOnlyProperty<Range>;
};

export function createNumberControl(spec: NumberControlSpec): NumberControl {
  return new NumberControl(
    new Text(spec.title, {
      font: FONTS.LABEL,
      fill: IsingModelColors.textColorProperty,
      maxWidth: PANEL_CONTENT_WIDTH * 0.6,
    }),
    spec.property,
    spec.range,
    {
      delta: spec.delta,
      layoutFunction: NumberControl.createLayoutFunction4({ verticalSpacing: 4 }),
      numberDisplayOptions: {
        decimalPlaces: spec.decimalPlaces,
        ...(spec.valuePattern ? { valuePattern: spec.valuePattern } : {}),
        useRichText: spec.useRichText ?? false,
        textOptions: { font: FONTS.READOUT },
        maxWidth: PANEL_CONTENT_WIDTH * 0.4,
      },
      sliderOptions: {
        trackSize: new Dimension2(PANEL_CONTENT_WIDTH - 60, 3),
        thumbSize: new Dimension2(13, 22),
        keyboardStep: spec.delta,
        // Whole-number controls cannot take a finer step.
        shiftKeyboardStep: spec.decimalPlaces === 0 ? spec.delta : spec.delta / 5,
      },
      arrowButtonOptions: FLAT_RECTANGULAR_BUTTON_OPTIONS,
      accessibleName: spec.title,
      accessibleHelpText: spec.helpText,
      ...(spec.enabledRangeProperty ? { enabledRangeProperty: spec.enabledRangeProperty } : {}),
    },
  );
}

export function createCheckbox(
  property: Property<boolean>,
  label: TReadOnlyProperty<string>,
  helpText: TReadOnlyProperty<string>,
  enabledProperty?: TReadOnlyProperty<boolean>,
): Checkbox {
  const text = new Text(label, {
    font: FONTS.LABEL,
    fill: IsingModelColors.textColorProperty,
    maxWidth: PANEL_CONTENT_WIDTH - 40,
  });
  return new Checkbox(property, text, {
    boxWidth: 16,
    checkboxColor: IsingModelColors.textColorProperty,
    checkboxColorBackground: IsingModelColors.panelBackgroundColorProperty,
    accessibleName: label,
    accessibleHelpText: helpText,
    ...(enabledProperty ? { enabledProperty } : {}),
  });
}

export function createRadioGroup<T>(
  property: Property<T>,
  items: ReadonlyArray<{ value: T; label: TReadOnlyProperty<string> }>,
  accessibleName: TReadOnlyProperty<string>,
  helpText: TReadOnlyProperty<string>,
): VerticalAquaRadioButtonGroup<T> {
  const groupItems: AquaRadioButtonGroupItem<T>[] = items.map((item) => ({
    value: item.value,
    createNode: () =>
      new Text(item.label, {
        font: FONTS.LABEL,
        fill: IsingModelColors.textColorProperty,
        maxWidth: PANEL_CONTENT_WIDTH - 30,
      }),
    options: { accessibleName: item.label },
  }));
  return new VerticalAquaRadioButtonGroup(property, groupItems, {
    spacing: 6,
    radioButtonOptions: { radius: 7 },
    accessibleName,
    accessibleHelpText: helpText,
  });
}

/** Bold section heading inside a panel. */
export function createHeading(label: TReadOnlyProperty<string>): Text {
  return new Text(label, {
    font: FONTS.TITLE,
    fill: IsingModelColors.accentColorProperty,
    maxWidth: PANEL_CONTENT_WIDTH,
  });
}

/** Stacks panel rows with the shared spacing. */
export function panelColumn(children: Node[]): VBox {
  return new VBox({ spacing: CONTROL_SPACING, align: "left", children });
}

/** A titled row of small rectangular buttons, one per allowed whole-number value. */
export function createValueButtonRow(
  property: Property<number>,
  values: readonly number[],
  title: TReadOnlyProperty<string>,
  helpText: TReadOnlyProperty<string>,
): VBox {
  const compact = values.length > COMPACT_ROW_THRESHOLD;
  const items: RectangularRadioButtonGroupItem<number>[] = values.map((value) => ({
    value,
    createNode: () =>
      new Text(`${value}`, { font: FONTS.LABEL, fill: IsingModelColors.controlSurfaceTextColorProperty }),
    options: { accessibleName: `${value}` },
  }));
  const group = new RectangularRadioButtonGroup(property, items, {
    orientation: "horizontal",
    spacing: compact ? 4 : 6,
    radioButtonOptions: {
      baseColor: IsingModelColors.controlSurfaceColorProperty,
      xMargin: compact ? 5 : 9,
      yMargin: 4,
      buttonAppearanceStrategyOptions: {
        selectedStroke: IsingModelColors.accentColorProperty,
        selectedLineWidth: 3.5,
        // The default fades unselected buttons, which then look disabled.
        deselectedButtonOpacity: 1,
      },
      contentAppearanceStrategyOptions: { deselectedContentOpacity: 1 },
    },
    accessibleName: title,
    accessibleHelpText: helpText,
    maxWidth: PANEL_CONTENT_WIDTH,
  });
  return new VBox({
    align: "left",
    spacing: 4,
    children: [
      new Text(title, {
        font: FONTS.LABEL,
        fill: IsingModelColors.textColorProperty,
        maxWidth: PANEL_CONTENT_WIDTH,
      }),
      group,
    ],
  });
}
