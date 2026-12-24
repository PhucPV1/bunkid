-- Spec 2026-12-24 R60: the name of a memory. Photos added before this, and the
-- photos of a doctor's visit, have none.
alter table public.photos add column title text check (title is null or length(btrim(title)) between 1 and 60);
