import { WeaponType } from '@prisma/client';








export interface CombatSnapshot {
  combatantId: string;
  strength: number;
  agility: number;
  endurance: number;
  intelligence: number;
  attackPower: number;
  damageMin?: number;
  damageMax?: number;
  defensePower: number;
  parryRating: number;
  maxHpBonus?: number;
  criticalChanceBonus?: number;
  weaponExpertiseLevel: number;
  weaponType: WeaponType | null;

  hitChanceModifier?: number;
  evasionChanceModifier?: number;
  parryChanceModifier?: number;
  criticalChanceModifier?: number;
  criticalResistanceModifier?: number;
  damageDealtMultiplier?: number;
  damageTakenMultiplier?: number;
}

export interface AttackOutcome {
  hit: boolean;
  parried: boolean;
  critical: boolean;
  damage: number;
}
