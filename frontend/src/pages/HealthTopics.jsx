import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusMessages';
import { getCategories, getConditions } from '../services/content';

export default function HealthTopics() {
  const [categories, setCategories] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTopics = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [categoryData, conditionData] = await Promise.all([
        getCategories(),
        getConditions(),
      ]);
      setCategories(Array.isArray(categoryData) ? categoryData : []);
      setConditions(Array.isArray(conditionData) ? conditionData : []);
    } catch (requestError) {
      setCategories([]);
      setConditions([]);
      setError(requestError?.message || 'Unable to load health topics right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  const grouped = useMemo(
    () =>
      categories.map((category) => ({
        ...category,
        conditions: conditions.filter(
          (condition) => condition.categorySlug === category.slug,
        ),
      })),
    [categories, conditions],
  );

  return (
    <div>
      <header className="page-header">
        <div className="hero">
          <h1>Health Topics</h1>
          <p className="page-description">
            Browse educational topics by category. Each page explains a
            condition in a clear, structured way. This content is for education
            only and does not replace advice from a healthcare professional.
          </p>
        </div>
      </header>

      {loading ? <LoadingState message="Loading health topics..." /> : null}

      {!loading && error ? (
        <ErrorState message={error} onRetry={loadTopics} />
      ) : null}

      {!loading && !error && grouped.length === 0 ? (
        <EmptyState title="No health topics are available yet.">
          Please check again later.
        </EmptyState>
      ) : null}

      {!loading && !error && grouped.length > 0 ? (
        <section className="topic-categories" aria-label="Health topic categories">
          {grouped.map((category) => (
            <article key={category.id} className="topic-category-card">
              <div className="card-topline">
                <span className="badge">
                  {category.conditions.length}{' '}
                  {category.conditions.length === 1 ? 'topic' : 'topics'}
                </span>
              </div>
              <h2>{category.name}</h2>
              <p>{category.description}</p>

              {category.conditions.length > 0 ? (
                <ul className="topic-list">
                  {category.conditions.map((condition) => (
                    <li key={condition.id}>
                      <Link
                        to={`/health-topics/${condition.slug}`}
                        className="topic-link"
                      >
                        <span className="topic-link-name">{condition.name}</span>
                        <span className="topic-link-more">
                          {condition.quickFact}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="helper-text">
                  No topics are listed in this category yet.
                </p>
              )}
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
