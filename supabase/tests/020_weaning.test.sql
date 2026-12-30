begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

-- A owns the family, B is a member, C is an outsider. The family has two babies.
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000020', 'wa@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000020', 'wb@example.com'),
  ('cccccccc-0000-0000-0000-000000000020', 'wc@example.com');
insert into public.families (id, name) values ('f0000000-0000-0000-0000-000000000020', 'Nhà W');
insert into public.family_members (family_id, email, user_id, role, display_name) values
  ('f0000000-0000-0000-0000-000000000020', 'wa@example.com', 'aaaaaaaa-0000-0000-0000-000000000020', 'owner', 'Mẹ'),
  ('f0000000-0000-0000-0000-000000000020', 'wb@example.com', 'bbbbbbbb-0000-0000-0000-000000000020', 'member', 'Bà');
insert into public.babies (id, family_id, name, dob, sex) values
  ('ba000000-0000-0000-0000-000000000020', 'f0000000-0000-0000-0000-000000000020', 'Bé', '2026-05-01', 'female'),
  ('ba000001-0000-0000-0000-000000000020', 'f0000000-0000-0000-0000-000000000020', 'Em', '2026-06-01', 'male');

-- Spec 2026-12-30 R10: reaction is an instant type (ended_at = started_at).
select lives_ok(
  $$ insert into public.logs (id, baby_id, type, started_at, ended_at, details, created_by)
     values ('1f000001-0000-0000-0000-000000000020', 'ba000000-0000-0000-0000-000000000020', 'reaction', now(), now(),
             '{"foods": [{"id": "trung"}], "signs": ["rash"], "note": "Sau 20 phút"}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  'C27: reaction is accepted');
select throws_ok(
  $$ insert into public.logs (id, baby_id, type, started_at, ended_at, created_by)
     values ('1f000002-0000-0000-0000-000000000020', 'ba000000-0000-0000-0000-000000000020', 'reactions', now(), now(),
             'aaaaaaaa-0000-0000-0000-000000000020') $$,
  '23514', null, 'C28: an unknown type is still refused');
select lives_ok(
  $$ insert into public.logs (id, baby_id, type, started_at, ended_at, details, created_by)
     values ('1f000003-0000-0000-0000-000000000020', 'ba000000-0000-0000-0000-000000000020', 'note', now(), now(),
             '{"text": "Bé cười nhiều"}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  'C29: an old type still passes');

-- Spec 2026-12-30 R16: the checks of own_foods. The database owner has no
-- auth.uid(), so created_by is given.
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups, created_by)
     values ('ba000000-0000-0000-0000-000000000020', '   ', '{starch}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  '23514', null, 'C30: a blank name is refused');
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups, created_by)
     values ('ba000000-0000-0000-0000-000000000020', repeat('a', 41), '{starch}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  '23514', null, 'C31: a name of 41 characters is refused');
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups, created_by)
     values ('ba000000-0000-0000-0000-000000000020', 'Bột', '{}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  '23514', null, 'C32: a food of no group is refused');
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups, created_by)
     values ('ba000000-0000-0000-0000-000000000020', 'Bột', '{starch,sweet}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  '23514', null, 'C33: an unknown group is refused');
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups, created_by)
     values ('ba000000-0000-0000-0000-000000000020', 'Bột', '{starch,protein,veg,fat,fat}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  '23514', null, 'C34: five groups are refused');
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups, allergens, created_by)
     values ('ba000000-0000-0000-0000-000000000020', 'Bột', '{starch}', '{gluten}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  '23514', null, 'C35: an unknown allergen is refused');
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups, allergens, created_by)
     values ('ba000000-0000-0000-0000-000000000020', 'Bột', '{starch}',
             '{egg,milk,fish,shellfish,peanut,wheat,soy,sesame,treenut,egg}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  '23514', null, 'C36: ten allergens are refused');

-- As C (outsider)
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000020","email":"wc@example.com","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups)
     values ('ba000000-0000-0000-0000-000000000020', 'Bột gói', '{starch}') $$,
  '42501', null, 'C37: an outsider cannot add a food');
reset role;

-- As B (member)
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000020","email":"wb@example.com","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$ insert into public.own_foods (baby_id, name, groups, allergens)
     values ('ba000000-0000-0000-0000-000000000020', 'Bột gói gạo sữa', '{starch,protein}', '{milk}') $$,
  'C38: a member adds a food (created_by defaults to the member)');
-- Only letters without a mark differ in case here: what lower() does to a
-- letter with a mark depends on the locale of the database.
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups)
     values ('ba000000-0000-0000-0000-000000000020', '  bột Gói gạo sữa  ', '{starch}') $$,
  '23505', null, 'C39: the same name in another case is refused for the same baby');
select lives_ok(
  $$ insert into public.own_foods (baby_id, name, groups)
     values ('ba000001-0000-0000-0000-000000000020', 'Bột gói gạo sữa', '{starch}') $$,
  'C40: the same name is accepted for another baby');
select throws_ok(
  $$ insert into public.own_foods (baby_id, name, groups, created_by)
     values ('ba000000-0000-0000-0000-000000000020', 'Bột khác', '{starch}', 'aaaaaaaa-0000-0000-0000-000000000020') $$,
  '42501', null, 'C41: a member cannot add a food in the name of another');
select lives_ok(
  $$ insert into public.own_foods (baby_id, name, groups)
     values ('ba000001-0000-0000-0000-000000000020', 'Cháo yến mạch', '{starch}') $$,
  'C42: a food is added without allergens');
select lives_ok(
  $$ update public.own_foods set name = 'Bột gạo sữa', groups = '{starch}'
     where name = 'Bột gói gạo sữa' and baby_id = 'ba000000-0000-0000-0000-000000000020' $$,
  'C43: a member changes the name and the groups');
select throws_ok(
  $$ update public.own_foods set baby_id = 'ba000001-0000-0000-0000-000000000020'
     where name = 'Bột gạo sữa' and baby_id = 'ba000000-0000-0000-0000-000000000020' $$,
  'P0001', 'immutable_column: baby_id', 'C44: baby_id is immutable');
select throws_ok(
  $$ update public.own_foods set created_by = 'aaaaaaaa-0000-0000-0000-000000000020'
     where name = 'Bột gạo sữa' and baby_id = 'ba000000-0000-0000-0000-000000000020' $$,
  'P0001', 'immutable_column: created_by', 'C45: created_by is immutable');
select throws_ok(
  $$ update public.own_foods set id = '0f000000-0000-0000-0000-000000000020'
     where name = 'Bột gạo sữa' and baby_id = 'ba000000-0000-0000-0000-000000000020' $$,
  'P0001', 'immutable_column: id', 'C46: id is immutable');
reset role;
select is(
  (select row(name, groups, allergens, created_by)::text
     from public.own_foods where baby_id = 'ba000000-0000-0000-0000-000000000020'),
  '("Bột gạo sữa",{starch},{milk},bbbbbbbb-0000-0000-0000-000000000020)',
  'C47: the change took effect, the allergens stayed and created_by is the member');
select is(
  (select allergens::text from public.own_foods where name = 'Cháo yến mạch'),
  '{}',
  'C48: allergens default to none');

-- As C (outsider)
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000020","email":"wc@example.com","role":"authenticated"}', true);
set local role authenticated;
select is_empty('select id from public.own_foods', 'C49: an outsider sees no food');
select is_empty(
  $$ update public.own_foods set name = 'X'
     where baby_id = 'ba000000-0000-0000-0000-000000000020' returning id $$,
  'C50: an outsider changes no food');
select is_empty(
  $$ delete from public.own_foods
     where baby_id = 'ba000000-0000-0000-0000-000000000020' returning id $$,
  'C51: an outsider deletes no food');
reset role;

-- As A (owner)
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000020","email":"wa@example.com","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$ delete from public.own_foods
     where name = 'Bột gạo sữa' and baby_id = 'ba000000-0000-0000-0000-000000000020' $$,
  'C52: another member deletes the food');
reset role;
select is_empty(
  $$ select id from public.own_foods
     where name = 'Bột gạo sữa' and baby_id = 'ba000000-0000-0000-0000-000000000020' $$,
  'C53: the food is gone');

-- What C43, C50, C51 and C52 leave open. There the outsider's statements have a
-- WHERE and a RETURNING, so the select policy alone turns them away; and the
-- food is edited by the member who added it and deleted by the owner, which a
-- policy of "owner or creator" would allow too.
insert into public.own_foods (baby_id, name, groups, created_by)
  values ('ba000000-0000-0000-0000-000000000020', 'Súp bí', '{veg}', 'aaaaaaaa-0000-0000-0000-000000000020');

-- As C (outsider): no WHERE, no RETURNING, so only the update and delete policies decide.
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000020","email":"wc@example.com","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$ update public.own_foods set name = 'X' $$,
  'an outsider''s bare update finds no food to change');
select lives_ok(
  $$ delete from public.own_foods $$,
  'an outsider''s bare delete finds no food to delete');
reset role;
select is(
  (select count(*)::int from public.own_foods
     where name in ('Bột gói gạo sữa', 'Cháo yến mạch', 'Súp bí')),
  3,
  'the three foods are still there under their names');

-- As B (member): a food the owner added, so B is neither its creator nor the owner.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000020","email":"wb@example.com","role":"authenticated"}', true);
set local role authenticated;
select isnt_empty(
  $$ update public.own_foods set groups = '{veg,fat}' where name = 'Súp bí' returning id $$,
  'a member edits a food another member added');
select isnt_empty(
  $$ delete from public.own_foods where name = 'Súp bí' returning id $$,
  'a member deletes a food another member added');
reset role;

select * from finish();
rollback;
