import {
	Ability,
	GameState,
	Hero,
	Unit
} from "github.com/octarine-public/wrapper/wrapper/Imports"

/**
 * Common base for every Slark ability wrapper.
 *
 * We deliberately *compose* rather than extend the SDK's `Ability` because
 * the SDK already constructs the concrete subclass (`slark_pounce` etc.) at
 * entity-spawn time — we just decorate it with high-level "should I cast this
 * now?" predicates and a small re-cast cooldown to avoid double-issuing orders
 * within a single tick.
 */
export abstract class SlarkAbilityWrapper<T extends Ability> {
	/** Game-time of the last successful cast — used to debounce repeat orders. */
	protected lastCastTime = 0

	constructor(public readonly Ability: T) {}

	public get IsReady(): boolean {
		return this.Ability.CanBeCasted()
	}

	public get Level(): number {
		return this.Ability.Level
	}

	public get CastRange(): number {
		return this.Ability.CastRange
	}

	/**
	 * Has this ability been issued within the last `seconds` of game-time?
	 * Guards against firing the same cast twice on consecutive `PostDataUpdate`
	 * ticks before the server has acknowledged the order.
	 */
	protected RecentlyCast(seconds: number = 0.2): boolean {
		return GameState.RawGameTime - this.lastCastTime < seconds
	}

	protected MarkCast(): void {
		this.lastCastTime = GameState.RawGameTime
	}

	protected IsValidEnemy(unit: Unit | undefined, owner: Hero): unit is Unit {
		return (
			unit !== undefined &&
			unit.IsAlive &&
			unit.IsVisible &&
			unit.IsEnemy(owner) &&
			!unit.IsInvulnerable &&
			!unit.IsMagicImmune
		)
	}
}
