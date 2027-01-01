/**
 * NeighborsScreen.ts
 *
 * The top-level Screen component. It wires together the model and view
 * factories and passes screen-level options (name, background color, tandem)
 * to the parent Screen class.
 *
 * Registered in the screens array in src/main.ts. Its home-screen and navigation-bar
 * icons come from createNeighborsIcon() in src/common/IsingModelScreenIcons.ts
 * (see doc/multi-screen.md).
 */
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { ScreenOptions } from "scenerystack/sim";
import { Screen } from "scenerystack/sim";
import type { Tandem } from "scenerystack/tandem";
import { createNeighborsIcon } from "../common/IsingModelScreenIcons.js";
import IsingModelColors from "../IsingModelColors.js";
import { NeighborsModel } from "./model/NeighborsModel.js";
import { NeighborsKeyboardHelpContent } from "./view/NeighborsKeyboardHelpContent.js";
import { NeighborsScreenView } from "./view/NeighborsScreenView.js";

// Require tandem to be explicit — accidental omission would break PhET-iO.
type NeighborsScreenOptions = ScreenOptions & { tandem: Tandem };

export class NeighborsScreen extends Screen<NeighborsModel, NeighborsScreenView> {
  public constructor(options: NeighborsScreenOptions) {
    super(
      // Model factory — called once when the screen is first shown
      () => new NeighborsModel(),
      // View factory — receives the model instance
      (model) =>
        new NeighborsScreenView(model, {
          tandem: options.tandem.createTandem("view"),
        }),
      optionize<NeighborsScreenOptions, EmptySelfOptions, ScreenOptions>()(
        {
          backgroundColorProperty: IsingModelColors.backgroundColorProperty,
          createKeyboardHelpNode: () => new NeighborsKeyboardHelpContent(),
          homeScreenIcon: createNeighborsIcon(),
          navigationBarIcon: createNeighborsIcon(),
        },
        options,
      ),
    );
  }
}
