







export const BASE_EXP_PER_LEVEL = 100;


export const STAT_POINTS_PER_LEVEL = 3;

export function expRequiredForLevel(level: number): bigint {
  return BigInt(level) * BigInt(BASE_EXP_PER_LEVEL);
}

export interface LevelProgress {
  level: number;
  experience: bigint;
  unspentPointsGained: number;
}






export function applyExperienceGain(
  currentLevel: number,
  currentExperience: bigint,
  gainedExperience: bigint,
): LevelProgress {
  let level = currentLevel;
  let experience = currentExperience + gainedExperience;
  let unspentPointsGained = 0;

  while (experience >= expRequiredForLevel(level)) {
    experience -= expRequiredForLevel(level);
    level += 1;
    unspentPointsGained += STAT_POINTS_PER_LEVEL;
  }

  return { level, experience, unspentPointsGained };
}
