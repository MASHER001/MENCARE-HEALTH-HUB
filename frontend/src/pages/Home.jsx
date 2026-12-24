import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import { categories, conditions, symptoms, facilities } from '../data/healthContent';
import heroImage from '../assets/home-hero.jpg';
import aboutImage from '../assets/home-about.jpg';

const stats = [
  { value: categories.length, label: 'Health topics' },
  { value: conditions.length, label: 'Conditions explained' },
  { value: symptoms.length, label: 'Symptoms listed' },
  { value: facilities.length, label: 'Sample facilities' },
];

const features = [
  {
    icon: '📚',
    kicker: 'Learn',
    to: '/health-topics',
    title: 'Health Topics',
    description:
      'Read clear pages on prostate, urinary, sexual, and STI-related topics.',
    action: 'Browse topics',
  },
  {
    icon: '🩺',
    kicker: 'Understand',
    to: '/symptoms',
    title: 'Symptoms & Awareness',
    description:
      'See which conditions can cause a symptom. This is awareness, not a diagnosis.',
    action: 'Explore symptoms',
  },
  {
    icon: '🏥',
    kicker: 'Find help',
    to: '/services',
    title: 'Healthcare Services',
    description:
      'Search sample facilities by location, service, or facility type.',
    action: 'Find services',
  },
];

const reasons = [
  {
    title: 'Private by design',
    text: 'You can read topics, symptoms, facts, and services without an account.',
  },
  {
    title: 'Plain language',
    text: 'Short pages explain medical words in simple English.',
  },
  {
    title: 'Evidence-based content',
    text: 'Health facts and myth checks give clear, checked answers.',
  },
  {
    title: 'Awareness, not diagnosis',
    text: 'Symptoms show possible causes. They do not give you a personal diagnosis.',
  },
  {
    title: 'Help nearby',
    text: 'Sample facilities let you filter by location, service, and facility type.',
  },
  {
    title: 'Always free',
    text: 'The hub is open to everyone who wants to learn about men’s health.',
  },
];

export default function Home() {
  const [query, setQuery] = useState('');
  const [contactQuery, setContactQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const handleContactSearch = (event) => {
    event.preventDefault();
    const trimmed = contactQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div className="home-page">
      <section
        className="home-hero"
        style={{ backgroundImage: `linear-gradient(90deg, rgba(16, 44, 39, 0.94) 0%, rgba(16, 44, 39, 0.82) 48%, rgba(16, 44, 39, 0.5) 100%), url(${heroImage})` }}
      >
        <div className="home-hero-inner container">
          <span className="home-kicker">MenCare Health Hub</span>
          <h1>Understand men’s health. Know when to seek help.</h1>
          <p className="home-hero-text">
            A simple, private starting point for understanding urological and
            reproductive health, and for finding appropriate healthcare services.
          </p>

          <form className="home-search" onSubmit={handleSearch} role="search">
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Search topics, symptoms, facts, or services"
            />
            <button type="submit" className="home-btn home-btn-light">
              Search
            </button>
          </form>
          <p className="home-search-examples">
            Try: <Link to="/search?q=UTI">UTI</Link>,{' '}
            <Link to="/search?q=painful%20urination">painful urination</Link>, or{' '}
            <Link to="/search?q=STI%20testing">STI testing</Link>
          </p>

          <div className="home-hero-actions">
            <Link to="/health-topics" className="home-btn home-btn-accent">
              Explore health topics
            </Link>
            <Link to="/services" className="home-btn home-btn-light">
              Find healthcare services
            </Link>
          </div>
        </div>
      </section>

      <section className="home-stats" aria-label="What you can find">
        <div className="container home-stats-grid">
          {stats.map((stat) => (
            <div key={stat.label} className="home-stat">
              <p className="home-stat-value">{stat.value}</p>
              <h2 className="home-stat-label">{stat.label}</h2>
            </div>
          ))}
        </div>
      </section>

      <section className="home-about">
        <div className="container home-about-grid">
          <div className="home-about-media">
            <img
              src={aboutImage}
              alt="A doctor talks with a man during a health consultation."
            />
          </div>
          <div className="home-about-copy">
            <p className="home-eyebrow">About MenCare</p>
            <h2>A simple starting point for men’s health</h2>
            <p>
              MenCare Health Hub helps men learn about urological and reproductive
              health in clear, simple English. It covers common conditions,
              symptoms, health facts, and common myths.
            </p>
            <p>
              The hub gives general awareness. It does not diagnose you and it does
              not replace a qualified healthcare professional. When you want to talk
              to someone, use the Healthcare Services page to find a facility.
            </p>
            <Link to="/health-topics" className="home-btn home-btn-solid">
              Learn about our topics
            </Link>
          </div>
        </div>
      </section>

      <section className="home-explore">
        <div className="container">
          <div className="home-section-head">
            <p className="home-eyebrow">MenCare is here to help</p>
            <h2>See what the hub can show you</h2>
            <p>
              Learn about a topic, understand a symptom, and find a place to get help.
            </p>
          </div>

          <div className="home-feature-grid">
            {features.map((feature) => (
              <article key={feature.to} className="home-feature-card">
                <span className="home-feature-icon" aria-hidden="true">
                  {feature.icon}
                </span>
                <span className="home-feature-kicker">{feature.kicker}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <Link to={feature.to} className="home-text-link">
                  {feature.action} →
                </Link>
              </article>
            ))}
          </div>

          <div className="home-section-cta">
            <Link to="/services" className="home-btn home-btn-solid">
              Find healthcare services
            </Link>
          </div>
        </div>
      </section>

      <section className="home-why">
        <div className="container home-why-grid">
          <div className="home-why-copy">
            <p className="home-eyebrow">Why MenCare</p>
            <h2>Why use MenCare Health Hub?</h2>
            <ul className="home-checklist">
              {reasons.map((reason) => (
                <li key={reason.title}>
                  <strong>{reason.title} —</strong> {reason.text}
                </li>
              ))}
            </ul>
          </div>

          <aside className="home-resource-card">
            <p className="home-eyebrow">Quick reads</p>
            <h2>Health Facts &amp; Myth vs Fact</h2>
            <p>
              Read short, evidence-based facts about common men’s health topics.
              Then check common claims against the evidence.
            </p>
            <Link to="/health-facts" className="home-btn home-btn-solid">
              Read health facts
            </Link>
            <p className="home-resource-meta">Short reads · No sign-in needed</p>
            <p className="home-resource-question">Ready to check a claim?</p>
            <Link to="/myth-facts" className="home-text-link">
              View myth vs fact →
            </Link>
          </aside>
        </div>
      </section>

      <section className="home-contact">
        <div className="container">
          <div className="home-section-head">
            <p className="home-eyebrow">Get in touch</p>
            <h2>Have a question about the hub?</h2>
            <p>
              Search the hub, or tell the site team about a content problem. Do not
              share personal health details.
            </p>
          </div>

          <div className="home-contact-grid">
            <form className="home-contact-form" onSubmit={handleContactSearch}>
              <label htmlFor="home-topic-search" className="home-form-label">
                What do you want to learn about?
              </label>
              <input
                id="home-topic-search"
                type="search"
                className="search-field"
                value={contactQuery}
                onChange={(event) => setContactQuery(event.target.value)}
                placeholder="For example: prostate, UTI, or STI testing"
              />
              <button type="submit" className="home-btn home-btn-solid">
                Search the hub
              </button>
            </form>

            <div className="home-contact-info">
              <p className="home-contact-lead">Or go straight to:</p>
              <ul>
                <li>
                  <Link to="/services" className="home-text-link">
                    Find a clinic or hospital →
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="home-text-link">
                    Contact us about this site →
                  </Link>
                </li>
                <li>
                  <Link to="/health-facts" className="home-text-link">
                    Read health facts →
                  </Link>
                </li>
              </ul>
              <p className="home-contact-note">
                For urgent health concerns, talk to a qualified healthcare
                professional.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="home-quote" aria-label="A note on your health">
        <div className="container">
          <p className="home-eyebrow">A note on your health</p>
          <blockquote>
            “This hub gives general health information to help you learn. It does not
            replace advice from a qualified healthcare professional.”
          </blockquote>
          <p className="home-quote-attribution">MenCare Health Hub</p>
        </div>
      </section>
    </div>
  );
}
