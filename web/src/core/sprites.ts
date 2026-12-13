import type { Species } from './types';

const DPLN_BASE =
  'https://www.dofuspourlesnoobs.com/uploads/1/3/0/1/13010384/custom_themes/586567114324766674/files/mounts';

const SPECIES_FOLDER: Record<Species, string> = {
  dragodinde: 'dragodindes',
  volkorne: 'volkornes',
  muldo: 'muldos',
};

const GENE_COLORS: Record<string, string> = {
  amande: '#c2a67a',
  ambre: '#d97706',
  amethyste: '#9333ea',
  azur: '#0284c7',
  'aigue-marine': '#0d9488',
  corail: '#f97316',
  dore: '#eab308',
  doree: '#eab308',
  ebene: '#272932',
  emeraude: '#10b981',
  indigo: '#3b5bdb',
  ivoire: '#ddd6c7',
  jade: '#059669',
  orchidee: '#d63384',
  pourpre: '#9b2226',
  prune: '#7e22ce',
  rousse: '#c45b2d',
  roux: '#c45b2d',
  rubis: '#e11d48',
  saphir: '#1d4ed8',
  turquoise: '#06b6d4',
};

function slugify(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function splitGenes(name: string): [string, string] {
  const parts = name
    .split(/\s+et\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts[1]];
  const single = parts[0] ?? name;
  return [single, single];
}

export function getGeneColors(name: string): [string, string] {
  const [g1, g2] = splitGenes(name);
  const c1 = GENE_COLORS[slugify(g1)] ?? '#64748b';
  const c2 = GENE_COLORS[slugify(g2)] ?? c1;
  return [c1, c2];
}

export function getGeneInitials(name: string): string {
  const [g1, g2] = splitGenes(name);
  if (g1 === g2) return g1.slice(0, 2).toUpperCase();
  return `${g1[0] ?? ''}${g2[0] ?? ''}`.toUpperCase();
}

export function getSpriteCandidates(species: Species, name: string): string[] {
  const folder = SPECIES_FOLDER[species];
  const [g1, g2] = splitGenes(name);
  const s1 = slugify(g1);
  const s2 = slugify(g2);

  if (!s1) return [];
  if (s1 === s2) {
    return [`${DPLN_BASE}/${folder}/${s1}.png`];
  }
  return [
    `${DPLN_BASE}/${folder}/${s1}-${s2}.png`,
    `${DPLN_BASE}/${folder}/${s2}-${s1}.png`,
  ];
}

export function getSpeciesRepresentativeSprite(species: Species): string {
  if (species === 'dragodinde') return `${DPLN_BASE}/dragodindes/emeraude.png`;
  if (species === 'volkorne') return `${DPLN_BASE}/volkornes/dore.png`;
  return `${DPLN_BASE}/muldos/turquoise.png`;
}
