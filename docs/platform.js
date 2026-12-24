// Local storage can save immediately. Station archives are rate-limited.
export const archiveInterval = 0

// These derivatives have PNG fallbacks. Keep the model skins at full resolution.
export const webImages = new Set([
  'table',
  'garnishes',
  'trinkets',
  'pockets',
  'film',
  'liner',
  'catalog',
])
