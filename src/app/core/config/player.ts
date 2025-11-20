export const SUPPORTED_PLAYERS = [
  { name: 'DotLottie' },
  { name: 'WebLottie' },
  { name: 'Skottie', disabled: true },
];

export const DOT_LOTTIE_VERSIONS = [
  'latest',
  '2.6.0',
  '2.5.0',
  '2.4.0',
  '2.3.0',
  '2.2.0',
  '2.1.0',
  '2.0.1',
];

export const LOTTIE_WEB_VERSIONS = ['5.7.0', '5.8.0', '5.9.0'];

export const SKOTTIE_VERSIONS = ['0.1.0', '0.2.0'];

export const SUPPORTED_VERSIONS: Record<string, string[]> = {
  DotLottie: DOT_LOTTIE_VERSIONS,
  WebLottie: LOTTIE_WEB_VERSIONS,
  Skottie: SKOTTIE_VERSIONS,
};

export const DEFAULT_PLAYER_VERSION = {
  DotLottie: DOT_LOTTIE_VERSIONS[0],
  WebLottie: LOTTIE_WEB_VERSIONS[0],
  Skottie: SKOTTIE_VERSIONS[0],
};
