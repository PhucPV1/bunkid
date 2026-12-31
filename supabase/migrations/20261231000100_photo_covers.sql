-- Spec 2026-12-31 R1–R6: the photos a family chose as the cover of a month.
-- One row per chosen photo. The month itself is not stored: it follows from the
-- photo's day and the baby's day of birth, and the newest choice of a month wins.
create table public.photo_covers (
  photo_id uuid primary key references public.photos (id) on delete cascade,
  baby_id uuid not null references public.babies (id) on delete cascade,
  chosen_by uuid not null default auth.uid() references auth.users (id),
  chosen_at timestamptz not null default now()
);
create index photo_covers_baby_idx on public.photo_covers (baby_id);

-- The server says who chose and when, whatever the phone sends.
create function public.stamp_photo_cover() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.chosen_at := clock_timestamp();
  new.chosen_by := coalesce(auth.uid(), new.chosen_by);
  return new;
end $$;

create trigger photo_covers_immutable before update on public.photo_covers
  for each row execute function public.forbid_immutable_change('photo_id', 'baby_id');
create trigger photo_covers_stamp before insert or update on public.photo_covers
  for each row execute function public.stamp_photo_cover();

alter table public.photo_covers enable row level security;

-- Every member of the baby's family reads, chooses and clears (like
-- medicine_schedules), also for a photo that another member added.
create policy photo_covers_select on public.photo_covers for select to authenticated
  using (public.is_member(public.baby_family(baby_id)));
create policy photo_covers_insert on public.photo_covers for insert to authenticated
  with check (
    public.is_member(public.baby_family(baby_id))
    and public.photo_matches_baby(photo_id, baby_id)
  );
create policy photo_covers_update on public.photo_covers for update to authenticated
  using (public.is_member(public.baby_family(baby_id)))
  with check (
    public.is_member(public.baby_family(baby_id))
    and public.photo_matches_baby(photo_id, baby_id)
  );
create policy photo_covers_delete on public.photo_covers for delete to authenticated
  using (public.is_member(public.baby_family(baby_id)));
