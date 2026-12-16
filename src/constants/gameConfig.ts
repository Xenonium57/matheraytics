const GAME_CONFIG = {
  TILE_SIZE: 60,
  BOX_HALF_SIZE: {
    WIDTH: 0.45,
    HEIGHT: 0.45
  },
  CORE_HALF_SIZE: {
    WIDTH: 0.39,
    HEIGHT: 0.39
  },
  VIEW_W: 16,
  VIEW_H: 10,
  WORLD_W: 100,
  WORLD_H: 100,
  DEFAULT_RANGE: {
    MIN: -10,
    MAX: 10
  },
  CIRCLE_R: 0.2,
  ENABLE_PREVIEW: false,
  PHYSICS: {
    SPEED: 0.015,
    MAX_SPEED: 0.075,
    FRICTION: 0.8,
    JUMP_FORCE: 0.20,
    GRAVITY: -0.01,
    BOUNCE: 0.3,
  },
  ANCHOR_COLORS: {
    PRIMARY: 0x00dd00,
    SECONDARY: 0xff00ff,
    INTERCEPT: 0xffaa00,
    PREVIEW: 0xffffff,
  }
};

export default GAME_CONFIG;