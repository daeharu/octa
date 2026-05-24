import {
	Hero,
	slark_essence_shift
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { SlarkAbilityWrapper } from "./Base.js"

/**
 * Essence Shift — passive (with an active reset on the modern hero version).
 *
 * It does not need a cast trigger, but its *level* directly drives the
 * "aggression" knob: more stacks-per-hit means each attack converts to more
 * agility and disagility on the target, which means staying on a target
 * longer is more valuable.
 *
 * This wrapper exposes the *aggression factor* (0..1) used by the Combat
 * layer to bias its target-stickiness.
 */
export class EssenceShiftWrapper extends SlarkAbilityWrapper<slark_essence_shift> {
	/**
	 * Aggression score in the [0, 1] range.
	 * Level 0  → 0.10 (still aggressive by hero nature)
	 * Level 4+ → 1.00
	 */
	public get AggressionFactor(): number {
		const level = this.Level
		if (level <= 0) {
			return 0.1
		}
		return Math.min(1, 0.25 + level * 0.2)
	}

	/**
	 * Quick check used by Combat: should we stay glued to the current target
	 * even when slightly threatened?
	 */
	public ShouldOvercommit(owner: Hero, target: Hero): boolean {
		if (!target.IsAlive || !target.IsVisible) {
			return false
		}
		const ownerHP = owner.HPPercent
		const targetHP = target.HPPercent
		// We're more willing to overcommit when we out-HP the target and the
		// passive returns more value per swing.
		return ownerHP > targetHP - 5 && this.AggressionFactor >= 0.5
	}
}
