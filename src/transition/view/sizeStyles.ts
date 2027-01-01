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

type MarkerKind = "circle" | "square" | "triangle" | "diamond" | "invertedTriangle" | "cross" | "star";

const STAR_POINTS = 5;

export const SIZE_STYLES: Readonly<
  Record<TransitionSize, { readonly color: ProfileColorProperty; readonly marker: MarkerKind }>
> = {
  8: { color: IsingModelColors.size8ColorProperty, marker: "circle" },
  16: { color: IsingModelColors.size16ColorProperty, marker: "square" },
  32: { color: IsingModelColors.size32ColorProperty, marker: "triangle" },
  64: { color: IsingModelColors.size64ColorProperty, marker: "diamond" },
  128: { color: IsingModelColors.size128ColorProperty, marker: "invertedTriangle" },
  256: { color: IsingModelColors.size256ColorProperty, marker: "cross" },
  512: { color: IsingModelColors.size512ColorProperty, marker: "star" },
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
  } else if (kind === "invertedTriangle") {
    shape
      .moveTo(x, y + 1.2 * radius)
      .lineTo(x + 1.1 * radius, y - 0.8 * radius)
      .lineTo(x - 1.1 * radius, y - 0.8 * radius)
      .close();
  } else if (kind === "cross") {
    const arm = 1.2 * radius;
    const half = 0.4 * radius;
    shape.rect(x - arm, y - half, 2 * arm, 2 * half).rect(x - half, y - arm, 2 * half, 2 * arm);
  } else if (kind === "star") {
    for (let i = 0; i < 2 * STAR_POINTS; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / STAR_POINTS;
      const distance = (i % 2 === 0 ? 1.45 : 0.65) * radius;
      const px = x + distance * Math.cos(angle);
      const py = y + distance * Math.sin(angle);
      if (i === 0) {
        shape.moveTo(px, py);
      } else {
        shape.lineTo(px, py);
      }
    }
    shape.close();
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
