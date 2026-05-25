import { ANIMALS, SPEAKERS, MOST_RESTRICTED } from '../config/animals.js';
import { ROUNDS } from '../config/rounds.js';

/**
 * Calculate scores for all players after a round.
 * Pure function — takes data, returns score objects.
 */
export function calculateRoundScores(players, groups, round, cowRolls, dogRolls, penalties, rabbitExampleGroups, solidarityForfeits) {
  const scores = {};
  const roundConfig = ROUNDS[round - 1];

  for (const [playerId, player] of Object.entries(players)) {
    const animal = player.animal;
    const animalDef = ANIMALS[animal];
    if (!animalDef) continue;

    // Start bonus (cat: +1, bird: +2)
    let startBonus = animalDef.startBonus || 0;

    // Check solidarity forfeit
    if (solidarityForfeits && solidarityForfeits[playerId]) {
      startBonus = 0;
    }

    // Group completion bonus
    let completionBonus = 0;
    const playerGroup = player.groupId ? groups[player.groupId] : null;
    const isGroupValid = playerGroup ? validateGroup(playerGroup, players, roundConfig) : false;
    
    if (isGroupValid) {
      completionBonus = 2;
    }

    // Group bonus from random events
    let groupBonus = 0;

    // Cow bad luck: if a cow in the group rolled bad, everyone in group loses 1
    if (isGroupValid) {
      const groupMembers = Array.isArray(playerGroup.members) ? playerGroup.members : Object.keys(playerGroup.members || {});
      for (const memberId of groupMembers) {
        if (cowRolls && cowRolls[memberId] === true) {
          groupBonus -= 1;
        }
      }
    }

    // Dog personal bonus
    if (animal === 'dog' && dogRolls && dogRolls[playerId] === true) {
      groupBonus += 1;
    }

    // Rabbit example penalty
    if (playerGroup && rabbitExampleGroups && rabbitExampleGroups[player.groupId]) {
      groupBonus -= 1;
    }

    // Teacher penalties
    const penaltyAmount = (penalties && penalties[playerId]) || 0;

    const total = startBonus + completionBonus + groupBonus - penaltyAmount;

    scores[playerId] = {
      startBonus,
      completionBonus,
      groupBonus,
      penalty: penaltyAmount,
      total,
    };
  }

  return scores;
}

/**
 * Simulate a coin flip (50% chance)
 */
export function coinFlip() {
  return Math.random() < 0.5;
}

/**
 * Validate a group against a round's requirements
 */
export function validateGroup(group, players, roundConfig) {
  const memberIds = Array.isArray(group.members) ? group.members : Object.keys(group.members || {});
  const memberAnimals = memberIds.map(id => players[id]?.animal).filter(Boolean);
  const size = memberAnimals.length;

  // Check group size
  if (size < roundConfig.groupSize.min) return false;
  if (roundConfig.groupSize.max !== Infinity && size > roundConfig.groupSize.max) return false;

  // Check mustInclude
  if (roundConfig.mustInclude) {
    for (const [animal, minCount] of Object.entries(roundConfig.mustInclude)) {
      const count = memberAnimals.filter(a => a === animal).length;
      if (count < minCount) return false;
    }
  }

  // Check mustIncludeOneOf
  if (roundConfig.mustIncludeOneOf) {
    const hasOne = roundConfig.mustIncludeOneOf.some(a => memberAnimals.includes(a));
    if (!hasOne) return false;
  }

  // Custom validations
  if (roundConfig.customValidation === 'speakersOutnumber') {
    const speakerCount = memberAnimals.filter(a => SPEAKERS.includes(a)).length;
    const nonSpeakerCount = size - speakerCount;
    if (speakerCount <= nonSpeakerCount) return false;
  }

  if (roundConfig.customValidation === 'solidarityCount') {
    const restrictedCount = memberAnimals.filter(a => MOST_RESTRICTED.includes(a)).length;
    if (restrictedCount < (roundConfig.solidarityMinRestricted || 2)) return false;
  }

  return true;
}
