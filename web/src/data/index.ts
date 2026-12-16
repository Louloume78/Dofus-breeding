import type { MountDefinition, Species } from '../core/types';
import { DRAGODINDES } from './dragodindes';
import { VOLKORNES } from './volkornes';
import { MULDOS } from './muldos';

export const SPECIES_META: Record<
  Species,
  { label: string; short: string; hasRecipes: boolean; countLabel: string }
> = {
  dragodinde: {
    label: 'Dragodindes',
    short: 'DD',
    hasRecipes: true,
    countLabel: '66 variétés · recettes complètes',
  },
  volkorne: {
    label: 'Volkornes',
    short: 'VK',
    hasRecipes: true,
    countLabel: '120 variétés · recettes complètes',
  },
  muldo: {
    label: 'Muldos',
    short: 'ML',
    hasRecipes: true,
    countLabel: '120 variétés · recettes complètes',
  },
};

export const ALL_CATALOG: MountDefinition[] = [...DRAGODINDES, ...VOLKORNES, ...MULDOS];

export function getCatalog(species: Species): MountDefinition[] {
  if (species === 'dragodinde') return DRAGODINDES;
  if (species === 'volkorne') return VOLKORNES;
  return MULDOS;
}
