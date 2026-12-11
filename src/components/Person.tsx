export const personColor = (name: string) => (name.startsWith("É") || name.toLowerCase().startsWith("e") ? "var(--color-coral)" : "var(--color-cobalt)");

export function Dot({ name, size = 8 }: { name: string; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: personColor(name) }} />;
}

export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold text-white" style={{ background: personColor(name) }}>
      {name.charAt(0)}
    </span>
  );
}
