export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition hover:opacity-90"
      style={{ color: checked ? 'var(--text)' : 'var(--text-muted)' }}
    >
      <span
        className="relative inline-block h-[19px] w-[34px] shrink-0 rounded-full transition-colors"
        style={{ backgroundColor: checked ? 'var(--sp)' : 'var(--border-strong)' }}
      >
        <span
          className="absolute top-[2px] left-[2px] h-[15px] w-[15px] rounded-full bg-white shadow transition-transform"
          style={{ transform: checked ? 'translateX(15px)' : 'translateX(0)' }}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}
