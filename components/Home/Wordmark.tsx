export function Wordmark() {
  return (
    <div className="text-center">
      <h1
        className="font-serif text-7xl font-normal text-ink leading-none"
        style={{ fontFamily: "var(--font-source-serif)", fontSize: "64px", fontWeight: 400 }}
      >
        Sequitur
      </h1>
      <p
        className="font-sans text-ink-secondary mt-3"
        style={{ fontSize: "17px", fontFamily: "var(--font-inter)" }}
      >
        Follow a rule from one case to the next.
      </p>
    </div>
  );
}
