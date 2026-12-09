export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Carregando" className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="h-10 w-48 animate-pulse rounded-xl bg-wash" />
      <div className="h-44 animate-pulse rounded-3xl bg-wash" />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="h-56 animate-pulse rounded-2xl bg-wash" />
        <div className="h-56 animate-pulse rounded-2xl bg-wash" />
      </div>
    </div>
  );
}
