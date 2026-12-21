export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="loading-box" role="status" aria-live="polite">
      {message}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="error-banner" role="alert">
      <span>{message}</span>
      {onRetry ? (
        <button type="button" className="secondary-btn" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state">
      {title ? <p className="empty-state-title">{title}</p> : null}
      {children ? <p>{children}</p> : null}
      {action || null}
    </div>
  );
}

export function EducationNotice({ children }) {
  return (
    <p className="education-notice" role="note">
      {children ||
        'This information is for education only. It is not a diagnosis or treatment advice. Speak to a healthcare professional about your symptoms.'}
    </p>
  );
}
