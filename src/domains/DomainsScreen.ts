/**
 * DomainsScreen.ts
 *
 * The top-level Screen component. It wires together the model and view
 * factories and passes screen-level options (name, background color, tandem)
 * to the parent Screen class.
 *
 * Registered in the screens array in src/main.ts. Its home-screen and navigation-bar
 * icons come from createDomainsIcon() in src/common/IsingModelScreenIcons.ts
 * (see doc/multi-screen.md).
 */
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { ScreenOptions } from "scenerystack/sim";
import { Screen } from "scenerystack/sim";
import type { Tandem } from "scenerystack/tandem";
import { createDomainsIcon } from "../common/IsingModelScreenIcons.js";
import IsingModelColors from "../IsingModelColors.js";
import { DomainsModel } from "./model/DomainsModel.js";
import { DomainsKeyboardHelpContent } from "./view/DomainsKeyboardHelpContent.js";
import { DomainsScreenView } from "./view/DomainsScreenView.js";

// Require tandem to be explicit — accidental omission would break PhET-iO.
type DomainsScreenOptions = ScreenOptions & { tandem: Tandem };

export class DomainsScreen extends Screen<DomainsModel, DomainsScreenView> {
  public constructor(options: DomainsScreenOptions) {
    super(
      // Model factory — called once when the screen is first shown
      () => new DomainsModel(),
      // View factory — receives the model instance
      (model) =>
        new DomainsScreenView(model, {
          tandem: options.tandem.createTandem("view"),
        }),
      optionize<DomainsScreenOptions, EmptySelfOptions, ScreenOptions>()(
        {
          backgroundColorProperty: IsingModelColors.backgroundColorProperty,
          createKeyboardHelpNode: () => new DomainsKeyboardHelpContent(),
          homeScreenIcon: createDomainsIcon(),
          navigationBarIcon: createDomainsIcon(),
        },
        options,
      ),
    );
  }
}
