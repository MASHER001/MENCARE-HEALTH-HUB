// Build the full seed SQL tail from the bundled frontend content.
// Run: node scripts/generate-seed.mjs
// Keeps the existing categories and health_facts seed and appends the rest.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  categories,
  conditions,
  facilities,
  symptoms,
} from '../src/data/healthContent.js';
import { mythFacts } from '../src/data/mockData.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const seedPath = join(root, 'database', 'seed', 'seed.sql');
const START = '-- Generated content: conditions, symptoms, links, facilities, myth_facts';

const q = (value) => {
  if (value === null || value === undefined) return 'null';
  return `'${String(value).replace(/'/g, "''")}'`;
};

const arr = (values) =>
  values && values.length ? `array[${values.map(q).join(', ')}]::text[]` : `'{}'::text[]`;

const jsonb = (value) =>
  value && (Array.isArray(value) ? value.length : Object.keys(value).length)
    ? `'${JSON.stringify(value).replace(/'/g, "''")}'::jsonb`
    : `'[]'::jsonb`;

const uuid = (prefix, index) =>
  `${prefix}-${String(index + 1).padStart(12, '0')}`;

const categoryIdBySlug = Object.fromEntries(
  categories.map((category, index) => [
    category.slug,
    `22222222-2222-4222-8222-2222222222${String(index + 1).padStart(2, '0')}`,
  ]),
);

const conditionIdBySlug = Object.fromEntries(
  conditions.map((condition, index) => [
    condition.slug,
    uuid('33333333-3333-4333-8333', index),
  ]),
);
const symptomIdBySlug = Object.fromEntries(
  symptoms.map((symptom, index) => [
    symptom.slug,
    uuid('55555555-5555-4555-8555', index),
  ]),
);
const symptomSlugById = Object.fromEntries(
  symptoms.map((symptom) => [symptom.id, symptom.slug]),
);

const lines = [];
lines.push('');
lines.push(START);
lines.push('-- Do not edit this block by hand. It is built by scripts/generate-seed.mjs.');
lines.push('');

// --- Conditions -------------------------------------------------------------
lines.push('insert into public.conditions (id, category_id, name, slug, definition, quick_fact, overview, sections, when_to_seek_help, urgent_signs, myths, key_facts, source, source_url, review_date)');
lines.push('values');
conditions.forEach((condition, index) => {
  const values = [
    q(conditionIdBySlug[condition.slug]),
    q(categoryIdBySlug[condition.categorySlug] || null),
    q(condition.name),
    q(condition.slug),
    q(condition.definition),
    q(condition.quickFact || null),
    q(condition.overview || null),
    jsonb(condition.sections || []),
    arr(condition.whenToSeekHelp || []),
    arr(condition.urgentSigns || []),
    jsonb(condition.myths || []),
    arr(condition.keyFacts || []),
    q(condition.source),
    q(condition.sourceUrl || null),
    q(condition.reviewDate || '2026-09-01'),
  ];
  lines.push(`  (${values.join(', ')})${index === conditions.length - 1 ? '' : ','}`);
});
lines.push('on conflict (id) do update set');
lines.push('  category_id = excluded.category_id,');
lines.push('  name = excluded.name,');
lines.push('  slug = excluded.slug,');
lines.push('  definition = excluded.definition,');
lines.push('  quick_fact = excluded.quick_fact,');
lines.push('  overview = excluded.overview,');
lines.push('  sections = excluded.sections,');
lines.push('  when_to_seek_help = excluded.when_to_seek_help,');
lines.push('  urgent_signs = excluded.urgent_signs,');
lines.push('  myths = excluded.myths,');
lines.push('  key_facts = excluded.key_facts,');
lines.push('  source = excluded.source,');
lines.push('  source_url = excluded.source_url,');
lines.push('  review_date = excluded.review_date;');
lines.push('');

// --- Symptoms ---------------------------------------------------------------
lines.push('insert into public.symptoms (id, name, slug, description, possible_causes, when_to_seek_help, source, source_url, review_date)');
lines.push('values');
symptoms.forEach((symptom, index) => {
  const values = [
    q(symptomIdBySlug[symptom.slug]),
    q(symptom.name),
    q(symptom.slug),
    q(symptom.description),
    arr(symptom.possibleCauses || []),
    arr(symptom.whenToSeekHelp || []),
    q(symptom.source),
    q(symptom.sourceUrl || null),
    q('2026-09-01'),
  ];
  lines.push(`  (${values.join(', ')})${index === symptoms.length - 1 ? '' : ','}`);
});
lines.push('on conflict (id) do update set');
lines.push('  name = excluded.name,');
lines.push('  slug = excluded.slug,');
lines.push('  description = excluded.description,');
lines.push('  possible_causes = excluded.possible_causes,');
lines.push('  when_to_seek_help = excluded.when_to_seek_help,');
lines.push('  source = excluded.source,');
lines.push('  source_url = excluded.source_url,');
lines.push('  review_date = excluded.review_date;');
lines.push('');

// --- Condition / symptom links ----------------------------------------------
const links = [];
for (const condition of conditions) {
  for (const symptomSlug of condition.symptomSlugs || []) {
    const symptomId = symptomIdBySlug[symptomSlug];
    if (symptomId) {
      links.push([conditionIdBySlug[condition.slug], symptomId]);
    }
  }
}
if (links.length) {
  lines.push('insert into public.condition_symptoms (condition_id, symptom_id)');
  lines.push('values');
  links.forEach(([conditionId, symptomId], index) => {
    lines.push(`  (${q(conditionId)}, ${q(symptomId)})${index === links.length - 1 ? '' : ','}`);
  });
  lines.push('on conflict (condition_id, symptom_id) do nothing;');
  lines.push('');
}

// --- Facilities -------------------------------------------------------------
lines.push('insert into public.facilities (id, name, type, location, address, phone, email, services, opening_hours, emergency, description)');
lines.push('values');
facilities.forEach((facility, index) => {
  const values = [
    q(uuid('66666666-6666-4666-8666', index)),
    q(facility.name),
    q(facility.type || null),
    q(facility.location || null),
    q(facility.address || null),
    q(facility.phone || null),
    q(facility.email || null),
    arr(facility.services || []),
    q(facility.openingHours || null),
    q(Boolean(facility.emergency)),
    q(facility.description || null),
  ];
  lines.push(`  (${values.join(', ')})${index === facilities.length - 1 ? '' : ','}`);
});
lines.push('on conflict (id) do update set');
lines.push('  name = excluded.name,');
lines.push('  type = excluded.type,');
lines.push('  location = excluded.location,');
lines.push('  address = excluded.address,');
lines.push('  phone = excluded.phone,');
lines.push('  email = excluded.email,');
lines.push('  services = excluded.services,');
lines.push('  opening_hours = excluded.opening_hours,');
lines.push('  emergency = excluded.emergency,');
lines.push('  description = excluded.description;');
lines.push('');

// --- Myth vs fact -----------------------------------------------------------
lines.push('insert into public.myth_facts (id, myth, fact, explanation, category, source, source_url, review_date)');
lines.push('values');
mythFacts.forEach((item, index) => {
  const values = [
    q(uuid('44444444-4444-4444-8444', index)),
    q(item.myth),
    q(item.fact),
    q(item.explanation || null),
    q(item.category || 'General'),
    q(item.source),
    q(item.sourceUrl || null),
    q(item.reviewDate || '2026-09-01'),
  ];
  lines.push(`  (${values.join(', ')})${index === mythFacts.length - 1 ? '' : ','}`);
});
lines.push('on conflict (id) do update set');
lines.push('  myth = excluded.myth,');
lines.push('  fact = excluded.fact,');
lines.push('  explanation = excluded.explanation,');
lines.push('  category = excluded.category,');
lines.push('  source = excluded.source,');
lines.push('  source_url = excluded.source_url,');
lines.push('  review_date = excluded.review_date;');
lines.push('');

const existing = readFileSync(seedPath, 'utf8');
const base = existing.includes(START)
  ? existing.slice(0, existing.indexOf(START))
  : existing;
writeFileSync(seedPath, `${base.trimEnd()}\n${lines.join('\n')}`, 'utf8');
console.log(
  `Seed generated: ${conditions.length} conditions, ${symptoms.length} symptoms, ${links.length} links, ${facilities.length} facilities, ${mythFacts.length} myth facts.`,
);
