/**
 * SpinLatticeNode.ts
 *
 * Paints a whole lattice of spins on one canvas as up-colored and down-colored
 * squares. The source is looked up on every paint because models replace their
 * lattice when its size changes.
 */

import { Bounds2 } from "scenerystack/dot";
import { CanvasNode, Node, Rectangle } from "scenerystack/scenery";
import IsingModelColors from "../../IsingModelColors.js";

const OPAQUE = 255;

export type SpinSource = { readonly size: number; readonly spins: Int8Array };

class SpinCanvas extends CanvasNode {
  private readonly getSource: () => SpinSource | null;
  private readonly sideLength: number;
  /** One pixel per spin, scaled up when drawn so that no seams show between cells. */
  private readonly bitmap = document.createElement("canvas");

  public constructor(getSource: () => SpinSource | null, sideLength: number) {
    super({ canvasBounds: new Bounds2(0, 0, sideLength, sideLength), pickable: false });
    this.getSource = getSource;
    this.sideLength = sideLength;
  }

  public override paintCanvas(context: CanvasRenderingContext2D): void {
    const source = this.getSource();
    if (!source) {
      return;
    }
    const { size, spins } = source;
    const { bitmap } = this;
    if (bitmap.width !== size) {
      bitmap.width = size;
      bitmap.height = size;
    }
    const bitmapContext = bitmap.getContext("2d");
    if (!bitmapContext) {
      return;
    }
    const up = IsingModelColors.spinUpColorProperty.value;
    const down = IsingModelColors.spinDownColorProperty.value;
    const image = bitmapContext.createImageData(size, size);
    for (let site = 0; site < spins.length; site++) {
      const color = spins[site] === 1 ? up : down;
      image.data[4 * site] = color.red;
      image.data[4 * site + 1] = color.green;
      image.data[4 * site + 2] = color.blue;
      image.data[4 * site + 3] = OPAQUE;
    }
    bitmapContext.putImageData(image, 0, 0);
    // Cells stay sharp when enlarged; when several spins share a pixel, averaging avoids moiré patterns.
    context.imageSmoothingEnabled = size > this.sideLength;
    context.drawImage(bitmap, 0, 0, this.sideLength, this.sideLength);
  }
}

export class SpinLatticeNode extends Node {
  private readonly canvas: SpinCanvas;
  private readonly disposeSpinLatticeNode: () => void;

  /** @param getSource - the spins to draw, or null for an empty frame */
  public constructor(getSource: () => SpinSource | null, sideLength: number) {
    super();
    this.canvas = new SpinCanvas(getSource, sideLength);
    this.children = [
      new Rectangle(0, 0, sideLength, sideLength, {
        fill: IsingModelColors.graphBackgroundColorProperty,
        stroke: IsingModelColors.latticeStrokeColorProperty,
      }),
      this.canvas,
    ];
    const repaint = () => this.canvas.invalidatePaint();
    IsingModelColors.spinUpColorProperty.link(repaint);
    IsingModelColors.spinDownColorProperty.link(repaint);
    this.disposeSpinLatticeNode = () => {
      IsingModelColors.spinUpColorProperty.unlink(repaint);
      IsingModelColors.spinDownColorProperty.unlink(repaint);
      this.canvas.dispose();
    };
  }

  /** Call after the spins change. */
  public update(): void {
    this.canvas.invalidatePaint();
  }

  public override dispose(): void {
    this.disposeSpinLatticeNode();
    super.dispose();
  }
}
