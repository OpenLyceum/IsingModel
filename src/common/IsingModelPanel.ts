/**
 * IsingModelPanel.ts
 *
 * A pre-themed Panel that automatically uses IsingModelColors for background and
 * border. Use this for all control panels and info boxes in the sim so that
 * default / projector mode switching is handled automatically.
 *
 * ── Basic usage ───────────────────────────────────────────────────────────────
 *
 *   import { IsingModelPanel } from "../../common/IsingModelPanel.js";
 *   import { VBox, Text } from "scenerystack/scenery";
 *
 *   const content = new VBox({
 *     children: [ new Text("label"), slider ],
 *     spacing: 8,
 *   });
 *   const panel = new IsingModelPanel(content);
 *
 * ── Overriding defaults ───────────────────────────────────────────────────────
 *
 *   // Wider margins, sharper corners, custom stroke
 *   const panel = new IsingModelPanel(content, { xMargin: 20, cornerRadius: 0 });
 *
 *   // Transparent background (decorative border only)
 *   const panel = new IsingModelPanel(content, { fill: "transparent" });
 */

import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { Node } from "scenerystack/scenery";
import { Panel, type PanelOptions } from "scenerystack/sun";
import IsingModelColors from "../IsingModelColors.js";
import { PANEL_CORNER_RADIUS } from "../IsingModelConstants.js";

/** @public */
export type IsingModelPanelOptions = PanelOptions;

/** Pre-themed Panel wrapper for control panels and info boxes. @public */
export class IsingModelPanel extends Panel {
  public constructor(content: Node, providedOptions?: IsingModelPanelOptions) {
    const options = optionize<IsingModelPanelOptions, EmptySelfOptions, PanelOptions>()(
      {
        fill: IsingModelColors.panelBackgroundColorProperty,
        stroke: IsingModelColors.panelBorderColorProperty,
        cornerRadius: PANEL_CORNER_RADIUS,
        xMargin: 12,
        yMargin: 10,
      },
      providedOptions,
    );
    super(content, options);
  }
}
