import {
	Entity,
	EventsSDK,
	LinearProjectile,
	npc_dota_hero_slark,
	TrackingProjectile
} from "github.com/octarine-public/wrapper/wrapper/Imports"

import { SlarkAbilities } from "../Abilities/Slark/index.js"
import { CombatModule } from "../Combat/Combat.js"
import { DodgerModule } from "../Movement/Dodger.js"
import { MovementModule } from "../Movement/Movement.js"
import { SlarkContext } from "./Context.js"
import { SlarkMenu } from "./Menu.js"
import { ThreatSnapshot } from "./Threat.js"

/**
 * Top-level orchestrator: owns the context, wires up subsystems, registers
 * EventsSDK handlers and tears everything down on game end.
 */
export class SlarkController {
	private readonly menu = new SlarkMenu()
	private readonly ctx = new SlarkContext(this.menu)
	private readonly threat = new ThreatSnapshot()
	private readonly combat = new CombatModule(this.ctx, this.threat)
	private readonly movement = new MovementModule(this.ctx, this.threat)
	private readonly dodger = new DodgerModule(this.ctx)

	constructor() {
		EventsSDK.on("EntityCreated", ent => this.OnEntityCreated(ent))
		EventsSDK.on("EntityDestroyed", ent => this.OnEntityDestroyed(ent))
		EventsSDK.on("GameEnded", () => this.OnGameEnded())
		EventsSDK.on("PostDataUpdate", () => this.OnPostDataUpdate())
		EventsSDK.on("LinearProjectileCreated", proj =>
			this.OnLinearProjectile(proj)
		)
		EventsSDK.on("TrackingProjectileCreated", proj =>
			this.OnTrackingProjectile(proj)
		)
	}

	// --- Entity lifecycle ---------------------------------------------------

	private OnEntityCreated(ent: Entity): void {
		if (!(ent instanceof npc_dota_hero_slark)) {
			return
		}
		if (!ent.IsControllable) {
			return
		}
		this.TryAttach(ent)
	}

	private OnEntityDestroyed(ent: Entity): void {
		if (ent === this.ctx.Hero) {
			this.ctx.Detach()
		}
	}

	private OnGameEnded(): void {
		this.ctx.Detach()
	}

	private TryAttach(hero: npc_dota_hero_slark): void {
		const abilities = SlarkAbilities.TryResolve(hero)
		if (abilities === undefined) {
			return
		}
		this.ctx.Attach(hero, abilities)
	}

	// --- Main tick ----------------------------------------------------------

	private OnPostDataUpdate(): void {
		if (this.ctx.Hero !== undefined && this.ctx.Abilities === undefined) {
			// Abilities arrive after the hero entity on respawn / first spawn;
			// re-attempt resolution every frame until they exist.
			const abilities = SlarkAbilities.TryResolve(this.ctx.Hero)
			if (abilities !== undefined) {
				this.ctx.Attach(this.ctx.Hero, abilities)
			}
		}
		if (!this.ctx.IsActive) {
			return
		}
		const comboHeld = this.menu.ComboKey.isPressed
		this.combat.OnTick(comboHeld)
		this.movement.OnTick(comboHeld)
	}

	// --- Projectile events --------------------------------------------------

	private OnLinearProjectile(proj: LinearProjectile): void {
		this.dodger.OnLinearProjectile(proj)
	}

	private OnTrackingProjectile(proj: TrackingProjectile): void {
		this.dodger.OnTrackingProjectile(proj)
	}
}
