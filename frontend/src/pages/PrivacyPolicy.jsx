import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
  return (
    <div className="detail-page">
      <header className="page-header">
        <div className="hero">
          <h1>Privacy Policy</h1>
          <p className="page-description">
            This page explains what information MenCare Health Hub stores and how it is used.
          </p>
        </div>
      </header>

      <article className="detail-card">
        <section className="detail-section">
          <h2>Public pages</h2>
          <p>
            You do not need an account to read health topics, symptoms, health facts, myth
            and fact entries, or healthcare services. Public pages do not ask for your name,
            email address, or medical details.
          </p>
        </section>

        <section className="detail-section">
          <h2>Search</h2>
          <p>
            Your search words are sent to the backend to find matching content. The site
            does not create a personal profile from your searches.
          </p>
        </section>

        <section className="detail-section">
          <h2>Theme setting</h2>
          <p>
            Light or dark mode is saved in your browser storage on this device. It is not
            sent to the server.
          </p>
        </section>

        <section className="detail-section">
          <h2>Admin sign-in</h2>
          <p>
            Admin accounts are managed in Supabase. After sign-in, the site stores the
            access token in your browser storage so you can manage content. Do not sign in
            on a shared device.
          </p>
        </section>

        <section className="detail-section">
          <h2>Health information</h2>
          <p>
            This site is for education only. It is not a medical diagnosis or treatment
            service. Do not enter personal health details into any public page.
          </p>
        </section>

        <footer className="detail-footer">
          <p className="helper-text">
            If you have questions about this policy, see the{' '}
            <Link to="/contact" className="inline-link-btn">
              Contact Us
            </Link>{' '}
            page.
          </p>
        </footer>
      </article>
    </div>
  );
}
