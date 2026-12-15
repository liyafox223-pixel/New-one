type Props = {
  eyebrow: string;
  title: string;
  paragraphs: string[];
};

export function InfoPage({ eyebrow, title, paragraphs }: Props) {
  return (
    <section className="page-section">
      <div className="shell narrow-shell">
        <div className="page-heading"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div>
        <div className="prose">{paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
      </div>
    </section>
  );
}
