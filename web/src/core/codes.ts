import type { MountDefinition, Sex } from './types';

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function buildCode(def: MountDefinition, sex: Sex): string {
  const sexDigit = sex === 'M' ? '1' : '2';
  return `${def.genCode}${def.num}${sexDigit}`;
}

export interface DecodedCode {
  valid: boolean;
  error?: string;
  def?: MountDefinition;
  sex?: Sex;
  code?: string;
}

export function decodeCode(raw: string, catalog: MountDefinition[]): DecodedCode {
  const cleaned = raw.replace(/\s+/g, '');
  if (!/^\d{4}$/.test(cleaned)) {
    return { valid: false, error: 'Le code doit contenir exactement 4 chiffres (GNNS).' };
  }
  const genCode = Number(cleaned[0]);
  const num = cleaned.slice(1, 3);
  const sexDigit = cleaned[3];
  if (sexDigit !== '1' && sexDigit !== '2') {
    return { valid: false, error: 'Le 4e chiffre (sexe) doit être 1 (Mâle) ou 2 (Femelle).' };
  }
  const def = catalog.find((d) => d.genCode === genCode && d.num === num);
  if (!def) {
    return { valid: false, error: `Aucune variété trouvée pour gén ${genCode + 1} · n°${num}.` };
  }
  return {
    valid: true,
    def,
    sex: sexDigit === '1' ? 'M' : 'F',
    code: cleaned,
  };
}

export function stateLabel(state: 'fertile' | 'feconde' | 'sterile'): string {
  if (state === 'feconde') return 'Féconde';
  if (state === 'sterile') return 'Stérile';
  return 'Fertile';
}

export function sexLabel(sex: Sex): string {
  return sex === 'M' ? 'Mâle' : 'Femelle';
}

export function nextState(
  state: 'fertile' | 'feconde' | 'sterile'
): 'fertile' | 'feconde' | 'sterile' {
  if (state === 'fertile') return 'feconde';
  if (state === 'feconde') return 'sterile';
  return 'fertile';
}
