export default function PageLoader({ active = false, label = 'Loading Kannada Bharati' }) {
  return (
    <div
      className={active ? 'page-loader is-active' : 'page-loader'}
      role="status"
      aria-live="polite"
      aria-hidden={!active}
      aria-label={label}
    >
      <div className="loader-card">
        <img className="loader-brand-logo" src="/assets/kannada-bharati-logo.png" alt="Kannada Bharati" />
      </div>
    </div>
  );
}
