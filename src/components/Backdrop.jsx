/** Slow moving colour glows behind every page. */
export default function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-40 -left-32 size-[38rem] animate-drift rounded-full bg-teal-500/[0.18] blur-3xl" />
      <div className="absolute top-1/3 -right-40 size-[34rem] animate-drift rounded-full bg-indigo-500/[0.17] blur-3xl [animation-delay:-9s]" />
      <div className="absolute -bottom-48 left-1/4 size-[30rem] animate-drift rounded-full bg-violet-500/[0.13] blur-3xl [animation-delay:-18s]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,var(--color-ink)_75%)]" />
    </div>
  );
}
