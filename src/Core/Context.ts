import {
	npc_dota_hero_slark,
	Unit
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { SlarkAbilities } from "../Abilities/Slark/index.js"
import { SlarkMenu } from "./Menu.js"

/**
 * Mutable per-game context shared by all subsystems.
 *
 * It is built lazily once Slark is detected on the local team and torn down on
 * game end. Subsystems must always check `IsActive` before reading `Hero` /
 * `Abilities`, since the local player can switch heroes (e.g. ability draft).
 */
export class SlarkContext {
	public Hero: npc_dota_hero_slark | undefined
	public Abilities: SlarkAbilities | undefined
	public readonly NearbyEnemies: Unit[] = []

	constructor(public readonly Menu: SlarkMenu) {}

	public get IsActive(): boolean {
		return (
			this.Menu.Enabled.value &&
			this.Hero !== undefined &&
			this.Hero.IsAlive &&
			this.Abilities !== undefined
		)
	}

	public Attach(hero: npc_dota_hero_slark, abilities: SlarkAbilities): void {
		this.Hero = hero
		this.Abilities = abilities
	}

	public Detach(): void {
		this.Hero = undefined
		this.Abilities = undefined
		this.NearbyEnemies.length = 0
	}
}
