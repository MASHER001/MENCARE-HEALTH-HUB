import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import {
  EducationNotice,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/StatusMessages';
import { getConditions, getSymptoms } from '../services/content';

export default function Symptoms() {
  const [symptoms, setSymptoms] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const focusedSlug = searchParams.get('focus') || '';
  const [openSlug, setOpenSlug] = useState(focusedSlug);
  const focusedRef = useRef(null);

  const loadSymptoms = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [symptomData, conditionData] = await Promise.all([
        getSymptoms(),
        getConditions(),
      ]);
      setSymptoms(Array.isArray(symptomData) ? symptomData : []);
      setConditions(Array.isArray(conditionData) ? conditionData : []);
    } catch (requestError) {
      setSymptoms([]);
      setConditions([]);
      setError(requestError?.message || 'Unable to load symptom information right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSymptoms();
  }, [loadSymptoms]);

  useEffect(() => {
    setOpenSlug(focusedSlug);
    if (focusedSlug && focusedRef.current) {
      focusedRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusedSlug]);

  const conditionNames = useMemo(() => {
    const map = {};
    conditions.forEach((condition) => {
      map[condition.slug] = condition.name;
    });
    return map;
  }, [conditions]);

  const filteredSymptoms = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return symptoms.filter((symptom) => {
      if (!keyword) {
        return true;
      }

      const haystack = [
        symptom.name,
        symptom.description,
        ...(symptom.possibleCauses || []),
        ...(symptom.whenToSeekHelp || []),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(keyword);
    });
  }, [searchTerm, symptoms]);

  const handleToggle = (slug) => {
    setOpenSlug((current) => (current === slug ? '' : slug));
    if (focusedSlug) {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div>
      <header className="page-header">
        <div className="hero">
          <h1>Symptoms &amp; Health Awareness</h1>
          <p className="page-description">
            Explore common symptoms and understand that one symptom can have
            several possible causes. This page does not diagnose conditions and
            does not replace a visit to a healthcare professional.
          </p>
        </div>
      </header>

      <div className="education-banner" role="note">
        <strong>Important:</strong> This is an educational browsing page, not a
        symptom checker. It cannot tell you what condition you have. If you are
        worried, speak to a healthcare professional or use the{' '}
        <Link to="/services">Healthcare Services</Link> page.
      </div>

      <div className="filters-panel">
        <SearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Search symptoms, such as burning or discharge"
        />
      </div>

      {loading ? <LoadingState message="Loading symptoms..." /> : null}

      {!loading && error ? (
        <ErrorState message={error} onRetry={loadSymptoms} />
      ) : null}

      {!loading && !error && filteredSymptoms.length === 0 ? (
        <EmptyState title="No symptoms match your search.">
          Try a different word, or browse all symptoms after clearing the search.
        </EmptyState>
      ) : null}

      {!loading && !error && filteredSymptoms.length > 0 ? (
        <section className="symptom-list" aria-label="Symptoms">
          {filteredSymptoms.map((symptom) => {
            const isOpen = openSlug === symptom.slug;
            const isFocused = focusedSlug === symptom.slug;

            return (
              <article
                key={symptom.id}
                className={`symptom-card ${isOpen ? 'open' : ''}`}
                ref={isFocused ? focusedRef : null}
              >
                <button
                  type="button"
                  className="symptom-toggle"
                  onClick={() => handleToggle(symptom.slug)}
                  aria-expanded={isOpen}
                >
                  <span>{symptom.name}</span>
                  <span className="reveal-icon" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>

                <p className="symptom-summary">{symptom.description}</p>

                {isOpen ? (
                  <div className="symptom-body">
                    <div className="symptom-block">
                      <h2>Possible causes</h2>
                      <p className="helper-text">
                        These are possibilities, not a diagnosis.
                      </p>
                      <ul>
                        {(symptom.possibleCauses || []).map((cause) => (
                          <li key={cause}>{cause}</li>
                        ))}
                      </ul>
                      {(symptom.conditionSlugs || []).length > 0 ? (
                        <div className="chip-row">
                          {symptom.conditionSlugs.map((slug) => (
                            <Link
                              key={slug}
                              to={`/health-topics/${slug}`}
                              className="filter-chip"
                            >
                              Read about {conditionNames[slug] || slug}
                            </Link>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    {(symptom.whenToSeekHelp || []).length > 0 ? (
                      <div className="symptom-block">
                        <h2>When to seek medical help</h2>
                        <ul>
                          {symptom.whenToSeekHelp.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div className="symptom-block">
                      <p className="helper-text">
                        Source: {symptom.source}
                        {symptom.sourceUrl ? (
                          <>
                            {' · '}
                            <a
                              href={symptom.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-link-btn"
                            >
                              Read source
                            </a>
                          </>
                        ) : null}
                      </p>
                      <Link to="/services" className="primary-btn">
                        Find healthcare services
                      </Link>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </section>
      ) : null}

      <EducationNotice />
    </div>
  );
}
