export default function PageLoader({ active = false, label = 'Loading Kannada Bharati', variant = 'default' }) {
  const isDashboardLoader = variant === 'dashboard';

  return (
    <div
      className={`page-loader page-loader--${variant}${active ? ' is-active' : ''}`}
      role="status"
      aria-live="polite"
      aria-hidden={!active}
      aria-label={label}
    >
      <div className={isDashboardLoader ? 'dashboard-loader-card' : 'loader-card'}>
        {isDashboardLoader ? (
          <>
            <span className="dashboard-loader-orbit" aria-hidden="true">
              <img src="/assets/kannada-bharati-logo.png" alt="" />
            </span>
            <p className="dashboard-loader-copy">{label}</p>
            <span className="dashboard-loader-divider" aria-hidden="true"><i />❋<i /></span>
          </>
        ) : (
          <img className="loader-brand-logo" src="/assets/kannada-bharati-logo.png" alt="Kannada Bharati" />
        )}
      </div>
    </div>
  );
}
