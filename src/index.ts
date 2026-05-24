import "github.com/octarine-public/wrapper/index"

import { SlarkController } from "./Core/SlarkController.js"

/**
 * Entry point.
 *
 * Side-effect import of the wrapper barrel (`index`) sets up the runtime
 * globals (`EventsSDK`, `LocalPlayer`, `Menu`, ...). After that, instantiating
 * the controller is enough — it self-registers all required event handlers.
 */
new SlarkController()
