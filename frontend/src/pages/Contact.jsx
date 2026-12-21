import { Link } from 'react-router-dom';

export default function Contact() {
  return (
    <div className="detail-page">
      <header className="page-header">
        <div className="hero">
          <h1>Contact Us</h1>
          <p className="page-description">
            This page explains how to get help and how to report a content problem.
          </p>
        </div>
      </header>

      <article className="detail-card">
        <section className="detail-section">
          <h2>Need medical help?</h2>
          <p>
            This site cannot answer personal medical questions. If you are worried about
            a symptom, speak to a qualified healthcare professional. Use the Healthcare
            Services page to find a clinic or hospital.
          </p>
          <div className="detail-actions">
            <Link to="/services" className="primary-btn">
              Find healthcare services
            </Link>
          </div>
        </section>

        <section className="detail-section">
          <h2>Report a content problem</h2>
          <p>
            If you find a broken source link or unclear wording, tell the site team. Include
            the page title and the sentence that needs review. Do not include personal
            health details.
          </p>
        </section>

        <section className="detail-section">
          <h2>Admin access</h2>
          <p>
            Content is managed by site administrators. Admin accounts and sign-in are
            handled through Supabase. Use the Admin Login link in the top navigation to
            sign in.
          </p>
        </section>
      </article>
    </div>
  );
}
