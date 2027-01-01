/**
 * NeighborsKeyboardHelpContent.ts
 *
 * Keyboard help for Neighbors: arrow keys on the lattice, the temperature slider
 * and the buttons.
 */

import {
  BasicActionsKeyboardHelpSection,
  KeyboardHelpIconFactory,
  KeyboardHelpSection,
  KeyboardHelpSectionRow,
  SliderControlsKeyboardHelpSection,
  TwoColumnKeyboardHelpContent,
} from "scenerystack/scenery-phet";
import IsingModelHotkeyData from "../../common/IsingModelHotkeyData.js";
import { StringManager } from "../../i18n/StringManager.js";

export class NeighborsKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor() {
    const latticeSection = new KeyboardHelpSection(
      StringManager.getInstance().getNeighborsStrings().latticeHelpHeadingStringProperty,
      [
        KeyboardHelpSectionRow.fromHotkeyData(IsingModelHotkeyData.MOVE_SELECTION, {
          icon: KeyboardHelpIconFactory.arrowKeysRowIcon(),
        }),
      ],
    );
    super([latticeSection, new SliderControlsKeyboardHelpSection()], [new BasicActionsKeyboardHelpSection()]);
  }
}
