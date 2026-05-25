/**
 * ANIMAL DISTRIBUTION FORMULA
 * Works for 8–24 players. Chickens are always the remainder (largest group).
 */

export function distributeAnimals(n, testMode = false) {
  if (n < 8) {
    if (!testMode) {
      throw new Error('Need at least 8 players');
    }
    // Test mode: distribute available roles sequentially among fewer players
    const testRoles = ['chicken', 'bird', 'cow', 'rabbit', 'dog', 'cat'];
    const dist = { chicken: 0, cow: 0, rabbit: 0, dog: 0, cat: 0, bird: 0 };
    for (let i = 0; i < n; i++) {
      const role = testRoles[i % testRoles.length];
      dist[role] = (dist[role] || 0) + 1;
    }
    return dist;
  }
  if (n > 30) throw new Error('Maximum 30 players supported');


  let birds    = n >= 20 ? 2 : 1;
  let cats     = Math.max(1, Math.floor(n * 0.13));
  let dogs     = Math.max(1, Math.floor(n * 0.13));
  let rabbits  = Math.max(1, Math.floor(n * 0.17));
  let cows     = Math.max(1, Math.floor(n * 0.18));
  let chickens = n - birds - cats - dogs - rabbits - cows;

  // Safety: ensure chickens never goes below 1
  while (chickens < 1) {
    // Steal from the largest non-chicken pool
    const pools = { cows, rabbits, dogs, cats };
    const largest = Object.entries(pools).sort((a, b) => b[1] - a[1])[0];
    if (largest[1] <= 1) break; // can't steal anymore
    switch (largest[0]) {
      case 'cows': cows--; break;
      case 'rabbits': rabbits--; break;
      case 'dogs': dogs--; break;
      case 'cats': cats--; break;
    }
    chickens++;
  }

  return { chicken: chickens, cow: cows, rabbit: rabbits, dog: dogs, cat: cats, bird: birds };
}

/**
 * Create a shuffled assignment array from distribution
 * Returns array like ['chicken', 'chicken', 'cow', 'bird', ...]
 */
export function createAssignmentArray(distribution) {
  const assignments = [];
  for (const [animal, count] of Object.entries(distribution)) {
    for (let i = 0; i < count; i++) {
      assignments.push(animal);
    }
  }
  // Fisher-Yates shuffle
  for (let i = assignments.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [assignments[i], assignments[j]] = [assignments[j], assignments[i]];
  }
  return assignments;
}
