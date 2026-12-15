export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 900;

export const PLAYER = {
  speed: 320,
  acceleration: 1900,
  drag: 1650,
  // A held jump rises about 164 px before collision and landing adjustments.
  jumpVelocity: -735,
  gravity: 1650,
  coyoteMs: 120,
  jumpBufferMs: 140,
  dashSpeed: 760,
  dashMs: 155,
  dashCooldownMs: 1100,
} as const;

export const COLORS = {
  background: 0x030712,
  cyan: 0x22d3ee,
  blue: 0x3b82f6,
  violet: 0x8b5cf6,
  green: 0x34d399,
  rose: 0xfb7185,
  white: 0xf8fafc,
  slate: 0x94a3b8,
} as const;
