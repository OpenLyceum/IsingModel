/**
 * SnapshotStripNode.ts
 *
 * The kept snapshots side by side, oldest first, each with its size, temperature,
 * |m| and the sweeps it had at that temperature.
 */

import { PatternStringProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { HBox, Node, Text, VBox } from "scenerystack/scenery";
import { SpinLatticeNode } from "../../common/view/SpinLatticeNode.js";
import IsingModelColors from "../../IsingModelColors.js";
import { FONTS, SNAPSHOT_CAPACITY } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { DomainsModel, Snapshot } from "../model/DomainsModel.js";

const SPACING = 14;
const CAPTION_HEIGHT = 64;

/** @internal Exported for the memory-leak suite. One picture with its captions. */
export class SnapshotNode extends VBox {
  private readonly disposeSnapshotNode: () => void;

  public constructor(snapshot: Snapshot, side: number) {
    const strings = StringManager.getInstance().getDomainsStrings();
    const common = StringManager.getInstance().getCommonStrings();
    const picture = new SpinLatticeNode(() => snapshot, side);
    const captionProperties: PatternStringProperty<Record<string, string | number>>[] = [];
    const caption = (pattern: TReadOnlyProperty<string>, values: Record<string, string | number>) => {
      const property = new PatternStringProperty(pattern, values);
      captionProperties.push(property);
      return new Text(property, { font: FONTS.SMALL, fill: IsingModelColors.textColorProperty, maxWidth: side });
    };
    const captions = [
      caption(strings.snapshotTemperaturePatternStringProperty, { value: toFixed(snapshot.temperature, 2) }),
      caption(strings.magnetizationPatternStringProperty, { value: toFixed(snapshot.absoluteMagnetization, 2) }),
      caption(strings.snapshotSweepsPatternStringProperty, { count: snapshot.sweepsAtTemperature }),
      caption(common.sizePatternStringProperty, { size: snapshot.size }),
    ];
    super({ spacing: 2, children: [picture, ...captions] });
    this.disposeSnapshotNode = () => {
      picture.dispose();
      for (const text of captions) {
        text.dispose();
      }
      for (const property of captionProperties) {
        property.dispose();
      }
    };
  }

  public override dispose(): void {
    this.disposeSnapshotNode();
    super.dispose();
  }
}

export class SnapshotStripNode extends Node {
  private readonly disposeSnapshotStripNode: () => void;

  public constructor(model: DomainsModel, width: number) {
    const strings = StringManager.getInstance().getDomainsStrings();
    const side = (width - (SNAPSHOT_CAPACITY - 1) * SPACING) / SNAPSHOT_CAPACITY;
    const heading = new Text(strings.snapshotsHeadingStringProperty, {
      font: FONTS.TITLE,
      fill: IsingModelColors.accentColorProperty,
      maxWidth: width,
    });
    const hint = new Text(strings.snapshotsHintStringProperty, {
      font: FONTS.LABEL,
      fill: IsingModelColors.textColorProperty,
      maxWidth: width,
      y: 46,
    });
    const strip = new HBox({ spacing: SPACING, align: "top", y: 14 });
    super({ children: [heading, hint, strip] });
    // Reserve the height of a full strip so nothing moves when the first snapshot arrives.
    this.localBounds = this.localBounds.copy().setMinMax(0, -14, width, 14 + side + CAPTION_HEIGHT);
    const update = () => {
      const old = [...strip.children];
      strip.children = model.snapshots.map((snapshot) => new SnapshotNode(snapshot, side));
      for (const node of old) {
        node.dispose();
      }
      hint.visible = model.snapshots.length === 0;
    };
    model.snapshots.addItemAddedListener(update);
    model.snapshots.addItemRemovedListener(update);
    update();
    this.disposeSnapshotStripNode = () => {
      model.snapshots.removeItemAddedListener(update);
      model.snapshots.removeItemRemovedListener(update);
      for (const node of [...strip.children]) {
        node.dispose();
      }
      heading.dispose();
      hint.dispose();
    };
  }

  public override dispose(): void {
    this.disposeSnapshotStripNode();
    super.dispose();
  }
}
