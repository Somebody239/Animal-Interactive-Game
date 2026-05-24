/**
 * Generate a player ID from name
 */
export function generatePlayerId(name) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return `${slug}-${Date.now().toString(36)}`;
}

/**
 * Generate a random group name
 */
const GROUP_NAMES = [
  'Acorn', 'Birch', 'Cedar', 'Dune', 'Elm', 'Fern', 'Grove', 'Haven',
  'Ivy', 'Jade', 'Kelp', 'Lark', 'Moss', 'Nest', 'Oak', 'Pine',
  'Quill', 'Reed', 'Stone', 'Tide', 'Umber', 'Vale', 'Wren', 'Yarrow',
];

let groupNameIndex = 0;
export function getNextGroupName() {
  const name = GROUP_NAMES[groupNameIndex % GROUP_NAMES.length];
  groupNameIndex++;
  return `Group ${name}`;
}

export function resetGroupNames() {
  groupNameIndex = 0;
}

/**
 * Format seconds as M:SS
 */
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Get current unix timestamp in ms
 */
export function now() {
  return Date.now();
}
