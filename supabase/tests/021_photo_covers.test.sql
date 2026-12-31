begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- A owns the family, B is a member, C is an outsider. The family has two
-- babies, X and Y. A added both photos, P1 and P2, and both are of X.
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000021', 'ca@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000021', 'cb@example.com'),
  ('cccccccc-0000-0000-0000-000000000021', 'cc@example.com');
insert into public.families (id, name) values
  ('f0000000-0000-0000-0000-000000000021', 'Nhà F'),
  ('f0000001-0000-0000-0000-000000000021', 'Nhà khác');
insert into public.family_members (family_id, email, user_id, role, display_name) values
  ('f0000000-0000-0000-0000-000000000021', 'ca@example.com', 'aaaaaaaa-0000-0000-0000-000000000021', 'owner', 'Mẹ'),
  ('f0000000-0000-0000-0000-000000000021', 'cb@example.com', 'bbbbbbbb-0000-0000-0000-000000000021', 'member', 'Bà'),
  ('f0000001-0000-0000-0000-000000000021', 'cc@example.com', 'cccccccc-0000-0000-0000-000000000021', 'owner', 'Cô');
insert into public.babies (id, family_id, name, dob, sex) values
  ('ba000000-0000-0000-0000-000000000021', 'f0000000-0000-0000-0000-000000000021', 'Bé X', '2026-05-01', 'female'),
  ('ba000001-0000-0000-0000-000000000021', 'f0000000-0000-0000-0000-000000000021', 'Bé Y', '2026-06-01', 'male');
insert into public.photos (id, baby_id, storage_path, taken_on, size_bytes, created_by) values
  ('a0000001-0000-0000-0000-000000000021', 'ba000000-0000-0000-0000-000000000021',
   'f0000000-0000-0000-0000-000000000021/ba000000-0000-0000-0000-000000000021/a0000001-0000-0000-0000-000000000021.jpg',
   '2026-06-10', 1000, 'aaaaaaaa-0000-0000-0000-000000000021'),
  ('a0000002-0000-0000-0000-000000000021', 'ba000000-0000-0000-0000-000000000021',
   'f0000000-0000-0000-0000-000000000021/ba000000-0000-0000-0000-000000000021/a0000002-0000-0000-0000-000000000021.jpg',
   '2026-06-11', 1000, 'aaaaaaaa-0000-0000-0000-000000000021');

-- As B (member)
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000021","email":"cb@example.com","role":"authenticated"}', true);
set local role authenticated;
-- Spec 2026-12-31 R5. First, while P1 has no row yet.
select throws_ok(
  $$ insert into public.photo_covers (photo_id, baby_id)
     values ('a0000001-0000-0000-0000-000000000021', 'ba000001-0000-0000-0000-000000000021') $$,
  '42501', null, 'A/C27: a photo of another baby is refused');
-- Spec 2026-12-31 R2, R4.
select lives_ok(
  $$ insert into public.photo_covers (photo_id, baby_id, chosen_at, chosen_by)
     values ('a0000001-0000-0000-0000-000000000021', 'ba000000-0000-0000-0000-000000000021',
             '2000-01-01', 'aaaaaaaa-0000-0000-0000-000000000021') $$,
  'A/C23: a member chooses a photo that another member added');
select is(
  (select chosen_by from public.photo_covers where photo_id = 'a0000001-0000-0000-0000-000000000021'),
  'bbbbbbbb-0000-0000-0000-000000000021'::uuid,
  'A/C23: the server says who chose, whatever was sent');
select ok(
  (select chosen_at between clock_timestamp() - interval '1 minute' and clock_timestamp()
     from public.photo_covers where photo_id = 'a0000001-0000-0000-0000-000000000021'),
  'A/C23: the server says when, whatever was sent');
select lives_ok(
  $$ insert into public.photo_covers (photo_id, baby_id)
     values ('a0000002-0000-0000-0000-000000000021', 'ba000000-0000-0000-0000-000000000021') $$,
  'A/C24: a second photo is chosen after the first');
reset role;

-- As A (owner): what the app sends to choose a photo again.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000021","email":"ca@example.com","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$ insert into public.photo_covers (photo_id, baby_id)
     values ('a0000001-0000-0000-0000-000000000021', 'ba000000-0000-0000-0000-000000000021')
     on conflict (photo_id) do update set photo_id = excluded.photo_id, baby_id = excluded.baby_id $$,
  'A/C24: another member chooses the first photo again');
select ok(
  (select chosen_at from public.photo_covers where photo_id = 'a0000001-0000-0000-0000-000000000021')
  > (select chosen_at from public.photo_covers where photo_id = 'a0000002-0000-0000-0000-000000000021'),
  'A/C24: chosen again is chosen last');
select is(
  (select chosen_by from public.photo_covers where photo_id = 'a0000001-0000-0000-0000-000000000021'),
  'aaaaaaaa-0000-0000-0000-000000000021'::uuid,
  'A/C24: the row names who chose last');
reset role;

-- As B (member). Spec 2026-12-31 R3.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000021","email":"cb@example.com","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  $$ update public.photo_covers set baby_id = 'ba000001-0000-0000-0000-000000000021'
     where photo_id = 'a0000001-0000-0000-0000-000000000021' $$,
  'P0001', 'immutable_column: baby_id', 'A/C25: baby_id is immutable');
select throws_ok(
  $$ update public.photo_covers set photo_id = 'a0000009-0000-0000-0000-000000000021'
     where photo_id = 'a0000001-0000-0000-0000-000000000021' $$,
  'P0001', 'immutable_column: photo_id', 'A/C26: photo_id is immutable');
reset role;

-- As C (outsider). Spec 2026-12-31 R6. P2 loses its row first, so that only
-- the policy stands in the way of adding it.
delete from public.photo_covers where photo_id = 'a0000002-0000-0000-0000-000000000021';
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000021","email":"cc@example.com","role":"authenticated"}', true);
set local role authenticated;
select is_empty('select photo_id from public.photo_covers', 'A/C28: an outsider sees no cover');
select throws_ok(
  $$ insert into public.photo_covers (photo_id, baby_id)
     values ('a0000002-0000-0000-0000-000000000021', 'ba000000-0000-0000-0000-000000000021') $$,
  '42501', null, 'A/C28: an outsider cannot choose a cover');
select is_empty(
  $$ update public.photo_covers set chosen_at = now() returning photo_id $$,
  'A/C29: an outsider changes no cover');
select is_empty(
  $$ delete from public.photo_covers returning photo_id $$,
  'A/C29: an outsider clears no cover');
reset role;
select is(
  (select chosen_by from public.photo_covers where photo_id = 'a0000001-0000-0000-0000-000000000021'),
  'aaaaaaaa-0000-0000-0000-000000000021'::uuid,
  'A/C29: the row is still there, as A left it');

-- Spec 2026-12-31 R4: A chooses P2, then B clears it.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000021","email":"ca@example.com","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$ insert into public.photo_covers (photo_id, baby_id)
     values ('a0000002-0000-0000-0000-000000000021', 'ba000000-0000-0000-0000-000000000021') $$,
  'A/C30: the owner chooses the second photo');
reset role;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000021","email":"cb@example.com","role":"authenticated"}', true);
set local role authenticated;
select results_eq(
  $$ delete from public.photo_covers where photo_id = 'a0000002-0000-0000-0000-000000000021' returning photo_id $$,
  $$ values ('a0000002-0000-0000-0000-000000000021'::uuid) $$,
  'A/C30: a member clears a cover that another member chose');
reset role;
select is_empty(
  $$ select photo_id from public.photo_covers where photo_id = 'a0000002-0000-0000-0000-000000000021' $$,
  'A/C30: and it is gone');

-- As A (owner). Spec 2026-12-31 R1, R114.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000021","email":"ca@example.com","role":"authenticated"}', true);
set local role authenticated;
select results_eq(
  $$ delete from public.photos where id = 'a0000001-0000-0000-0000-000000000021' returning id $$,
  $$ values ('a0000001-0000-0000-0000-000000000021'::uuid) $$,
  'A/C31: the photo of a cover is deleted');
reset role;
select is_empty(
  $$ select photo_id from public.photo_covers where photo_id = 'a0000001-0000-0000-0000-000000000021' $$,
  'A/C31: its choice goes with it');

select * from finish();
rollback;
