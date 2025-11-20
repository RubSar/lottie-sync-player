// Fallback Values for Environment Variables
const FALLBACK_MAX_PLAYERS_COUNT = 4;

// Environment Variables
const ENV_MAX_PLAYERS_COUNT = Number(import.meta.env.VITE_MAX_PLAYERS_COUNT);

export const MAX_PLAYERS_COUNT =
  Number.isFinite(ENV_MAX_PLAYERS_COUNT) && ENV_MAX_PLAYERS_COUNT > 0
    ? ENV_MAX_PLAYERS_COUNT
    : FALLBACK_MAX_PLAYERS_COUNT;
