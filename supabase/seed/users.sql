-- Local development users only (applied by `supabase db reset`, never run against the cloud).
-- Cloud accounts are created by normal sign-up; demo-data.sql fills them.
--   nutzer-a@tankwart.local / tankwart-lokal
--   nutzer-b@tankwart.local / tankwart-lokal
-- Their example data comes from demo-data.sql, which runs right after this file.

-- Guard: these users have a public password. Refuse to run unless auth.users is empty, which
-- is only the case right after `supabase db reset` on a local database.
do $guard$
begin
  if exists (select 1 from auth.users) then
    raise exception
      'users.sql creates users with a public password and may only run on an empty local database';
  end if;
end
$guard$;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
  extensions.crypt('tankwart-lokal', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(),
  '', '', '', ''
from (values
  ('5eed0000-0000-4000-8000-00000000000a'::uuid, 'nutzer-a@tankwart.local'),
  ('5eed0000-0000-4000-8000-00000000000b'::uuid, 'nutzer-b@tankwart.local')
) as u (id, email);

-- Email sign-in looks up the identity, not only the user row.
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select id::text, id, jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now()
from auth.users
where email like '%@tankwart.local';
