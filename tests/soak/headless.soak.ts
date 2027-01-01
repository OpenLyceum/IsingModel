/**
 * By-hand headless soak: npm run test:soak:headless (never in CI).
 *
 * List the screens exactly as main.ts builds them. The harness in
 * tests/helpers/headlessSoak.ts (template-owned) presses every control, sets every slider,
 * steps, switches screens, flips the color profile and locale, presses Reset All, and
 * fails when listener counts, node counts or retained heap rise after every round.
 *
 * Add `actions` for what only this sim can do (record/clear, add/remove objects) and
 * `exclude` for controls that must not be pressed headless.
 */

import { StringProperty } from "scenerystack/axon";
import { Tandem } from "scenerystack/tandem";
import { DomainsScreen } from "../../src/domains/DomainsScreen.js";
import IsingModelColors from "../../src/IsingModelColors.js";
import { NeighborsScreen } from "../../src/neighbors/NeighborsScreen.js";
import { TransitionScreen } from "../../src/transition/TransitionScreen.js";
import { describeHeadlessSoak } from "../helpers/headlessSoak.js";

describeHeadlessSoak({
  screens: () => [
    new NeighborsScreen({ name: new StringProperty("Neighbors"), tandem: Tandem.OPT_OUT }),
    new DomainsScreen({ name: new StringProperty("Domains"), tandem: Tandem.OPT_OUT }),
    new TransitionScreen({ name: new StringProperty("Transition"), tandem: Tandem.OPT_OUT }),
  ],
  tracked: () => ({ IsingModelColors }),
});
