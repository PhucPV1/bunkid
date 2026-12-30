-- Spec 2026-12-30 R10: one more instant log type. Only widens the check on logs.type.
alter table public.logs drop constraint logs_type_check;
alter table public.logs add constraint logs_type_check
  check (type in ('breast', 'bottle', 'sleep', 'diaper', 'medicine', 'temperature', 'pump', 'tummy',
                  'solids', 'water', 'bath', 'note', 'symptom', 'reaction'));

-- Spec 2026-12-30 R16: foods of the family's own (a bought cereal, a home dish), declared once
-- with the food groups they hold and their allergens.
create table public.own_foods (
  id uuid primary key default gen_random_uuid(),
  baby_id uuid not null references public.babies (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 40),
  groups text[] not null check (
    cardinality(groups) between 1 and 4
    and groups <@ array['starch', 'protein', 'veg', 'fat']
  ),
  allergens text[] not null default '{}' check (
    cardinality(allergens) <= 9
    and allergens <@ array['egg', 'milk', 'fish', 'shellfish', 'peanut', 'wheat', 'soy', 'sesame', 'treenut']
  ),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index own_foods_baby_name_idx
  on public.own_foods (baby_id, lower(btrim(name)));

create trigger own_foods_set_updated_at before update on public.own_foods
  for each row execute function public.set_updated_at();
create trigger own_foods_immutable before update on public.own_foods
  for each row execute function public.forbid_immutable_change('id', 'baby_id', 'created_by');

alter table public.own_foods enable row level security;

-- Every member of the baby's family reads, adds, edits and deletes (like medicine_schedules).
create policy own_foods_select on public.own_foods for select to authenticated
  using (public.is_member(public.baby_family(baby_id)));
create policy own_foods_insert on public.own_foods for insert to authenticated
  with check (public.is_member(public.baby_family(baby_id)) and created_by = auth.uid());
create policy own_foods_update on public.own_foods for update to authenticated
  using (public.is_member(public.baby_family(baby_id)))
  with check (public.is_member(public.baby_family(baby_id)));
create policy own_foods_delete on public.own_foods for delete to authenticated
  using (public.is_member(public.baby_family(baby_id)));
