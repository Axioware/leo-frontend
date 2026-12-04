/** The demo "today". All relative date ranges resolve against this constant. */
export const DEMO_NOW = new Date(2026, 11, 2, 12, 0, 0)

const SESSION_START = Date.now()
/** Demo clock: starts at DEMO_NOW and advances in real time, so timestamps stay consistent with the seed. */
export const demoNow = () => DEMO_NOW.getTime() + (Date.now() - SESSION_START)
