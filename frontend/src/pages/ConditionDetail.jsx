import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  EducationNotice,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/StatusMessages';
import { getCategoryName, getConditionBySlug } from '../services/content';

export default function ConditionDetail() {
  const { slug } = useParams();
  const [condition, setCondition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCondition = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getConditionBySlug(slug);
      setCondition(data);
    } catch (requestError) {
      setCondition(null);
      setError(requestError?.message || 'Unable to load this topic right now.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadCondition();
  }, [loadCondition]);

  const categoryName = condition
    ? condition.categoryName || getCategoryName(condition.categorySlug)
    : '';

  return (
    <div className="detail-page">
      <p className="breadcrumb">
        <Link to="/health-topics">← All health topics</Link>
      </p>

      {loading ? <LoadingState message="Loading topic..." /> : null}

      {!loading && error ? (
        <ErrorState message={error} onRetry={loadCondition} />
      ) : null}

      {!loading && !error && !condition ? (
        <EmptyState
          title="This health topic could not be found."
          action={
            <Link to="/health-topics" className="secondary-btn">
              Back to Health Topics
            </Link>
          }
        >
          It may have been moved or removed.
        </EmptyState>
      ) : null}

      {!loading && !error && condition ? (
        <article className="detail-card">
          <header className="detail-header">
            <span className="badge">{categoryName}</span>
            <h1>{condition.name}</h1>
            <p className="page-description">{condition.definition}</p>
            {condition.quickFact ? (
              <div className="quick-fact">
                <strong>Quick fact:</strong> {condition.quickFact}
              </div>
            ) : null}
          </header>

          {condition.overview ? (
            <section className="detail-section">
              <h2>Overview</h2>
              <p>{condition.overview}</p>
            </section>
          ) : null}

          {(condition.sections || []).map((section) => (
            <section key={section.title} className="detail-section">
              <h2>{section.title}</h2>
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}

          {condition.whenToSeekHelp?.length ? (
            <section className="detail-section detail-help">
              <h2>When to seek medical help</h2>
              <ul>
                {condition.whenToSeekHelp.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {condition.urgentSigns?.length ? (
            <section className="detail-section urgent-box" role="note">
              <h2>Urgent warning signs</h2>
              <p>Get emergency care straight away if any of these occur:</p>
              <ul>
                {condition.urgentSigns.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {condition.myths?.length ? (
            <section className="detail-section">
              <h2>Myths and facts</h2>
              <div className="myth-fact-list">
                {condition.myths.map((item) => (
                  <div key={item.myth} className="myth-fact-row">
                    <p>
                      <strong>Myth:</strong> {item.myth}
                    </p>
                    <p>
                      <strong>Fact:</strong> {item.fact}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {condition.keyFacts?.length ? (
            <section className="detail-section">
              <h2>Key facts</h2>
              <ul>
                {condition.keyFacts.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="detail-section">
            <h2>Related symptoms</h2>
            <p className="helper-text">
              You can read about these symptoms on the Symptoms page.
            </p>
            <div className="chip-row">
              {(condition.symptomSlugs || []).map((symptomSlug) => (
                <Link
                  key={symptomSlug}
                  to={`/symptoms?focus=${symptomSlug}`}
                  className="filter-chip"
                >
                  {symptomSlug.replace(/-/g, ' ')}
                </Link>
              ))}
            </div>
          </section>

          <footer className="detail-footer">
            <p className="helper-text">
              Source: {condition.source}
              {condition.sourceUrl ? (
                <>
                  {' · '}
                  <a
                    href={condition.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-link-btn"
                  >
                    Read source
                  </a>
                </>
              ) : null}
              {condition.reviewDate ? ` · Reviewed: ${condition.reviewDate}` : ''}
            </p>
            <EducationNotice />
            <div className="detail-actions">
              <Link to="/symptoms" className="secondary-btn">
                Explore symptoms
              </Link>
              <Link to="/services" className="primary-btn">
                Find healthcare services
              </Link>
            </div>
          </footer>
        </article>
      ) : null}
    </div>
  );
}
