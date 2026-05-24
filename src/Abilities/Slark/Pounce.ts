import {
	Hero,
	slark_pounce,
	Unit,
	Vector3
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { SlarkAbilityWrapper } from "./Base.js"

/**
 * Pounce — directional leap that latches onto the first hit enemy.
 *
 * Pounce is a `NoTarget` ability — the engine leaps along the hero's current
 * facing direction at cast time. To steer it we issue a movement order toward
 * the desired aim point first; the engine starts turning, then the cast
 * fires along the resulting facing on the same / next tick.
 */
export class PounceWrapper extends SlarkAbilityWrapper<slark_pounce> {
	public get LeapDistance(): number {
		// `Range` on the SDK class is `CastRange + AOERadius` — the effective
		// reach. We use it instead of guessing a raw special value name, since
		// scepter overrides the underlying key.
		return this.Ability.Range
	}

	public TryEngage(owner: Hero, target: Unit, minRange: number): boolean {
		if (!this.IsReady || this.RecentlyCast()) {
			return false
		}
		if (!this.IsValidEnemy(target, owner)) {
			return false
		}
		const distance = owner.Distance2D(target)
		const leap = this.LeapDistance
		if (distance < minRange || distance > leap) {
			return false
		}
		// Steer first, then cast — Pounce reads the hero's facing at impulse.
		owner.MoveTo(target.Position)
		this.Ability.UseAbility(undefined, false, false, true)
		this.MarkCast()
		return true
	}

	public TryEscape(owner: Hero, escapeDirection: Vector3): boolean {
		if (!this.IsReady || this.RecentlyCast()) {
			return false
		}
		if (escapeDirection.Length2D < 0.01) {
			return false
		}
		const direction = escapeDirection.Clone().Normalize()
		const aimPoint = owner.Position.Add(
			direction.MultiplyScalar(this.LeapDistance)
		)
		owner.MoveTo(aimPoint)
		this.Ability.UseAbility(undefined, false, false, true)
		this.MarkCast()
		return true
	}
}
