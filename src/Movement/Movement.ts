import {
	Hero,
	Vector3
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { SlarkContext } from "../Core/Context.js"
import { ThreatSnapshot } from "../Core/Threat.js"

/**
 * Background movement supervisor.
 *
 * Lives outside of the active combat loop and is responsible for the
 * "ambient" positioning Slark wants when no combo key is held: maintain a
 * kiting buffer relative to the nearest threat and avoid standing inside
 * AOE warning circles.
 */
export class MovementModule {
	constructor(
		private readonly ctx: SlarkContext,
		private readonly threat: ThreatSnapshot
	) {}

	public OnTick(comboKeyHeld: boolean): void {
		if (!this.ctx.IsActive) {
			return
		}
		if (comboKeyHeld) {
			// Combat module owns movement while the user is comboing.
			return
		}
		const hero = this.ctx.Hero
		if (hero === undefined) {
			return
		}
		// We do *not* override player orders here. The movement module only
		// nudges Slark when he is idle (no current order) AND has hostile
		// threats inside his hero-vision bubble. Otherwise this would fight
		// the human player for control.
		if (hero.IsMoving) {
			return
		}
		this.threat.Update(hero, 900)
		if (this.threat.InDanger.length === 0) {
			return
		}
		const escape = this.threat.AvoidanceVector(hero)
		if (escape.Length2D < 0.01) {
			return
		}
		const destination = ComputeStandoffPoint(hero, escape, 250)
		hero.MoveTo(destination)
	}
}

function ComputeStandoffPoint(
	hero: Hero,
	escape: Vector3,
	step: number
): Vector3 {
	const direction = escape.Clone().Normalize()
	return hero.Position.Add(direction.MultiplyScalar(step))
}
