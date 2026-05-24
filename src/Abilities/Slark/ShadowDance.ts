import {
	Hero,
	slark_shadow_dance
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { SlarkAbilityWrapper } from "./Base.js"

/**
 * Shadow Dance — active phased-out invisibility with bonus regen and MS.
 *
 * Sensible cast situations:
 *  - HP is below the user's panic threshold (the canonical "save yourself").
 *  - A tracking projectile is locked on Slark (it goes invalid on phase-out).
 *  - We just blew Pounce and need to disengage clean.
 */
export class ShadowDanceWrapper extends SlarkAbilityWrapper<slark_shadow_dance> {
	public TryUse(owner: Hero, reason: ShadowDanceReason): boolean {
		if (!this.IsReady || this.RecentlyCast(0.5)) {
			return false
		}
		// Level guard — even if `CanBeCasted` says yes, level 0 is impossible.
		if (this.Level <= 0) {
			return false
		}
		// Don't pop it if Slark is already phased out by it.
		if (owner.HasBuffByName("modifier_slark_shadow_dance")) {
			return false
		}
		this.Ability.UseAbility()
		this.MarkCast()
		// Tag the cast reason for diagnostics; the harness has no logger here.
		void reason
		return true
	}
}

export const enum ShadowDanceReason {
	PanicHP = "panic_hp",
	Disengage = "disengage",
	DodgeProjectile = "dodge_projectile"
}
