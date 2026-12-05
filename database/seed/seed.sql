insert into public.categories (name, description)
values
    ('Prostate Health', 'Educational information about prostate health.'),
    ('Urinary Health', 'Educational information about urinary health.'),
    ('Sexual Health', 'Educational information about sexual health and sexually transmitted infections.')
on conflict (name) do nothing;

insert into public.symptoms (name, description)
values
    ('Painful urination', 'Pain or burning while urinating can have several causes and should be assessed if it persists.'),
    ('Frequent urination', 'Needing to urinate more often than usual can have several causes.'),
    ('Difficulty urinating', 'Difficulty starting or maintaining urine flow can have several causes.'),
    ('Weak urine stream', 'A weaker-than-usual urine stream can have several causes.'),
    ('Genital discomfort', 'Genital discomfort can have several causes and may need professional assessment.'),
    ('Unusual discharge', 'Unusual genital discharge can require professional assessment and testing.')
on conflict (name) do nothing;

insert into public.conditions (name, slug, definition, quick_fact, category_id)
select 'Benign prostatic hyperplasia (BPH)', 'bph',
       'A non-cancerous enlargement of the prostate that may affect urine flow.',
       'BPH is not prostate cancer.',
       id
from public.categories where name = 'Prostate Health'
on conflict (slug) do nothing;

insert into public.conditions (name, slug, definition, quick_fact, category_id)
select 'Prostatitis', 'prostatitis',
       'A group of conditions involving inflammation of the prostate.',
       'Prostatitis has several forms and is not always caused by an infection.',
       id
from public.categories where name = 'Prostate Health'
on conflict (slug) do nothing;

insert into public.health_facts (title, content, category_id)
select 'BPH is not prostate cancer',
       'Benign prostatic hyperplasia is a non-cancerous enlargement of the prostate. It is distinct from prostate cancer.',
       id
from public.categories where name = 'Prostate Health'
and not exists (select 1 from public.health_facts where title = 'BPH is not prostate cancer');

insert into public.myth_facts (myth, fact, explanation, category_id)
select 'BPH is the same as prostate cancer',
       'BPH is a non-cancerous enlargement of the prostate.',
       'BPH and prostate cancer are different conditions. Only a qualified healthcare professional can assess individual symptoms.',
       id
from public.categories where name = 'Prostate Health'
and not exists (select 1 from public.myth_facts where myth = 'BPH is the same as prostate cancer');

insert into public.health_facts (title, content, category_id)
select 'Some sexually transmitted infections may have few or no symptoms',
       'A person can have a sexually transmitted infection without noticing symptoms. Testing and advice from a healthcare professional are important after possible exposure.',
       id
from public.categories where name = 'Sexual Health'
and not exists (
    select 1 from public.health_facts
    where title = 'Some sexually transmitted infections may have few or no symptoms'
);

insert into public.myth_facts (myth, fact, explanation, category_id)
select 'Every sexually transmitted infection has obvious symptoms',
       'Some sexually transmitted infections may cause few or no noticeable symptoms.',
       'Testing is the reliable way to check after possible exposure. A healthcare professional can advise about appropriate testing and care.',
       id
from public.categories where name = 'Sexual Health'
and not exists (
    select 1 from public.myth_facts
    where myth = 'Every sexually transmitted infection has obvious symptoms'
);