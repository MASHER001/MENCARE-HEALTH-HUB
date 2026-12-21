export default function HealthFactCard({ item }) {
  const reviewDate = item.review_date || item.reviewDate;

  return (
    <article className="fact-card">
      <div className="card-topline">
        <span className="badge">{item.category || 'General'}</span>
      </div>

      <h3>{item.title}</h3>
      <p>{item.description}</p>

      <div className="card-actions">
        <span className="helper-text">Source: {item.source}</span>
        {item.source_url ? (
          <a href={item.source_url} target="_blank" rel="noreferrer" className="inline-link-btn">
            Learn more
          </a>
        ) : null}
      </div>

      {reviewDate ? <p className="helper-text">Reviewed: {reviewDate}</p> : null}
    </article>
  );
}
