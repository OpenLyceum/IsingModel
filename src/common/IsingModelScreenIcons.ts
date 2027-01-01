/**
 * IsingModelScreenIcons.ts
 *
 * Programmatic home-screen / navigation-bar icons for each screen, drawn on the
 * standard 548 × 373 canvas with IsingModelColors: a spin with its four neighbors,
 * a lattice cooled from random spins, and a magnetization curve with a
 * susceptibility peak.
 */
import { Shape } from "scenerystack/kite";
import { Line, Node, Path, Rectangle } from "scenerystack/scenery";
import { ArrowNode } from "scenerystack/scenery-phet";
import { ScreenIcon } from "scenerystack/sim";
import IsingModelColors from "../IsingModelColors.js";
import { spontaneousMagnetization } from "./model/ExactIsing.js";
import { IsingLattice } from "./model/IsingLattice.js";
import { SpinRandom } from "./model/SpinRandom.js";

const W = 548;
const H = 373;

function background(): Rectangle {
  return new Rectangle(0, 0, W, H, { fill: IsingModelColors.backgroundColorProperty });
}

function iconFrom(...children: Node[]): ScreenIcon {
  return new ScreenIcon(new Node({ children: [background(), ...children] }), {
    maxIconWidthProportion: 1,
    maxIconHeightProportion: 1,
    fill: IsingModelColors.backgroundColorProperty,
  });
}

export function createNeighborsIcon(): ScreenIcon {
  const cell = 108;
  const spin = (column: number, row: number, up: boolean) => {
    const x = W / 2 + column * (cell + 10);
    const y = H / 2 + row * (cell + 10);
    return new Node({
      children: [
        new Rectangle(x - cell / 2, y - cell / 2, cell, cell, {
          cornerRadius: 10,
          fill: up ? IsingModelColors.spinUpColorProperty : IsingModelColors.spinDownColorProperty,
        }),
        new ArrowNode(x, y + (up ? 36 : -36), x, y - (up ? 36 : -36), {
          headWidth: 48,
          headHeight: 34,
          tailWidth: 18,
          stroke: null,
          fill: up ? IsingModelColors.spinUpArrowColorProperty : IsingModelColors.spinDownArrowColorProperty,
        }),
      ],
    });
  };
  const selection = new Rectangle(W / 2 - cell / 2 - 5, H / 2 - cell / 2 - 5, cell + 10, cell + 10, {
    cornerRadius: 12,
    stroke: IsingModelColors.selectionColorProperty,
    lineWidth: 12,
  });
  return iconFrom(
    spin(0, -1, true),
    spin(1, 0, false),
    spin(0, 1, true),
    spin(-1, 0, true),
    spin(0, 0, true),
    selection,
  );
}

export function createDomainsIcon(): ScreenIcon {
  const size = 36;
  const random = new SpinRandom(4);
  const lattice = new IsingLattice(size);
  lattice.randomize(random);
  for (let i = 0; i < 25; i++) {
    lattice.metropolisSweep(1.5, random);
  }
  const cell = W / size;
  const up = new Shape();
  lattice.spins.forEach((spin, site) => {
    const row = Math.floor(site / size);
    if (spin === 1 && (row + 1) * cell <= H + cell) {
      up.rect((site % size) * cell, row * cell, cell, cell);
    }
  });
  return iconFrom(
    new Rectangle(0, 0, W, H, { fill: IsingModelColors.spinDownColorProperty }),
    new Path(up, { fill: IsingModelColors.spinUpColorProperty, clipArea: Shape.rect(0, 0, W, H) }),
  );
}

export function createTransitionIcon(): ScreenIcon {
  const left = 60;
  const right = 500;
  const bottom = 320;
  const height = 250;
  const [minT, maxT] = [1.6, 3.2];
  const magnetization = new Shape();
  const peak = new Shape();
  const steps = 400;
  for (let i = 0; i <= steps; i++) {
    const temperature = minT + ((maxT - minT) * i) / steps;
    const x = left + ((right - left) * i) / steps;
    const m = bottom - height * spontaneousMagnetization(temperature);
    const p = bottom - 20 - (height - 40) / (1 + ((temperature - 2.3) / 0.12) ** 2);
    if (i === 0) {
      magnetization.moveTo(x, m);
      peak.moveTo(x, p);
    } else {
      magnetization.lineTo(x, m);
      peak.lineTo(x, p);
    }
  }
  const axisOptions = { stroke: IsingModelColors.graphAxisColorProperty, lineWidth: 8 };
  return iconFrom(
    new Line(left, 40, left, bottom + 4, axisOptions),
    new Line(left, bottom + 4, right, bottom + 4, axisOptions),
    new Path(magnetization, { stroke: IsingModelColors.size8ColorProperty, lineWidth: 12 }),
    new Path(peak, { stroke: IsingModelColors.size32ColorProperty, lineWidth: 12 }),
  );
}
