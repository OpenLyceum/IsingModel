/**
 * TransitionScreen.ts
 *
 * The top-level Screen component. It wires together the model and view
 * factories and passes screen-level options (name, background color, tandem)
 * to the parent Screen class.
 *
 * Registered in the screens array in src/main.ts. Its home-screen and navigation-bar
 * icons come from createTransitionIcon() in src/common/IsingModelScreenIcons.ts
 * (see doc/multi-screen.md).
 */
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { ScreenOptions } from "scenerystack/sim";
import { Screen } from "scenerystack/sim";
import type { Tandem } from "scenerystack/tandem";
import { createTransitionIcon } from "../common/IsingModelScreenIcons.js";
import IsingModelColors from "../IsingModelColors.js";
import { TransitionModel } from "./model/TransitionModel.js";
import { TransitionKeyboardHelpContent } from "./view/TransitionKeyboardHelpContent.js";
import { TransitionScreenView } from "./view/TransitionScreenView.js";

// Require tandem to be explicit — accidental omission would break PhET-iO.
type TransitionScreenOptions = ScreenOptions & { tandem: Tandem };

export class TransitionScreen extends Screen<TransitionModel, TransitionScreenView> {
  public constructor(options: TransitionScreenOptions) {
    super(
      // Model factory — called once when the screen is first shown
      () => new TransitionModel(),
      // View factory — receives the model instance
      (model) =>
        new TransitionScreenView(model, {
          tandem: options.tandem.createTandem("view"),
        }),
      optionize<TransitionScreenOptions, EmptySelfOptions, ScreenOptions>()(
        {
          backgroundColorProperty: IsingModelColors.backgroundColorProperty,
          createKeyboardHelpNode: () => new TransitionKeyboardHelpContent(),
          homeScreenIcon: createTransitionIcon(),
          navigationBarIcon: createTransitionIcon(),
        },
        options,
      ),
    );
  }
}
