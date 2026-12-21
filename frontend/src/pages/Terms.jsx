import { Link } from 'react-router-dom';

export default function Terms() {
  return (
    <div className="detail-page">
      <header className="page-header">
        <div className="hero">
          <h1>Terms and Conditions</h1>
          <p className="page-description">
            Please read these terms before you use MenCare Health Hub.
          </p>
        </div>
      </header>

      <article className="detail-card">
        <section className="detail-section">
          <h2>Educational use only</h2>
          <p>
            All content on this site is for general health education. It does not replace
            advice, diagnosis, or treatment from a qualified healthcare professional.
          </p>
        </section>

        <section className="detail-section">
          <h2>Emergency care</h2>
          <p>
            This site is not for emergencies. If you have severe pain, heavy bleeding,
            a high fever, or feel very unwell, contact emergency services or go to the
            nearest emergency department.
          </p>
        </section>

        <section className="detail-section">
          <h2>Healthcare service listings</h2>
          <p>
            Listings on the Healthcare Services page may include sample data. Always
            confirm services, contact details, and opening hours directly with the facility
            before you visit.
          </p>
        </section>

        <section className="detail-section">
          <h2>Content accuracy</h2>
          <p>
            Content is based on public health sources such as the NHS, CDC, WHO, and
            NIDDK. Health guidance can change. Check the source link on each page and
            speak to a healthcare professional about your own situation.
          </p>
        </section>

        <section className="detail-section">
          <h2>Acceptable use</h2>
          <p>
            Do not attempt to access admin features without permission. Do not use the
            site to spread false health information or to harm other users.
          </p>
        </section>

        <footer className="detail-footer">
          <p className="helper-text">
            For questions, see the{' '}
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
