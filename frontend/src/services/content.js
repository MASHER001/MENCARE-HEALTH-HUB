import {
  categories as localCategories,
  conditions as localConditions,
  facilities as localFacilities,
  symptoms as localSymptoms,
} from '../data/healthContent';
import { healthFacts, mythFacts } from '../data/mockData';
import {
  getCategories as fetchCategories,
  getConditions as fetchConditions,
  getFacilities as fetchFacilities,
  getSymptoms as fetchSymptoms,
  searchContentApi,
} from './api';

// The API is the source of truth. When the backend is not reachable, or a table
// has no rows yet, the bundled content keeps the public pages usable.

const resolve = (value) => Promise.resolve(value);

let categoryCache = localCategories;

const mapCategory = (row) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  description: row.description || '',
});

const mapCondition = (row) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  categorySlug: row.category_slug ?? row.categorySlug ?? '',
  categoryName: row.category_name ?? row.categoryName ?? '',
  definition: row.definition,
  quickFact: row.quick_fact ?? row.quickFact ?? '',
  overview: row.overview ?? '',
  sections: row.sections ?? [],
  whenToSeekHelp: row.when_to_seek_help ?? [],
  urgentSigns: row.urgent_signs ?? [],
  myths: row.myths ?? [],
  keyFacts: row.key_facts ?? [],
  symptomSlugs: row.symptom_slugs ?? [],
  source: row.source,
  sourceUrl: row.source_url ?? '',
  reviewDate: row.review_date ?? '',
});

const mapSymptom = (row) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  description: row.description,
  possibleCauses: row.possible_causes ?? [],
  conditionSlugs: row.condition_slugs ?? [],
  whenToSeekHelp: row.when_to_seek_help ?? [],
  source: row.source,
  sourceUrl: row.source_url ?? '',
});

const mapFacility = (row) => ({
  id: row.id,
  name: row.name,
  type: row.type || 'Healthcare service',
  location: row.location || '',
  address: row.address || '',
  phone: row.phone || '',
  email: row.email || '',
  services: row.services ?? [],
  openingHours: row.opening_hours ?? '',
  emergency: Boolean(row.emergency),
  description: row.description || '',
});

async function withFallback(loader, fallback) {
  try {
    const rows = await loader();
    if (Array.isArray(rows) && rows.length > 0) {
      return rows;
    }
  } catch {
    // Backend unavailable: use the bundled preview content.
  }
  return fallback;
}

export async function getCategories() {
  const rows = await withFallback(
    async () => (await fetchCategories()).map(mapCategory),
    localCategories,
  );
  categoryCache = rows;
  return rows;
}

export async function getConditions() {
  return withFallback(
    async () => (await fetchConditions()).map(mapCondition),
    localConditions,
  );
}

export const getConditionBySlug = async (slug) => {
  const conditions = await getConditions();
  return conditions.find((condition) => condition.slug === slug) || null;
};

export async function getSymptoms() {
  return withFallback(
    async () => (await fetchSymptoms()).map(mapSymptom),
    localSymptoms,
  );
}

export async function getFacilities() {
  return withFallback(
    async () => (await fetchFacilities()).map(mapFacility),
    localFacilities,
  );
}

export const getCategoryName = (categorySlug) => {
  const found = categoryCache.find((category) => category.slug === categorySlug);
  return found?.name || 'Health topic';
};

function localSearch(query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  if (terms.length === 0) {
    return [];
  }

  const useApiShaped = localCategories.length === 0;
  const catName = (slug) =>
    useApiShaped ? 'Health topic' : getCategoryName(slug);

  const entries = [
    ...localConditions.map((condition) => ({
      type: 'Health topic',
      id: `condition-${condition.id}`,
      title: condition.name,
      description: condition.definition,
      to: `/health-topics/${condition.slug}`,
      meta: catName(condition.categorySlug),
      text: [
        condition.name,
        condition.definition,
        condition.quickFact,
        condition.overview,
        ...(condition.sections || []).flatMap((section) => [section.title, ...section.items]),
        ...(condition.myths || []).flatMap((item) => [item.myth, item.fact]),
        ...(condition.keyFacts || []),
        ...(condition.whenToSeekHelp || []),
      ],
    })),
    ...localSymptoms.map((symptom) => ({
      type: 'Symptom',
      id: `symptom-${symptom.id}`,
      title: symptom.name,
      description: symptom.description,
      to: `/symptoms?focus=${symptom.slug}`,
      meta: 'Symptoms',
      text: [
        symptom.name,
        symptom.description,
        ...(symptom.possibleCauses || []),
        ...(symptom.whenToSeekHelp || []),
      ],
    })),
    ...healthFacts.map((fact) => ({
      type: 'Health fact',
      id: `fact-${fact.id}`,
      title: fact.title,
      description: fact.description,
      to: '/health-facts',
      meta: fact.category || 'General',
      text: [fact.title, fact.description, fact.category, fact.source],
    })),
    ...mythFacts.map((item) => ({
      type: 'Myth vs fact',
      id: `myth-${item.id}`,
      title: item.myth,
      description: item.fact,
      to: '/myth-facts',
      meta: item.category || 'General',
      text: [item.myth, item.fact, item.explanation, item.category, item.source],
    })),
    ...localFacilities.map((facility) => ({
      type: 'Healthcare service',
      id: `facility-${facility.id}`,
      title: facility.name,
      description: facility.description,
      to: `/services?q=${encodeURIComponent(facility.name)}`,
      meta: facility.location,
      text: [
        facility.name,
        facility.type,
        facility.location,
        facility.address,
        facility.description,
        ...(facility.services || []),
      ],
    })),
  ];

  return entries
    .filter((entry) => {
      const haystack = entry.text.filter(Boolean).join(' ').toLowerCase();
      return terms.every((term) => haystack.includes(term));
    })
    .map(({ text, ...entry }) => entry);
}

function mapSearchResults(results, categories) {
  const categoryName = (categoryId, categorySlug) => {
    const match = categories.find(
      (category) => category.id === categoryId || (categorySlug && category.slug === categorySlug),
    );
    return match?.name || 'Health topic';
  };

  return [
    ...(results.conditions || []).map((condition) => ({
      type: 'Health topic',
      id: `condition-${condition.id}`,
      title: condition.name,
      description: condition.definition,
      to: `/health-topics/${condition.slug}`,
      meta: categoryName(condition.category_id, condition.category_slug),
    })),
    ...(results.symptoms || []).map((symptom) => ({
      type: 'Symptom',
      id: `symptom-${symptom.id}`,
      title: symptom.name,
      description: symptom.description,
      to: `/symptoms?focus=${symptom.slug || ''}`,
      meta: 'Symptoms',
    })),
    ...(results.health_facts || []).map((fact) => ({
      type: 'Health fact',
      id: `fact-${fact.id}`,
      title: fact.title,
      description: fact.description,
      to: '/health-facts',
      meta: fact.category || 'General',
    })),
    ...(results.myth_facts || []).map((item) => ({
      type: 'Myth vs fact',
      id: `myth-${item.id}`,
      title: item.myth,
      description: item.fact,
      to: '/myth-facts',
      meta: item.category || 'General',
    })),
    ...(results.facilities || []).map((facility) => ({
      type: 'Healthcare service',
      id: `facility-${facility.id}`,
      title: facility.name,
      description: facility.description || facility.address || '',
      to: `/services?q=${encodeURIComponent(facility.name)}`,
      meta: facility.location || facility.type || 'Healthcare service',
    })),
  ];
}

export async function searchContent(query) {
  if (!query.trim()) {
    return [];
  }

  try {
    const [categories, results] = await Promise.all([
      getCategories(),
      searchContentApi(query.trim()),
    ]);

    if (results && typeof results === 'object') {
      return mapSearchResults(results, categories);
    }
  } catch {
    // Backend unavailable: search the bundled content instead.
  }

  return localSearch(query);
}

export { resolve };
