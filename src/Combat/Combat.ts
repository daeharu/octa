import {
	EntityManager,
	Hero
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { ShadowDanceReason } from "../Abilities/Slark/ShadowDance.js"
import { SlarkContext } from "../Core/Context.js"
import { FrameDelay } from "../Core/FrameDelay.js"
import { ThreatSnapshot } from "../Core/Threat.js"

/**
 * Hit & Run combat loop.
 *
 * The loop is *re-entrant-safe* via a single in-flight guard: the engine
 * pumps `PostDataUpdate` at a fixed rate and we don't want overlapping
 * combo coroutines stacking up if the user holds the combo key. We instead
 * run a single coroutine that yields back to the engine between every order
 * via `FrameDelay`.
 */
export class CombatModule {
	private running = false

	constructor(
		private readonly ctx: SlarkContext,
		private readonly threat: ThreatSnapshot
	) {}

	public OnTick(comboKeyHeld: boolean): void {
		if (!this.ctx.IsActive || !this.ctx.Menu.HitRunEnabled.value) {
			return
		}
		if (!comboKeyHeld) {
			return
		}
		if (this.running) {
			return
		}
		void this.Run()
	}

	private async Run(): Promise<void> {
		this.running = true
		try {
			await this.Step()
		} finally {
			this.running = false
		}
	}

	private async Step(): Promise<void> {
		const hero = this.ctx.Hero
		const abilities = this.ctx.Abilities
		if (hero === undefined || abilities === undefined) {
			return
		}

		const target = this.PickTarget(hero)
		if (target === undefined) {
			return
		}

		// Refresh threat info against the *intended* target so the dodger and
		// combat module agree on "is it safe to commit".
		const myReach = hero.GetAttackRange()
		this.threat.Update(hero, myReach + 400)

		// ----- Safety gate ------------------------------------------------------
		if (this.ShouldDisengage(hero)) {
			abilities.ShadowDance.TryUse(hero, ShadowDanceReason.PanicHP)
			this.Retreat(hero)
			return
		}

		// ----- Purge / cleanse before committing -------------------------------
		if (this.ctx.Menu.UseDarkPact.value) {
			abilities.DarkPact.TryPurge(hero)
		}

		// ----- Engage with Pounce when out of attack range ---------------------
		const distance = hero.Distance2D(target)
		const reachAgainstTarget = hero.GetAttackRange(target)
		const inAttackRange = distance <= reachAgainstTarget

		if (!inAttackRange) {
			if (this.ctx.Menu.UsePounce.value) {
				abilities.Pounce.TryEngage(hero, target, reachAgainstTarget)
			}
			// Stick to the target — overshoot keeps us pressing while the auto
			// resolves rather than dancing in and out of range.
			this.ApproachTarget(hero, target)
			return
		}

		// ----- We're in range: hit, then re-evaluate retreat -------------------
		hero.AttackTarget(target)
		await FrameDelay(80)

		if (!this.ctx.IsActive) {
			return
		}
		// Damage Dark Pact only if Pounce is still cooling — we don't trade
		// Pounce uptime for it.
		if (
			this.ctx.Menu.UseDarkPact.value &&
			!this.ctx.Menu.DarkPactPurgeOnly.value &&
			!abilities.Pounce.IsReady
		) {
			const enemies = EntityManager.GetEntitiesByClass(Hero).filter(
				(h: Hero) => h.IsEnemy(hero)
			)
			abilities.DarkPact.TryDamage(hero, enemies, true)
		}
	}

	private ShouldDisengage(hero: Hero): boolean {
		if (hero.HPPercent < this.ctx.Menu.HitRunMinHP.value) {
			return true
		}
		if (this.threat.InAttackRange.length > this.ctx.Menu.HitRunMaxThreat.value) {
			return true
		}
		return false
	}

	private Retreat(hero: Hero): void {
		const away = this.threat.AvoidanceVector(hero)
		if (away.Length2D < 0.01) {
			return
		}
		const destination = hero.Position.Add(away.MultiplyScalar(800))
		hero.MoveTo(destination)
	}

	private ApproachTarget(hero: Hero, target: Hero): void {
		const direction = target.Position.Subtract(hero.Position)
		const length = direction.Length2D
		if (length < 1) {
			hero.AttackTarget(target)
			return
		}
		const overshoot = this.ctx.Menu.HitRunOvershoot.value
		const reachIn =
			Math.max(0, length - hero.GetAttackRange(target)) + overshoot
		const dest = hero.Position.Add(
			direction.DivideScalar(length).MultiplyScalar(reachIn)
		)
		hero.MoveTo(dest)
	}

	private PickTarget(hero: Hero): Hero | undefined {
		const enemies = EntityManager.GetEntitiesByClass(Hero)
		const stopHP = this.ctx.Menu.HitRunEnemyHP.value
		const range = hero.GetAttackRange() + 600
		let best: Hero | undefined
		let bestScore = Number.POSITIVE_INFINITY
		for (const enemy of enemies) {
			if (!enemy.IsAlive || !enemy.IsEnemy(hero) || enemy.IsInvulnerable) {
				continue
			}
			if (!enemy.IsVisible) {
				continue
			}
			if (enemy.IsIllusion) {
				continue
			}
			if (enemy.HPPercent > stopHP) {
				continue
			}
			const distance = enemy.Distance2D(hero)
			if (distance > range) {
				continue
			}
			// Score = HP weighted by distance; squishier and closer wins.
			const score = enemy.HP + distance * 0.4
			if (score < bestScore) {
				bestScore = score
				best = enemy
			}
		}
		return best
	}
}
