import {
	Hero,
	LinearProjectile,
	TrackingProjectile,
	Vector3
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { ShadowDanceReason } from "../Abilities/Slark/ShadowDance.js"
import { SlarkContext } from "../Core/Context.js"
import { FrameDelay } from "../Core/FrameDelay.js"

/**
 * Hard-coded list of ability ids that we treat as "must dodge".
 *
 * Each entry is matched against `Projectile.Ability?.Name` exposed by the
 * SDK once `network_projectile.json` has resolved the particle path. We keep
 * the list focused — false positives turn the dodger into a chore.
 */
const DANGEROUS_LINEAR = new Set<string>([
	"pudge_meat_hook",
	"mirana_arrow",
	"invoker_sun_strike", // technically AOE — handled by separate hook
	"clockwerk_hookshot",
	"sniper_assassinate"
])

const DANGEROUS_TRACKING = new Set<string>([
	"lina_light_strike_array",
	"lion_finger_of_death",
	"lina_laguna_blade",
	"witch_doctor_death_ward"
])

/** Maximum lookahead used when computing perpendicular dodge offsets. */
const PERPENDICULAR_STEP = 350

export class DodgerModule {
	private inflight = false

	constructor(private readonly ctx: SlarkContext) {}

	// --- Event handlers -----------------------------------------------------

	public OnLinearProjectile(proj: LinearProjectile): void {
		if (!this.ctx.IsActive || !this.ctx.Menu.DodgerEnabled.value) {
			return
		}
		const abilityName = proj.Ability?.Name
		if (abilityName === undefined || !DANGEROUS_LINEAR.has(abilityName)) {
			return
		}
		const hero = this.ctx.Hero
		if (hero === undefined) {
			return
		}
		if (!this.LinearWillHit(proj, hero)) {
			return
		}
		void this.HandleLinearDodge(proj, hero)
	}

	public OnTrackingProjectile(proj: TrackingProjectile): void {
		if (!this.ctx.IsActive || !this.ctx.Menu.DodgerEnabled.value) {
			return
		}
		const hero = this.ctx.Hero
		if (hero === undefined) {
			return
		}
		if (proj.Target !== hero) {
			return
		}
		const abilityName = proj.Ability?.Name
		const purgeable = abilityName !== undefined && DANGEROUS_TRACKING.has(abilityName)
		if (!purgeable && !proj.IsDodgeable) {
			return
		}
		void this.HandleTrackingDodge(hero)
	}

	// --- Dodge coroutines ---------------------------------------------------

	private async HandleLinearDodge(
		proj: LinearProjectile,
		hero: Hero
	): Promise<void> {
		if (this.inflight) {
			return
		}
		this.inflight = true
		try {
			const abilities = this.ctx.Abilities
			if (abilities === undefined) {
				return
			}

			// Try a side-step move first — cheap and ability-free.
			const perpendicular = this.PerpendicularEscape(proj, hero)
			hero.MoveTo(perpendicular)

			// Yield one frame so the engine processes the move before we
			// possibly stack another order on top of it.
			await FrameDelay(0)

			// If we cannot side-step out of the path in time, burn Pounce.
			if (
				this.ctx.Menu.DodgerUsePounce.value &&
				this.LinearWillHit(proj, hero, 0.25)
			) {
				const away = hero.Position.Subtract(proj.Position)
				abilities.Pounce.TryEscape(hero, away)
				await FrameDelay(50)
			}

			// Last resort: phase out via Shadow Dance.
			if (
				this.ctx.Menu.DodgerUseShadowDance.value &&
				this.LinearWillHit(proj, hero, 0.15) &&
				hero.HPPercent <= this.ctx.Menu.DodgerSafetyHP.value
			) {
				abilities.ShadowDance.TryUse(hero, ShadowDanceReason.DodgeProjectile)
			}
		} finally {
			this.inflight = false
		}
	}

	private async HandleTrackingDodge(hero: Hero): Promise<void> {
		if (this.inflight) {
			return
		}
		this.inflight = true
		try {
			const abilities = this.ctx.Abilities
			if (abilities === undefined) {
				return
			}
			// Tracking projectiles fizzle when the target phases out. Shadow
			// Dance is the canonical answer; Pounce can also break lock for
			// some abilities but is unreliable, so it's a fallback.
			if (this.ctx.Menu.DodgerUseShadowDance.value) {
				const popped = abilities.ShadowDance.TryUse(
					hero,
					ShadowDanceReason.DodgeProjectile
				)
				if (popped) {
					return
				}
			}
			if (this.ctx.Menu.DodgerUsePounce.value) {
				// Pounce in a direction perpendicular to our facing — gives
				// the most travel for a fixed leap distance.
				const sideways = new Vector3(-hero.Forward.y, hero.Forward.x, 0)
				abilities.Pounce.TryEscape(hero, sideways)
			}
			await FrameDelay(0)
		} finally {
			this.inflight = false
		}
	}

	// --- Geometry helpers ---------------------------------------------------

	private LinearWillHit(
		proj: LinearProjectile,
		hero: Hero,
		safetyMargin: number = 0
	): boolean {
		const radius = hero.HullRadius + 30 + safetyMargin * proj.MaxSpeed
		const closest = this.ClosestPointOnSegment(
			proj.Position,
			proj.TargetLoc,
			hero.Position
		)
		return closest.Distance2D(hero.Position) <= radius
	}

	private PerpendicularEscape(proj: LinearProjectile, hero: Hero): Vector3 {
		const forward = proj.Forward
		// Perpendicular in XY plane, normalised so the step is exactly `PERPENDICULAR_STEP`.
		const left = new Vector3(-forward.y, forward.x, 0).Normalize()
		const right = new Vector3(forward.y, -forward.x, 0).Normalize()
		const leftDest = hero.Position.Add(left.MultiplyScalar(PERPENDICULAR_STEP))
		const rightDest = hero.Position.Add(right.MultiplyScalar(PERPENDICULAR_STEP))
		// Prefer whichever direction takes us further from the projectile
		// origin (= less likely to be inside the next danger zone).
		return leftDest.Distance2D(proj.Position) >
			rightDest.Distance2D(proj.Position)
			? leftDest
			: rightDest
	}

	private ClosestPointOnSegment(
		a: Vector3,
		b: Vector3,
		p: Vector3
	): Vector3 {
		const ab = b.Subtract(a)
		const lenSq = ab.LengthSqr
		if (lenSq < 0.0001) {
			return a
		}
		const t = Math.max(0, Math.min(1, p.Subtract(a).Dot(ab) / lenSq))
		return a.Add(ab.MultiplyScalar(t))
	}
}
