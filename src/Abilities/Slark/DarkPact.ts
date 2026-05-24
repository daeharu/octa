import {
	Hero,
	Modifier,
	slark_dark_pact
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { SlarkAbilityWrapper } from "./Base.js"

/**
 * Built-in heuristic of "purge-worthy debuff names".
 *
 * The SDK doesn't expose a `IsPurgable` flag on `Modifier`, so we maintain a
 * conservative whitelist of the most common hard-disable / DoT debuffs Slark
 * needs Dark Pact for. Other debuffs (silence, slow) can still flow through
 * because Pact is on a short cooldown and we don't want to burn it on chip.
 */
const PURGE_TARGETS = new Set<string>([
	"modifier_lion_impale",
	"modifier_lina_light_strike_array",
	"modifier_lion_voodoo",
	"modifier_shadow_shaman_voodoo",
	"modifier_pudge_meat_hook",
	"modifier_axe_berserkers_call",
	"modifier_legion_commander_duel",
	"modifier_silencer_last_word",
	"modifier_drow_ranger_frost_arrows_slow",
	"modifier_bane_nightmare",
	"modifier_bane_fiends_grip",
	"modifier_chaos_knight_chaos_bolt",
	"modifier_disruptor_static_storm",
	"modifier_doom_bringer_doom",
	"modifier_clinkz_searing_arrows_slow",
	"modifier_skywrath_mage_ancient_seal",
	"modifier_ogre_magi_ignite",
	"modifier_viper_corrosive_skin_debuff",
	"modifier_venomancer_poison_sting",
	"modifier_venomancer_venomous_gale"
])

export class DarkPactWrapper extends SlarkAbilityWrapper<slark_dark_pact> {
	public get ActivationDelay(): number {
		return this.Ability.GetBaseActivationDelayForLevel(this.Level)
	}

	public get Radius(): number {
		return this.Ability.GetBaseAOERadiusForLevel(this.Level)
	}

	public TryPurge(owner: Hero): boolean {
		if (!this.IsReady || this.RecentlyCast()) {
			return false
		}
		const delay = this.ActivationDelay
		const debuff = owner.Buffs.find((mod: Modifier) =>
			this.IsPurgeWorthy(mod, delay)
		)
		if (debuff === undefined) {
			return false
		}
		this.Ability.UseAbility()
		this.MarkCast()
		return true
	}

	public TryDamage(owner: Hero, enemies: Hero[], allowOffense: boolean): boolean {
		if (!allowOffense || !this.IsReady || this.RecentlyCast()) {
			return false
		}
		const radius = this.Radius
		const hits = enemies.some(
			enemy =>
				this.IsValidEnemy(enemy, owner) &&
				enemy.Distance2D(owner) <= radius
		)
		if (!hits) {
			return false
		}
		this.Ability.UseAbility()
		this.MarkCast()
		return true
	}

	private IsPurgeWorthy(mod: Modifier, delay: number): boolean {
		if (!mod.IsValid) {
			return false
		}
		// IsBuff() is a method on Modifier; Slark's own buffs must be skipped.
		if (mod.IsBuff()) {
			return false
		}
		if (!PURGE_TARGETS.has(mod.Name)) {
			return false
		}
		const remaining = mod.RemainingTime
		// Permanent debuff (RemainingTime === 0 is treated as infinite by the
		// SDK) or duration outlasts our activation delay.
		return remaining <= 0 || remaining > delay
	}
}
