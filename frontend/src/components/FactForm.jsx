import { useEffect, useState } from 'react';

const today = () => new Date().toISOString().slice(0, 10);

const emptyState = {
  title: '',
  description: '',
  category: 'Prostate Health',
  source: '',
  source_url: '',
  review_date: today(),
};

export default function FactForm({ categories, initialValues, onSubmit, onCancel, isSubmitting, mode = 'create' }) {
  const [form, setForm] = useState({
    ...emptyState,
    ...initialValues,
    source_url: initialValues?.source_url || '',
    review_date: initialValues?.review_date || emptyState.review_date,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm({
      ...emptyState,
      ...initialValues,
      source_url: initialValues?.source_url || '',
      review_date: initialValues?.review_date || emptyState.review_date,
    });
  }, [initialValues]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.title.trim()) nextErrors.title = 'Title is required.';
    if (!form.description.trim()) nextErrors.description = 'Description is required.';
    if (!form.category.trim()) nextErrors.category = 'Category is required.';
    if (!form.source.trim()) nextErrors.source = 'Source is required.';
    if (!form.review_date) nextErrors.review_date = 'Review date is required.';
    if (form.source_url.trim() && !/^https?:\/\/.+/i.test(form.source_url.trim())) {
      nextErrors.source_url = 'Enter a full URL starting with http:// or https://.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!validate()) {
      return;
    }

    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      source: form.source.trim(),
      source_url: form.source_url.trim() || null,
      review_date: form.review_date,
    });
  };

  return (
    <form className="form-panel" onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="fact-title">Title</label>
          <input
            id="fact-title"
            className="form-control"
            name="title"
            value={form.title}
            onChange={handleChange}
          />
          {errors.title ? <span className="error-banner" style={{ marginTop: '4px', padding: '8px 10px' }}>{errors.title}</span> : null}
        </div>

        <div className="form-field">
          <label htmlFor="fact-category">Category</label>
          <select
            id="fact-category"
            className="select-control"
            name="category"
            value={form.category}
            onChange={handleChange}
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {errors.category ? <span className="error-banner" style={{ marginTop: '4px', padding: '8px 10px' }}>{errors.category}</span> : null}
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="fact-description">Description</label>
        <textarea
          id="fact-description"
          className="textarea-control"
          name="description"
          value={form.description}
          onChange={handleChange}
        />
        {errors.description ? <span className="error-banner" style={{ marginTop: '4px', padding: '8px 10px' }}>{errors.description}</span> : null}
      </div>

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="fact-source">Source</label>
          <input
            id="fact-source"
            className="form-control"
            name="source"
            value={form.source}
            onChange={handleChange}
          />
          {errors.source ? <span className="error-banner" style={{ marginTop: '4px', padding: '8px 10px' }}>{errors.source}</span> : null}
        </div>

        <div className="form-field">
          <label htmlFor="fact-source-url">Source URL (optional)</label>
          <input
            id="fact-source-url"
            className="form-control"
            name="source_url"
            value={form.source_url}
            onChange={handleChange}
          />
          {errors.source_url ? <span className="error-banner" style={{ marginTop: '4px', padding: '8px 10px' }}>{errors.source_url}</span> : null}
        </div>
      </div>

      <div className="form-field" style={{ maxWidth: '260px' }}>
        <label htmlFor="fact-review-date">Reviewed on</label>
        <input
          id="fact-review-date"
          className="form-control"
          name="review_date"
          type="date"
          value={form.review_date}
          onChange={handleChange}
        />
        {errors.review_date ? <span className="error-banner" style={{ marginTop: '4px', padding: '8px 10px' }}>{errors.review_date}</span> : null}
      </div>

      <div className="form-actions" style={{ marginTop: '20px' }}>
        <button type="button" className="secondary-btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary-btn" disabled={isSubmitting}>
          {isSubmitting ? (mode === 'edit' ? 'Saving...' : 'Creating...') : mode === 'edit' ? 'Save changes' : 'Add health fact'}
        </button>
      </div>
    </form>
  );
}
