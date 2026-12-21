import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusMessages';
import { facilityServices, facilityTypes } from '../data/healthContent';
import { getFacilities } from '../services/content';

export default function HealthcareServices() {
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') || '';
  const activeService = searchParams.get('service') || 'All';
  const activeType = searchParams.get('type') || 'All';

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const loadFacilities = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getFacilities();
      setFacilities(Array.isArray(data) ? data : []);
    } catch (requestError) {
      setFacilities([]);
      setError(requestError?.message || 'Unable to load healthcare services right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFacilities();
  }, [loadFacilities]);

  const filteredFacilities = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    return facilities.filter((facility) => {
      const haystack = [
        facility.name,
        facility.type,
        facility.location,
        facility.address,
        facility.description,
        ...(facility.services || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesKeyword = !keyword || haystack.includes(keyword);
      const matchesService =
        activeService === 'All' || (facility.services || []).includes(activeService);
      const matchesType = activeType === 'All' || facility.type === activeType;

      return matchesKeyword && matchesService && matchesType;
    });
  }, [activeService, activeType, facilities, query]);

  const hasFilters = Boolean(query.trim()) || activeService !== 'All' || activeType !== 'All';

  return (
    <div>
      <header className="page-header">
        <div className="hero">
          <h1>Healthcare Services</h1>
          <p className="page-description">
            Search for healthcare facilities by location, service, or facility
            type. The listings on this page are sample data for preview. Confirm
            services, contact details, and opening hours directly with the
            facility before you visit.
          </p>
        </div>
      </header>

      <div className="filters-panel filters-panel-stacked">
        <SearchBar
          value={query}
          onChange={(value) => updateParam('q', value)}
          placeholder="Search by facility name, location, or service"
        />
        <div className="filter-row">
          <label className="filter-field">
            <span>Service</span>
            <select
              className="select-control"
              value={activeService}
              onChange={(event) => updateParam('service', event.target.value)}
            >
              <option value="All">All services</option>
              {facilityServices.map((service) => (
                <option key={service} value={service}>
                  {service}
                </option>
              ))}
            </select>
          </label>
          <label className="filter-field">
            <span>Facility type</span>
            <select
              className="select-control"
              value={activeType}
              onChange={(event) => updateParam('type', event.target.value)}
            >
              <option value="All">All types</option>
              {facilityTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          {hasFilters ? (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setSearchParams({}, { replace: true })}
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {loading ? <LoadingState message="Loading healthcare services..." /> : null}

      {!loading && error ? (
        <ErrorState message={error} onRetry={loadFacilities} />
      ) : null}

      {!loading && !error && filteredFacilities.length === 0 ? (
        <EmptyState
          title={
            facilities.length === 0
              ? 'No healthcare services are listed yet.'
              : 'No facilities match your search.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setSearchParams({}, { replace: true })}
              >
                Clear filters
              </button>
            ) : null
          }
        >
          {facilities.length === 0
            ? 'Please check again later.'
            : 'Try a different location, service, or facility type.'}
        </EmptyState>
      ) : null}

      {!loading && !error && filteredFacilities.length > 0 ? (
        <>
          <p className="result-count" aria-live="polite">
            Showing {filteredFacilities.length}{' '}
            {filteredFacilities.length === 1 ? 'facility' : 'facilities'}
          </p>
          <section className="facility-list" aria-label="Healthcare facilities">
            {filteredFacilities.map((facility) => (
              <article key={facility.id} className="facility-card">
                <div className="card-topline">
                  <span className="badge">{facility.type}</span>
                  {facility.emergency ? (
                    <span className="badge badge-urgent">Emergency care</span>
                  ) : null}
                </div>
                <h2>{facility.name}</h2>
                <p className="facility-location">{facility.location}</p>
                <p>{facility.description}</p>

                <div className="chip-row">
                  {(facility.services || []).map((service) => (
                    <span key={service} className="tag-chip">
                      {service}
                    </span>
                  ))}
                </div>

                <dl className="facility-details">
                  {facility.address ? (
                    <div>
                      <dt>Address</dt>
                      <dd>{facility.address}</dd>
                    </div>
                  ) : null}
                  {facility.phone ? (
                    <div>
                      <dt>Phone</dt>
                      <dd>
                        <a href={`tel:${facility.phone.replace(/\s+/g, '')}`}>
                          {facility.phone}
                        </a>
                      </dd>
                    </div>
                  ) : null}
                  {facility.email ? (
                    <div>
                      <dt>Email</dt>
                      <dd>
                        <a href={`mailto:${facility.email}`}>{facility.email}</a>
                      </dd>
                    </div>
                  ) : null}
                  {facility.openingHours ? (
                    <div>
                      <dt>Opening hours</dt>
                      <dd>{facility.openingHours}</dd>
                    </div>
                  ) : null}
                </dl>
              </article>
            ))}
          </section>
        </>
      ) : null}
    </div>
  );
}
