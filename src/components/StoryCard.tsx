import Swatch from './Swatch';

type Story = { quote: string; who: string; item: string; from: number[]; to: number };

/** n: 몇 번째 편지인지 (1부터). letters/01-전.jpg, letters/01-후.jpg 사진이 있으면 씁니다. */
export default function StoryCard({ s, n }: { s: Story; n?: number }) {
  const key = n ? String(n).padStart(2, '0') : null;
  return (
    <figure className="story" style={{ margin: 0 }}>
      <div className="story-swatch" aria-hidden>
        <div className="from">
          {s.from.map((f, i) => <Swatch key={i} i={f} photo={key ? `letters/${key}-before-${i + 1}` : undefined} />)}
        </div>
        <Swatch i={s.to} photo={key ? `letters/${key}-after` : undefined} className="to" />
      </div>
      <blockquote>{s.quote}</blockquote>
      <figcaption>{s.who} · {s.item}</figcaption>
    </figure>
  );
}
