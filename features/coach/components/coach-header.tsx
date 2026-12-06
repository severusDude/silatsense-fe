export function CoachHeader() {
  return (
    <section aria-labelledby="coach-heading" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h1 id="coach-heading" className="text-xl font-bold tracking-tight">
          Dashboard Pelatih
        </h1>
        <p className="text-xs text-muted-foreground">
          Ringkasan performa latihan mandiri dan monitoring kinematika atlet binaan UKM UNSIL.
        </p>
      </div>
    </section>
  );
}
