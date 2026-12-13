import { useMemo, useState } from 'react';
import type { Species } from '../core/types';
import { getGeneColors, getGeneInitials, getSpriteCandidates } from '../core/sprites';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<AvatarSize, { box: string; text: string }> = {
  xs: { box: 'h-5 w-5 rounded-md', text: 'text-[8px]' },
  sm: { box: 'h-7 w-7 rounded-lg', text: 'text-[9px]' },
  md: { box: 'h-10 w-10 rounded-xl', text: 'text-[11px]' },
  lg: { box: 'h-12 w-12 rounded-xl', text: 'text-xs' },
  xl: { box: 'h-14 w-14 rounded-2xl', text: 'text-sm' },
};

export function MountAvatar({
  species,
  name,
  size = 'md',
  className = '',
}: {
  species: Species;
  name: string;
  size?: AvatarSize;
  className?: string;
}) {
  const candidates = useMemo(() => getSpriteCandidates(species, name), [species, name]);
  const [c1, c2] = useMemo(() => getGeneColors(name), [name]);
  const initials = useMemo(() => getGeneInitials(name), [name]);

  const avatarKey = `${species}:${name}`;
  const [imgState, setImgState] = useState<{ key: string; idx: number; loaded: boolean }>({
    key: avatarKey,
    idx: 0,
    loaded: false,
  });

  const idx = imgState.key === avatarKey ? imgState.idx : 0;
  const loaded = imgState.key === avatarKey ? imgState.loaded : false;

  const activeUrl = idx < candidates.length ? candidates[idx] : null;
  const bg =
    c1 === c2
      ? `linear-gradient(135deg, ${c1}, #0f172a)`
      : `linear-gradient(135deg, ${c1} 0%, ${c1} 48%, ${c2} 52%, ${c2} 100%)`;

  const sz = SIZE_CLASSES[size];

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden shadow-inner ${sz.box} ${className}`}
      style={{
        background: bg,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 2px 6px rgba(0,0,0,0.18)',
      }}
      title={name}
    >
      <span
        className={`font-extrabold text-white drop-shadow transition-opacity ${sz.text} ${
          loaded ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {initials}
      </span>
      {activeUrl && (
        <img
          src={activeUrl}
          alt={name}
          loading="lazy"
          onLoad={() => setImgState({ key: avatarKey, idx, loaded: true })}
          onError={() => setImgState({ key: avatarKey, idx: idx + 1, loaded: false })}
          className={`absolute inset-0 h-full w-full object-contain p-0.5 transition-opacity ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ background: loaded ? 'rgba(15, 23, 42, 0.22)' : 'transparent' }}
        />
      )}
    </div>
  );
}
