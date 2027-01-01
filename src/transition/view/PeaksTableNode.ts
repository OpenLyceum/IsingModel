/**
 * PeaksTableNode.ts
 *
 * One row per lattice size: its marker, the number of completed sweeps, and the
 * range of temperatures at which the susceptibility and heat capacity peaked. It
 * doubles as the legend of the graph.
 */

import { Multilink, type TReadOnlyProperty } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { GridBox, HBox, Path, Text, VBox } from "scenerystack/scenery";
import IsingModelColors from "../../IsingModelColors.js";
import { FONTS, TRANSITION_SIZES } from "../../IsingModelConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { TransitionModel } from "../model/TransitionModel.js";
import { formatPeaks } from "./formatPeaks.js";
import { createMarkerShape, SIZE_STYLES } from "./sizeStyles.js";

const LEGEND_MARKER_RADIUS = 5;

export class PeaksTableNode extends VBox {
  private readonly disposePeaksTableNode: () => void;

  public constructor(model: TransitionModel, width: number) {
    const strings = StringManager.getInstance().getTransitionStrings();
    const common = StringManager.getInstance().getCommonStrings();
    const cellWidth = width / 4 - 8;
    const texts: Text[] = [];
    const cell = (string: string | TReadOnlyProperty<string>) => {
      const text = new Text(string, {
        font: FONTS.LABEL,
        fill: IsingModelColors.textColorProperty,
        maxWidth: cellWidth,
      });
      texts.push(text);
      return text;
    };
    const markers: Path[] = [];
    const rows = TRANSITION_SIZES.map((size) => {
      const marker = new Path(createMarkerShape(SIZE_STYLES[size].marker, Vector2.ZERO, LEGEND_MARKER_RADIUS), {
        fill: SIZE_STYLES[size].color,
      });
      markers.push(marker);
      return { size, marker, name: cell(""), count: cell(""), susceptibility: cell(""), heatCapacity: cell("") };
    });
    const heading = new Text(strings.tableHeadingStringProperty, {
      font: FONTS.TITLE,
      fill: IsingModelColors.accentColorProperty,
      maxWidth: width,
    });
    texts.push(heading);
    const grid = new GridBox({
      xSpacing: 12,
      ySpacing: 3,
      xAlign: "left",
      rows: [
        [
          cell(strings.sizeHeaderStringProperty),
          cell(strings.sweepsHeaderStringProperty),
          cell(strings.susceptibilityHeaderStringProperty),
          cell(strings.heatCapacityHeaderStringProperty),
        ],
        ...rows.map((row) => [
          new HBox({ spacing: 6, children: [row.marker, row.name] }),
          row.count,
          row.susceptibility,
          row.heatCapacity,
        ]),
      ],
    });
    super({ align: "left", spacing: 5, children: [heading, grid] });

    const update = () => {
      for (const { size, name, count, susceptibility, heatCapacity } of rows) {
        name.string = StringUtils.fillIn(common.sizePatternStringProperty, { size });
        count.string = `${model.sweepsFor(size).length}`;
        susceptibility.string = formatPeaks(model.peakSpread(size, "susceptibility"));
        heatCapacity.string = formatPeaks(model.peakSpread(size, "heatCapacity"));
      }
    };
    const multilink = Multilink.multilink(
      [
        model.completedCountProperty,
        common.sizePatternStringProperty,
        strings.spreadPatternStringProperty,
        strings.noDataStringProperty,
      ],
      update,
    );
    this.disposePeaksTableNode = () => {
      multilink.dispose();
      for (const node of [...texts, ...markers]) {
        node.dispose();
      }
    };
  }

  public override dispose(): void {
    this.disposePeaksTableNode();
    super.dispose();
  }
}
