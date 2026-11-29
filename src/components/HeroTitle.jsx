/**
 * Keeps long public-page hero headings visually deliberate instead of allowing
 * the browser to create an arbitrary third line. React nodes are preserved so
 * page-specific treatments (such as the gold About/Home wordmark) still work.
 */
function renderLine(line, accent) {
  if (!accent || !line.toLocaleLowerCase().includes(accent.toLocaleLowerCase())) return line;
  const index = line.toLocaleLowerCase().indexOf(accent.toLocaleLowerCase());
  const matched = line.slice(index, index + accent.length);
  return <>{line.slice(0, index)}<em className="hero-title-accent">{matched}</em>{line.slice(index + accent.length)}</>;
}

export default function HeroTitle({ children, accent }) {
  if (typeof children !== 'string') return children;

  const words = children.trim().split(/\s+/);
  if (words.length < 4) return children;

  const totalLength = children.length;
  let currentLength = 0;
  let breakAt = 1;
  let nearest = Number.POSITIVE_INFINITY;

  words.slice(0, -1).forEach((word, index) => {
    currentLength += word.length + (index ? 1 : 0);
    const distance = Math.abs(totalLength / 2 - currentLength);
    if (distance < nearest) {
      nearest = distance;
      breakAt = index + 1;
    }
  });

  return (
    <>
      <span className="hero-title-line">{renderLine(words.slice(0, breakAt).join(' '), accent)}</span>
      <span className="hero-title-line">{renderLine(words.slice(breakAt).join(' '), accent)}</span>
    </>
  );
}
