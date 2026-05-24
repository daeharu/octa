import {
	EntityManager,
	Hero,
	Unit,
	Vector3
} from "github.com/octarine-public/wrapper/wrapper/Imports"

/**
 * Lightweight enemy-threat analyser used by every subsystem.
 *
 * Centralising it avoids each module re-scanning `EntityManager` every frame
 * and means the "Hit & Run" loop, Dodger and ability code see the *same*
 * picture of the world within a tick.
 */
export class ThreatSnapshot {
	public readonly InAttackRange: Unit[] = []
	public readonly InDanger: Unit[] = []
	public Closest: Unit | undefined
	public ClosestDistance = Number.POSITIVE_INFINITY

	public Update(slark: Hero, dangerRange: number): void {
		this.InAttackRange.length = 0
		this.InDanger.length = 0
		this.Closest = undefined
		this.ClosestDistance = Number.POSITIVE_INFINITY

		const heroes = EntityManager.GetEntitiesByClass(Hero)
		for (const hero of heroes) {
			if (!this.IsThreatening(hero, slark)) {
				continue
			}
			const distance = hero.Distance2D(slark)
			if (distance <= dangerRange) {
				this.InDanger.push(hero)
			}
			if (distance <= hero.GetAttackRange(slark)) {
				this.InAttackRange.push(hero)
			}
			if (distance < this.ClosestDistance) {
				this.ClosestDistance = distance
				this.Closest = hero
			}
		}
	}

	public AvoidanceVector(slark: Hero): Vector3 {
		const out = new Vector3()
		const origin = slark.Position
		for (const enemy of this.InDanger) {
			const delta = origin.Subtract(enemy.Position)
			const len = delta.Length2D
			if (len < 1) {
				continue
			}
			// Inverse-distance weight — the closer the enemy, the larger the push.
			out.AddForThis(delta.DivideScalar(len * Math.max(len, 1)))
		}
		const length = out.Length2D
		if (length > 0) {
			out.DivideScalarForThis(length)
		}
		return out
	}

	private IsThreatening(unit: Unit, self: Hero): boolean {
		return (
			unit !== self &&
			unit.IsAlive &&
			unit.IsVisible &&
			unit.IsEnemy(self) &&
			!unit.IsInvulnerable &&
			!unit.IsIllusion
		)
	}
}
