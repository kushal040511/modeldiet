const CHECKS = [
  { name: "Smaller model", detail: "Is a cheaper one good enough?" },
  { name: "Routing", detail: "Can easy requests go elsewhere?" },
  { name: "Prompt caching", detail: "Do you resend the same prefix?" },
  { name: "Batch pricing", detail: "Can any of it wait a day?" },
];

/** Styled after the nutrition panel on food packaging. */
export function CostLabel() {
  return (
    <section
      aria-labelledby="cost-facts"
      className="w-full max-w-md border-2 border-ink bg-white p-5 lg:justify-self-end"
    >
      <h2 id="cost-facts" className="text-4xl font-extrabold tracking-tight">
        Cost Facts
      </h2>
      <p className="border-b-[12px] border-ink pb-2">
        What we check for each workload
      </p>
      <dl>
        {CHECKS.map(({ name, detail }) => (
          <div key={name} className="border-b border-ink py-3">
            <dt className="text-lg font-bold">{name}</dt>
            <dd className="text-ink-soft">{detail}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t-4 border-ink pt-3 text-sm text-ink-soft">
        If your setup is already efficient, we&rsquo;ll tell you.
      </p>
    </section>
  );
}
