import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SearchBar from '../components/SearchBar';

const sections = [
  {
    to: '/health-topics',
    kicker: 'Learn',
    title: 'Health Topics',
    description:
      'Browse categories and read clear, structured pages on prostate, urinary, sexual, and STI-related topics.',
    action: 'Browse topics',
  },
  {
    to: '/symptoms',
    kicker: 'Understand',
    title: 'Symptoms & Health Awareness',
    description:
      'Explore common symptoms and learn that one symptom can have many possible causes. This is not a diagnostic tool.',
    action: 'Explore symptoms',
  },
  {
    to: '/services',
    kicker: 'Find help',
    title: 'Healthcare Services',
    description:
      'Search sample healthcare facilities by location, service, or facility type.',
    action: 'Find services',
  },
  {
    to: '/health-facts',
    kicker: 'Quick read',
    title: 'Health Facts',
    description:
      'Read short, evidence-based facts about common men’s health topics.',
    action: 'Read facts',
  },
  {
    to: '/myth-facts',
    kicker: 'Check a claim',
    title: 'Myth vs Fact',
    description:
      'See common misconceptions and the evidence-based facts that answer them.',
    action: 'View myths and facts',
  },
];

export default function Home() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero-inner">
          <span className="home-kicker">MenCare Health Hub</span>
          <h1>Learn about men’s health. Know when to seek help.</h1>
          <p className="page-description">
            A simple, private starting point for understanding urological and
            reproductive health, and for finding appropriate healthcare services.
          </p>

          <form className="home-search" onSubmit={handleSearch} role="search">
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Search topics, symptoms, facts, or services"
            />
            <button type="submit" className="primary-btn">
              Search
            </button>
          </form>
          <p className="home-search-examples">
            Try: <Link to="/search?q=UTI">UTI</Link>,{' '}
            <Link to="/search?q=painful%20urination">painful urination</Link>, or{' '}
            <Link to="/search?q=STI%20testing">STI testing</Link>
          </p>
        </div>
      </section>

      <section className="home-sections" aria-label="Main sections">
        {sections.map((section) => (
          <article key={section.to} className="home-section-card">
            <span className="badge">{section.kicker}</span>
            <h2>{section.title}</h2>
            <p>{section.description}</p>
            <Link to={section.to} className="inline-link-btn">
              {section.action}
            </Link>
          </article>
        ))}
      </section>

      <section className="home-journey" aria-label="How to use this site">
        <h2 className="section-title">Learn → Understand → Find help</h2>
        <ol className="journey-steps">
          <li>
            <strong>Learn.</strong> Read about a topic in Health Topics.
          </li>
          <li>
            <strong>Understand.</strong> See possible causes of symptoms without
            assuming a diagnosis.
          </li>
          <li>
            <strong>Find help.</strong> Search Healthcare Services when you want
            to talk to a professional.
          </li>
        </ol>
      </section>
    </div>
  );
}
