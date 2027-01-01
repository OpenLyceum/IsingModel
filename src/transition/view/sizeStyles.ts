/**
 * sizeStyles.ts
 *
 * Color and marker shape of each lattice size. The shape repeats what the color
 * says, for readers who cannot tell the colors apart.
 */

import type { Vector2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import type { ProfileColorProperty } from "scenerystack/scenery";
import IsingModelColors from "../../IsingModelColors.js";
import type { TransitionSize } from "../../IsingModelConstants.js";

type MarkerKind = "circle" | "square" | "triangle" | "diamond";

export const SIZE_STYLES: Readonly<
  Record<TransitionSize, { readonly color: ProfileColorProperty; readonly marker: MarkerKind }>
> = {
  8: { color: IsingModelColors.size8ColorProperty, marker: "circle" },
  16: { color: IsingModelColors.size16ColorProperty, marker: "square" },
  32: { color: IsingModelColors.size32ColorProperty, marker: "triangle" },
  64: { color: IsingModelColors.size64ColorProperty, marker: "diamond" },
};

/** Add one marker centered at a point. */
export function addMarker(shape: Shape, { x, y }: Vector2, kind: MarkerKind, radius: number): void {
  if (kind === "circle") {
    shape.moveTo(x + radius, y).arc(x, y, radius, 0, 2 * Math.PI, false);
  } else if (kind === "square") {
    const half = radius * 0.9;
    shape.rect(x - half, y - half, 2 * half, 2 * half);
  } else if (kind === "triangle") {
    shape
      .moveTo(x, y - 1.2 * radius)
      .lineTo(x + 1.1 * radius, y + 0.8 * radius)
      .lineTo(x - 1.1 * radius, y + 0.8 * radius)
      .close();
  } else {
    shape
      .moveTo(x, y - 1.3 * radius)
      .lineTo(x + 1.3 * radius, y)
      .lineTo(x, y + 1.3 * radius)
      .lineTo(x - 1.3 * radius, y)
      .close();
  }
}

/** A single marker on its own, for the table. */
export function createMarkerShape(kind: MarkerKind, center: Vector2, radius: number): Shape {
  const shape = new Shape();
  addMarker(shape, center, kind, radius);
  return shape;
}
