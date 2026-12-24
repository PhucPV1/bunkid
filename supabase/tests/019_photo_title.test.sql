begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000019', 'ta@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000019', 'tb@example.com'),
  ('cccccccc-0000-0000-0000-000000000019', 'tc@example.com');
insert into public.families (id, name) values ('f0000000-0000-0000-0000-000000000019', 'Nhà T');
insert into public.family_members (family_id, email, user_id, role, display_name) values
  ('f0000000-0000-0000-0000-000000000019', 'ta@example.com', 'aaaaaaaa-0000-0000-0000-000000000019', 'owner', 'Mẹ'),
  ('f0000000-0000-0000-0000-000000000019', 'tb@example.com', 'bbbbbbbb-0000-0000-0000-000000000019', 'member', 'Bố'),
  ('f0000000-0000-0000-0000-000000000019', 'tc@example.com', 'cccccccc-0000-0000-0000-000000000019', 'member', 'Bà');
insert into public.babies (id, family_id, name, dob, sex) values
  ('ba000000-0000-0000-0000-000000000019', 'f0000000-0000-0000-0000-000000000019', 'Bé', '2026-05-01', 'female');

-- Spec 2026-12-24 R60: the column and its check.
select has_column('public', 'photos', 'title', 'photos.title exists');
select col_type_is('public', 'photos', 'title', 'text', 'photos.title is text');
select col_is_null('public', 'photos', 'title', 'photos.title may be null');
-- The member adds three photos the way the app does, through the policies:
-- one the old way, with no title (spec R112), and two with one.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000019","email":"tb@example.com","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$ insert into public.photos (id, baby_id, storage_path, taken_on, size_bytes) values
       ('a0000000-0000-0000-0000-000000000019', 'ba000000-0000-0000-0000-000000000019',
        'f0000000-0000-0000-0000-000000000019/ba000000-0000-0000-0000-000000000019/a0000000-0000-0000-0000-000000000019.jpg',
        '2026-11-01', 250000) $$,
  'a photo without a title is accepted');
select lives_ok(
  $$ insert into public.photos (id, baby_id, storage_path, taken_on, size_bytes, title) values
       ('a0000000-0000-0000-0000-000000000119', 'ba000000-0000-0000-0000-000000000019',
        'f0000000-0000-0000-0000-000000000019/ba000000-0000-0000-0000-000000000019/a0000000-0000-0000-0000-000000000119.jpg',
        '2026-11-02', 250000, 'a') $$,
  'a title of 1 character is accepted');
select lives_ok(
  $$ insert into public.photos (id, baby_id, storage_path, taken_on, size_bytes, title) values
       ('a0000000-0000-0000-0000-000000000219', 'ba000000-0000-0000-0000-000000000019',
        'f0000000-0000-0000-0000-000000000019/ba000000-0000-0000-0000-000000000019/a0000000-0000-0000-0000-000000000219.jpg',
        '2026-11-03', 250000, repeat('a', 60)) $$,
  'a title of 60 characters is accepted');
reset role;
select is(
  (select title from public.photos where id = 'a0000000-0000-0000-0000-000000000019'),
  null, 'the photo without a title has a null title');
select throws_ok(
  $$ update public.photos set title = '' where id = 'a0000000-0000-0000-0000-000000000019' $$,
  '23514', null, 'an empty title is refused');
select throws_ok(
  $$ update public.photos set title = '   ' where id = 'a0000000-0000-0000-0000-000000000019' $$,
  '23514', null, 'a blank title is refused');
select throws_ok(
  $$ update public.photos set title = repeat('a', 61) where id = 'a0000000-0000-0000-0000-000000000019' $$,
  '23514', null, 'a title of 61 characters is refused');

-- Spec 2026-12-24 R67, R113: who may name a photo. The policy photos_update
-- is unchanged: the one who added it, and the owner of the family.
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000019","email":"tc@example.com","role":"authenticated"}', true);
set local role authenticated;
select isnt_empty(
  $$ select id from public.photos where id = 'a0000000-0000-0000-0000-000000000019' $$,
  'another member sees the photo');
select is_empty(
  $$ update public.photos set title = 'Của Bà', caption = 'Bà sửa'
     where id = 'a0000000-0000-0000-0000-000000000019' returning id $$,
  'but cannot name it');
reset role;
select is(
  (select title from public.photos where id = 'a0000000-0000-0000-0000-000000000019'),
  null, 'and the photo is unchanged');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000019","email":"tb@example.com","role":"authenticated"}', true);
set local role authenticated;
select isnt_empty(
  $$ update public.photos set title = 'Lần đầu biết lẫy', caption = 'Ở nhà bà'
     where id = 'a0000000-0000-0000-0000-000000000019' returning id $$,
  'the member who added the photo names it');
reset role;
select is(
  (select title || ' / ' || caption from public.photos where id = 'a0000000-0000-0000-0000-000000000019'),
  'Lần đầu biết lẫy / Ở nhà bà', 'the title and the caption are stored');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000019","email":"ta@example.com","role":"authenticated"}', true);
set local role authenticated;
select isnt_empty(
  $$ update public.photos set title = 'Bé lẫy' where id = 'a0000000-0000-0000-0000-000000000019' returning id $$,
  'the owner renames the member''s photo');
select isnt_empty(
  $$ update public.photos set title = null where id = 'a0000000-0000-0000-0000-000000000019' returning id $$,
  'the owner clears the name');
reset role;
select is(
  (select title from public.photos where id = 'a0000000-0000-0000-0000-000000000019'),
  null, 'a cleared name is null again');

select * from finish();
rollback;
