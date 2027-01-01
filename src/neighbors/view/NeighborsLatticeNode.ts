/**
 * NeighborsLatticeNode.ts
 *
 * The 6 × 6 lattice as large squares with arrows, one faded border of cells that
 * repeats the opposite edges, the outline of the selected spin and its four bonds.
 * Once the prediction is checked, aligned bonds turn solid in the success color
 * and opposed ones dashed in the warning color.
 *
 * The lattice is a single stop in the traversal order: arrow keys move the
 * selection, and a press selects the spin under the pointer.
 */

import { Multilink } from "scenerystack/axon";
import { Shape } from "scenerystack/kite";
import { StringUtils } from "scenerystack/phetcommon";
import { KeyboardListener, Line, Node, Path, Rectangle, type SceneryEvent } from "scenerystack/scenery";
import IsingModelHotkeyData from "../../common/IsingModelHotkeyData.js";
import IsingModelColors from "../../IsingModelColors.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { NeighborsModel } from "../model/NeighborsModel.js";
import { describeSelection } from "./neighborsDescriptions.js";

const BORDER_OPACITY = 0.4;
const CELL_GAP = 3;
/** Ends of a bond line, as distances from the selected spin in cell widths. */
const BOND_START = 0.34;
const BOND_END = 0.68;

/** An up arrow centered on the origin for a cell of side 1. */
const ARROW = new Shape()
  .moveTo(0, -0.3)
  .lineTo(0.2, -0.04)
  .lineTo(0.07, -0.04)
  .lineTo(0.07, 0.3)
  .lineTo(-0.07, 0.3)
  .lineTo(-0.07, -0.04)
  .lineTo(-0.2, -0.04)
  .close();

export class NeighborsLatticeNode extends Node {
  private readonly disposeNeighborsLatticeNode: () => void;

  public constructor(model: NeighborsModel, sideLength: number) {
    const a11y = StringManager.getInstance().getNeighborsA11yStrings();
    super({
      tagName: "div",
      ariaRole: "application",
      focusable: true,
      cursor: "pointer",
      accessibleName: a11y.controls.latticeStringProperty,
      accessibleHelpText: a11y.controls.latticeHelpStringProperty,
    });
    const { size } = model.lattice;
    const cell = sideLength / (size + 2);
    const center = (index: number) => (index + 1.5) * cell;

    // ── Cells, including the border that repeats the opposite edges ─────────────
    const cells: { site: number; square: Rectangle; arrow: Path }[] = [];
    const border = new Node({ opacity: BORDER_OPACITY });
    const interior = new Node();
    for (let row = -1; row <= size; row++) {
      for (let column = -1; column <= size; column++) {
        const rowOutside = row < 0 || row === size;
        const columnOutside = column < 0 || column === size;
        if (rowOutside && columnOutside) {
          continue;
        }
        const site = ((row + size) % size) * size + ((column + size) % size);
        const square = new Rectangle(
          center(column) - (cell - CELL_GAP) / 2,
          center(row) - (cell - CELL_GAP) / 2,
          cell - CELL_GAP,
          cell - CELL_GAP,
          { cornerRadius: 3 },
        );
        const arrow = new Path(ARROW, { scale: cell, x: center(column), y: center(row) });
        const layer = rowOutside || columnOutside ? border : interior;
        layer.addChild(square);
        layer.addChild(arrow);
        cells.push({ site, square, arrow });
      }
    }
    const frame = new Rectangle(cell, cell, size * cell, size * cell, {
      stroke: IsingModelColors.latticeStrokeColorProperty,
      lineWidth: 1.5,
    });

    // ── Selection ───────────────────────────────────────────────────────────────
    const outline = new Rectangle(-cell / 2, -cell / 2, cell, cell, {
      cornerRadius: 4,
      stroke: IsingModelColors.selectionColorProperty,
      lineWidth: 5,
    });
    // Above, right, below, left: the order of IsingLattice.neighborsOf.
    const directions = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const;
    const bondLine = ([x, y]: readonly [number, number], lineWidth: number, overhang: number) =>
      new Line(
        x * (BOND_START - overhang) * cell,
        y * (BOND_START - overhang) * cell,
        x * (BOND_END + overhang) * cell,
        y * (BOND_END + overhang) * cell,
        { lineWidth },
      );
    const bondLines = directions.map((direction) => bondLine(direction, 7, 0));
    // A dark or light casing keeps the bonds visible on both spin colors.
    const bondCasings = directions.map((direction) => bondLine(direction, 13, 0.05));
    for (const casing of bondCasings) {
      casing.stroke = IsingModelColors.backgroundColorProperty;
    }
    const selection = new Node({ pickable: false, children: [outline, ...bondCasings, ...bondLines] });
    this.children = [border, interior, frame, selection];

    const updateSelection = () => {
      const site = model.selectedSiteProperty.value;
      selection.x = center(site % size);
      selection.y = center(Math.floor(site / size));
      const neighbors = model.lattice.neighborsOf(site);
      bondLines.forEach((line, index) => {
        const aligned = model.lattice.spins[neighbors[index] as number] === model.lattice.spins[site];
        const checked = model.checkedProperty.value;
        line.stroke = checked
          ? aligned
            ? IsingModelColors.successColorProperty
            : IsingModelColors.warningColorProperty
          : IsingModelColors.bondColorProperty;
        line.lineDash = checked && !aligned ? [6, 3] : [];
      });
    };
    const selectionMultilink = Multilink.multilink(
      [model.selectedSiteProperty, model.checkedProperty],
      updateSelection,
    );
    const updateSpins = () => {
      for (const { site, square, arrow } of cells) {
        const up = model.lattice.spins[site] === 1;
        square.fill = up ? IsingModelColors.spinUpColorProperty : IsingModelColors.spinDownColorProperty;
        arrow.fill = up ? IsingModelColors.spinUpArrowColorProperty : IsingModelColors.spinDownArrowColorProperty;
        arrow.rotation = up ? 0 : Math.PI;
      }
      updateSelection();
    };
    model.latticeChangedEmitter.addListener(updateSpins);
    updateSpins();

    // ── Input ───────────────────────────────────────────────────────────────────
    const speakSelection = () =>
      this.addAccessibleContextResponse(
        StringUtils.fillIn(a11y.responses.selectedPatternStringProperty, describeSelection(model)),
      );
    const pressListener = {
      down: (event: SceneryEvent) => {
        if (!event.canStartPress()) {
          return;
        }
        const point = this.globalToLocalPoint(event.pointer.point);
        const column = Math.floor(point.x / cell) - 1;
        const row = Math.floor(point.y / cell) - 1;
        // The faded border shows real spins of the opposite edge, so it can be used to select them.
        const rowOutside = row < 0 || row >= size;
        const columnOutside = column < 0 || column >= size;
        if (!(rowOutside && columnOutside)) {
          model.select(((row + size) % size) * size + ((column + size) % size));
          speakSelection();
        }
      },
    };
    const keyboardListener = new KeyboardListener({
      keyStringProperties: IsingModelHotkeyData.MOVE_SELECTION.keyStringProperties,
      fireOnHold: true,
      fire: (_event, key) => {
        if (key === "arrowUp" || key === "arrowDown") {
          model.moveSelection(key === "arrowUp" ? -1 : 1, 0);
        } else {
          model.moveSelection(0, key === "arrowLeft" ? -1 : 1);
        }
        speakSelection();
      },
    });
    this.addInputListener(pressListener);
    this.addInputListener(keyboardListener);
    this.disposeNeighborsLatticeNode = () => {
      selectionMultilink.dispose();
      model.latticeChangedEmitter.removeListener(updateSpins);
      keyboardListener.dispose();
      for (const { square, arrow } of cells) {
        square.dispose();
        arrow.dispose();
      }
      for (const line of [...bondCasings, ...bondLines]) {
        line.dispose();
      }
      outline.dispose();
      frame.dispose();
    };
  }

  public override dispose(): void {
    this.disposeNeighborsLatticeNode();
    super.dispose();
  }
}
