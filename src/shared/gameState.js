// Access to the ONE shared game state (kept in the Phaser registry under 'game').
// After mutating it through src/core/state.js, call changed(scene) so the HUD redraws.

export const STATE_KEY = 'game';
export const STATE_CHANGED = 'state:changed';

export const getGame = (scene) => scene.registry.get(STATE_KEY);
export const changed = (scene) => scene.game.events.emit(STATE_CHANGED);
