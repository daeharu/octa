import {
	ImageData,
	KeyBind,
	Menu as MenuSDK,
	Slider,
	Toggle
} from "github.com/octarine-public/wrapper/wrapper/Imports"

/**
 * Strongly-typed menu tree for the Slark script.
 *
 * The wrapper's `Menu` API is fluent — every leaf returns a typed control
 * (`Toggle`, `Slider`, `KeyBind`, ...). We just hold references to the leaves
 * we need to consult at runtime; nothing here ever mutates UI state directly.
 */
export class SlarkMenu {
	public readonly Root = MenuSDK.AddEntry(
		"Slark",
		ImageData.GetHeroTexture("npc_dota_hero_slark", false)
	)

	// ------------------------ General ------------------------
	public readonly Enabled: Toggle = this.Root.AddToggle(
		"Enable",
		false,
		"Master switch for the script"
	)
	public readonly ComboKey: KeyBind = this.Root.AddKeybind(
		"Combo key",
		"",
		"Hold to engage in Hit & Run combat"
	)

	// ------------------------ Hit & Run ----------------------
	private readonly HitRunTree = this.Root.AddNode(
		"Hit & Run",
		"",
		"Sticky chase + auto-retreat behaviour"
	)
	public readonly HitRunEnabled: Toggle = this.HitRunTree.AddToggle(
		"Enable",
		true
	)
	public readonly HitRunMinHP: Slider = this.HitRunTree.AddSlider(
		"Disengage below HP %",
		25,
		5,
		90,
		0,
		"Retreat when our HP falls below this percentage"
	)
	public readonly HitRunEnemyHP: Slider = this.HitRunTree.AddSlider(
		"Stop chase when enemy HP %",
		95,
		10,
		100,
		0,
		"Stop sticking when the target heals back above this threshold"
	)
	public readonly HitRunMaxThreat: Slider = this.HitRunTree.AddSlider(
		"Max nearby enemies",
		2,
		1,
		5,
		0,
		"Run away if more than this many enemies are in attack range"
	)
	public readonly HitRunOvershoot: Slider = this.HitRunTree.AddSlider(
		"Approach overshoot",
		60,
		0,
		200,
		0,
		"How far past attack range we move when sticking"
	)

	// ------------------------ Dodger -------------------------
	private readonly DodgerTree = this.Root.AddNode(
		"Dodger",
		"",
		"Reactive avoidance of dangerous skillshots/casts"
	)
	public readonly DodgerEnabled: Toggle = this.DodgerTree.AddToggle(
		"Enable",
		true
	)
	public readonly DodgerUsePounce: Toggle = this.DodgerTree.AddToggle(
		"Use Pounce to dodge",
		true,
		"Burn Pounce charges to side-step linear projectiles"
	)
	public readonly DodgerUseShadowDance: Toggle = this.DodgerTree.AddToggle(
		"Use Shadow Dance to dodge",
		true,
		"Pop Shadow Dance when caught in a tracking projectile or low HP"
	)
	public readonly DodgerSafetyHP: Slider = this.DodgerTree.AddSlider(
		"Shadow Dance panic HP %",
		25,
		5,
		60
	)

	// ------------------------ Abilities ----------------------
	private readonly AbilityTree = this.Root.AddNode(
		"Abilities",
		"",
		"Per-ability usage toggles"
	)
	public readonly UseDarkPact: Toggle = this.AbilityTree.AddToggle(
		"Auto Dark Pact",
		true,
		"Cast Dark Pact to purge dangerous debuffs / poke AOE"
	)
	public readonly DarkPactPurgeOnly: Toggle = this.AbilityTree.AddToggle(
		"Dark Pact: purge mode",
		false,
		"Only cast Dark Pact when a purgeable debuff is on Slark"
	)
	public readonly UsePounce: Toggle = this.AbilityTree.AddToggle(
		"Auto Pounce (engage)",
		true
	)
	public readonly UseShadowDance: Toggle = this.AbilityTree.AddToggle(
		"Auto Shadow Dance",
		true
	)
}
