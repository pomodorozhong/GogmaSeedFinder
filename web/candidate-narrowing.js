// Narrow Reset Bonuses search candidates with later observations, without searching again.

export const SLOTS_PER_ROLL = 5;

/**
 * Checks whether `current` repeats every value of `previous` and then adds at least
 * one more roll. Only then can the earlier search's candidates be narrowed instead
 * of searched again: a changed earlier roll could match seeds the search skipped.
 */
export function extendsObservations(previous, current) {
  if (current.length <= previous.length) return false;
  return previous.every((value, index) => current[index] === value);
}

/**
 * Keeps the candidates whose predicted rolls start with `observations`.
 * `predict(candidate, rollCount)` returns the flattened bonus IDs from the candidate's
 * saved position, five per roll.
 */
export function narrowCandidates(candidates, observations, predict) {
  const rollCount = observations.length / SLOTS_PER_ROLL;
  if (!Number.isInteger(rollCount) || rollCount < 1) {
    throw new Error("Observations must hold whole five-slot rolls.");
  }
  return candidates.filter((candidate) => {
    const predicted = predict(candidate, rollCount);
    return predicted.length >= observations.length &&
      observations.every((value, index) => predicted[index] === value);
  });
}
