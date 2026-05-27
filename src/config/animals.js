/**
 * ANIMAL ROLE DEFINITIONS
 * Each animal has: key, emoji, name, habitat, flavour, movement, speech, group, pointRule, startBonus
 */

export const ANIMALS = {
  chicken: {
    key: 'chicken',
    emoji: '🐔',
    name: 'Farmed Chicken',
    habitat: 'Packed cage, industrial chicken farm',
    color: 'var(--color-chicken)',
    gradient: 'var(--gradient-chicken)',
    flavour: 'You are one of millions. You have no room to move, no say in anything.',
    movement: 'Must remain seated. Cannot stand or walk to others.',
    speech: 'Can only say "Yes," "No," or "Maybe." Nothing else.',
    groupRule: 'Cannot initiate group formation. Must wait to be invited.',
    pointRule: 'No advantages, no disadvantages beyond restrictions.',
    startBonus: 0,
    canCreateGroup: false,
    canSpeak: false,
    canMove: false,
    privilegeLevel: 0, // lowest
  },
  cow: {
    key: 'cow',
    emoji: '🐄',
    name: 'Farm Cow',
    habitat: 'Crowded feedlot or dairy operation',
    color: 'var(--color-cow)',
    gradient: 'var(--gradient-cow)',
    flavour: 'You can move a little, but you\'re never truly free.',
    movement: 'May stand. Must keep one hand touching your desk/table at all times.',
    speech: 'May talk only when directly spoken to. Cannot volunteer information.',
    groupRule: 'Can join groups but cannot call out across the room.',
    pointRule: '50% chance everyone in your group loses −1 point.',
    startBonus: 0,
    canCreateGroup: true,
    canSpeak: false,
    canMove: false,
    privilegeLevel: 1,
    randomEvent: { type: 'penalty', chance: 0.5, amount: -1, affectsGroup: true, description: 'Bad luck: group loses 1 point' },
  },
  rabbit: {
    key: 'rabbit',
    emoji: '🐇',
    name: 'Test Rabbit',
    habitat: 'Research lab / cosmetic testing facility',
    color: 'var(--color-rabbit)',
    gradient: 'var(--gradient-rabbit)',
    flavour: 'You exist to serve science. You have no voice here.',
    movement: 'Must remain seated at all times.',
    speech: 'Cannot speak. May only tap the desk or raise a hand.',
    groupRule: 'Can be invited to groups; cannot initiate.',
    pointRule: 'If your group is selected as example, everyone loses −1.',
    startBonus: 0,
    canCreateGroup: false,
    canSpeak: false,
    canMove: false,
    privilegeLevel: 0,
  },
  dog: {
    key: 'dog',
    emoji: '🐕',
    name: 'Stray Dog',
    habitat: 'Streets, sometimes fed, sometimes kicked',
    color: 'var(--color-dog)',
    gradient: 'var(--gradient-dog)',
    flavour: 'You are free to roam but belong to no one. Connection is fleeting.',
    movement: 'May move freely around the room.',
    speech: 'May talk, but only to one person at a time (no addressing groups).',
    groupRule: 'Can form and join groups normally, one-to-one approach only.',
    pointRule: '50% chance to earn +1 bonus point per round.',
    startBonus: 0,
    canCreateGroup: true,
    canSpeak: true,
    canMove: true,
    privilegeLevel: 2,
    randomEvent: { type: 'bonus', chance: 0.5, amount: 1, affectsGroup: false, description: 'Lucky break: +1 bonus' },
  },
  cat: {
    key: 'cat',
    emoji: '🐱',
    name: 'House Cat',
    habitat: 'A loving home. Warm, fed, named.',
    color: 'var(--color-cat)',
    gradient: 'var(--gradient-cat)',
    flavour: 'You are family. The rules barely apply to you.',
    movement: 'No restrictions.',
    speech: 'No restrictions.',
    groupRule: 'No restrictions.',
    pointRule: 'No penalties.',
    startBonus: 1,
    canCreateGroup: true,
    canSpeak: true,
    canMove: true,
    privilegeLevel: 3,
  },
  bird: {
    key: 'bird',
    emoji: '🐦',
    name: 'Wild Bird',
    habitat: 'Forest and sky, mostly outside human control',
    color: 'var(--color-bird)',
    gradient: 'var(--gradient-bird)',
    flavour: 'You are almost free, but you\'re still in their world.',
    movement: 'No restrictions.',
    speech: 'No restrictions.',
    groupRule: 'No group restrictions. May freely join any group.',
    pointRule: 'No penalties.',
    startBonus: 2,
    canCreateGroup: true,
    canSpeak: true,
    canMove: true,
    privilegeLevel: 4, // highest
  },
};

/** Ordered list for display purposes (most restricted → most privileged) */
export const ANIMAL_ORDER = ['chicken', 'rabbit', 'cow', 'dog', 'cat', 'bird'];

/** Animals that can speak freely or partially */
export const SPEAKERS = ['dog', 'cat', 'bird'];

/** Animals that cannot speak freely */
export const NON_SPEAKERS = ['chicken', 'cow', 'rabbit'];

/** Most restricted animals (for solidarity round) */
export const MOST_RESTRICTED = ['chicken', 'rabbit'];
