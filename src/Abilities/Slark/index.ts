import {
	Hero,
	slark_dark_pact,
	slark_essence_shift,
	slark_pounce,
	slark_shadow_dance
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { DarkPactWrapper } from "./DarkPact.js"
import { EssenceShiftWrapper } from "./EssenceShift.js"
import { PounceWrapper } from "./Pounce.js"
import { ShadowDanceWrapper } from "./ShadowDance.js"

export { DarkPactWrapper, EssenceShiftWrapper, PounceWrapper, ShadowDanceWrapper }

/**
 * Bundle of Slark's four core abilities resolved from the live `Hero` entity.
 *
 * Returns `undefined` if any of them is missing (e.g. mid-spawn, scepter swap)
 * so callers can simply early-return and try again next frame.
 */
export class SlarkAbilities {
	private constructor(
		public readonly DarkPact: DarkPactWrapper,
		public readonly Pounce: PounceWrapper,
		public readonly EssenceShift: EssenceShiftWrapper,
		public readonly ShadowDance: ShadowDanceWrapper
	) {}

	public static TryResolve(hero: Hero): SlarkAbilities | undefined {
		const darkPact = hero.GetAbilityByClass(slark_dark_pact)
		const pounce = hero.GetAbilityByClass(slark_pounce)
		const essenceShift = hero.GetAbilityByClass(slark_essence_shift)
		const shadowDance = hero.GetAbilityByClass(slark_shadow_dance)
		if (
			darkPact === undefined ||
			pounce === undefined ||
			essenceShift === undefined ||
			shadowDance === undefined
		) {
			return undefined
		}
		return new SlarkAbilities(
			new DarkPactWrapper(darkPact),
			new PounceWrapper(pounce),
			new EssenceShiftWrapper(essenceShift),
			new ShadowDanceWrapper(shadowDance)
		)
	}
}
