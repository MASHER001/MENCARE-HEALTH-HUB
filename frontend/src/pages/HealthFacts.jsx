import { useCallback, useEffect, useMemo, useState } from 'react';
import CategoryFilter from '../components/CategoryFilter';
import HealthFactCard from '../components/HealthFactCard';
import SearchBar from '../components/SearchBar';
import { categoryOptions } from '../data/mockData';
import { getHealthFacts } from '../services/api';

export default function HealthFacts() {
  const [facts, setFacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const loadFacts = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await getHealthFacts();
      const data = Array.isArray(response) ? response : response?.items || [];
      setFacts(Array.isArray(data) ? data : []);
    } catch (requestError) {
      setFacts([]);
      setError(requestError?.message || 'Unable to load health facts right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFacts();
  }, [loadFacts]);

  const filteredFacts = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return facts.filter((item) => {
      const category = item.category || '';
      const description = item.description || '';
      const source = item.source || '';
      const title = item.title || '';
      const matchesCategory = activeCategory === 'All' || category === activeCategory;
      const matchesText =
        !keyword ||
        title.toLowerCase().includes(keyword) ||
        description.toLowerCase().includes(keyword) ||
        category.toLowerCase().includes(keyword) ||
        source.toLowerCase().includes(keyword);

      return matchesCategory && matchesText;
    });
  }, [activeCategory, facts, searchTerm]);

  return (
    <div>
      <header className="page-header">
        <div className="hero">
          <h1>Health Facts</h1>
          <p className="page-description">
            Explore brief, evidence-based education about common urinary, prostate, sexual, and STI-related health topics. The content supports understanding and informed conversations with healthcare professionals. It is for education only, not diagnosis or treatment.
          </p>
        </div>
      </header>

      <div className="filters-panel">
        <SearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Search health facts"
        />
        <CategoryFilter
          options={categoryOptions}
          activeCategory={activeCategory}
          onSelect={setActiveCategory}
        />
      </div>

      {loading ? (
        <div className="loading-box">Loading health facts...</div>
      ) : null}

      {!loading && error ? (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="secondary-btn" onClick={loadFacts}>
            Try again
          </button>
        </div>
      ) : null}

      {!loading && !error && filteredFacts.length === 0 ? (
        <div className="empty-state">
          No health facts match your current search. Try another keyword or category.
        </div>
      ) : null}

      {!loading && !error && filteredFacts.length > 0 ? (
        <section className="cards-grid" aria-live="polite">
          {filteredFacts.map((item) => (
            <HealthFactCard key={item.id || item.title} item={item} />
          ))}
        </section>
      ) : null}
    </div>
  );
}
