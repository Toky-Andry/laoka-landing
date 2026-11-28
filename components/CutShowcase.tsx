import CutScene from './CutScene';

export default function CutShowcase() {
  return (
    <section
      id="decoupe"
      className="relative isolate overflow-hidden border-y border-ink/5 bg-[linear-gradient(180deg,#fff8ee_0%,#fbead4_100%)]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(78%_92%_at_50%_0%,rgba(255,255,255,0.85),transparent_70%)]"
      />
      {/* Halte de l’assiette voyageuse, discrète dans un coin. */}
      <div data-dock className="pointer-events-none absolute right-6 top-6 z-10 hidden h-20 w-20 md:block" />
      <CutScene />
    </section>
  );
}
