import { TaskManager } from "github.com/octarine-public/wrapper/wrapper/Imports"

/**
 * Async helper that yields execution back to the engine for `ms` milliseconds.
 * Backed by `TaskManager.Begin` — drives off `PostDataUpdate`, so it is safe to
 * await from within event callbacks without blocking the main loop.
 */
export function FrameDelay(ms: number = 0): Promise<void> {
	return new Promise<void>(resolve => {
		TaskManager.Begin(() => resolve(), Math.max(0, ms))
	})
}

/**
 * One physics tick (~33 ms by default game tick interval).
 * Mirrors the `FrameDelay()` idiom used in other Dota scripting frameworks.
 */
export function NextFrame(): Promise<void> {
	return FrameDelay(0)
}
