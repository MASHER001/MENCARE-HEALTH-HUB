import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusMessages';
import { searchContent } from '../services/content';

const typeOrder = [
  'Health topic',
  'Symptom',
  'Health fact',
  'Myth vs fact',
  'Healthcare service',
];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runSearch = useCallback(async (term) => {
    if (!term.trim()) {
      setResults([]);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await searchContent(term);
      setResults(Array.isArray(data) ? data : []);
    } catch (requestError) {
      setResults([]);
      setError(requestError?.message || 'Search is unavailable right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runSearch(query);
  }, [query, runSearch]);

  const groupedResults = useMemo(() => {
    return typeOrder
      .map((type) => ({
        type,
        items: results.filter((result) => result.type === type),
      }))
      .filter((group) => group.items.length > 0);
  }, [results]);

  const handleQueryChange = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set('q', value);
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <div>
      <header className="page-header">
        <div className="hero">
          <h1>Search</h1>
          <p className="page-description">
            Search health topics, symptoms, health facts, myths and facts, and
            healthcare services in one place.
          </p>
        </div>
      </header>

      <div className="filters-panel">
        <SearchBar
          value={query}
          onChange={handleQueryChange}
          placeholder="Search topics, symptoms, facts, or services"
        />
      </div>

      {!query.trim() && !loading ? (
        <EmptyState title="Start typing to search.">
          For example: UTI, prostate, painful urination, or STI testing.
        </EmptyState>
      ) : null}

      {loading ? <LoadingState message="Searching..." /> : null}

      {!loading && error ? (
        <ErrorState message={error} onRetry={() => runSearch(query)} />
      ) : null}

      {!loading && !error && query.trim() && results.length === 0 ? (
        <EmptyState title={`No results found for “${query.trim()}”.`}>
          Try a different keyword, check the spelling, or browse{' '}
          <Link to="/health-topics">Health Topics</Link>.
        </EmptyState>
      ) : null}

      {!loading && !error && results.length > 0 ? (
        <div className="search-results">
          <p className="result-count" aria-live="polite">
            {results.length} {results.length === 1 ? 'result' : 'results'} for “
            {query.trim()}”
          </p>

          {groupedResults.map((group) => (
            <section key={group.type} className="search-group">
              <h2 className="section-title">
                {group.type}
                <span className="search-group-count">{group.items.length}</span>
              </h2>
              <div className="search-result-list">
                {group.items.map((item) => (
                  <article key={item.id} className="search-result-card">
                    <div className="card-topline">
                      <span className="badge">{item.meta}</span>
                    </div>
                    <h3>
                      <Link to={item.to}>{item.title}</Link>
                    </h3>
                    <p>{item.description}</p>
                    <Link to={item.to} className="inline-link-btn">
                      Open
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </div>
  );
}
