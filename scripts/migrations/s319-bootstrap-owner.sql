\set ON_ERROR_STOP on
begin;
lock table public.platform_memberships in share row exclusive mode;
select set_config('veyocast.bootstrap_owner_id', :'owner_user_id', true) as bootstrap_owner_id \gset
do $bootstrap$
declare
  target_id uuid := current_setting('veyocast.bootstrap_owner_id')::uuid;
  membership_count bigint;
begin
  if not exists (
    select 1 from auth.users
    where id = target_id and lower(email) = 'info@dgwebservices.nl'
      and deleted_at is null and is_anonymous is not true
  ) then
    raise exception 'OWNER_IDENTITY_MISMATCH';
  end if;

  select count(*) into membership_count from public.platform_memberships;
  if membership_count = 1 and exists (
    select 1 from public.platform_memberships
    where user_id = target_id and role = 'platform_owner'
  ) then
    return;
  end if;
  if membership_count <> 0 or (select count(*) from auth.users) <> 1
    or exists (select 1 from public.tenants)
    or exists (select 1 from auth.sessions) then
    raise exception 'OWNER_BOOTSTRAP_NOT_EMPTY';
  end if;

  insert into public.profiles (id, display_name)
  values (target_id, 'VeyoCast beheer')
  on conflict (id) do nothing;

  insert into public.platform_memberships (user_id, role, created_by)
  values (target_id, 'platform_owner'::public.platform_role, null);
end
$bootstrap$;
commit;
select json_build_object(
  'platformOwners', (select count(*) from public.platform_memberships where role = 'platform_owner'),
  'platformMemberships', (select count(*) from public.platform_memberships),
  'authUsers', (select count(*) from auth.users),
  'tenants', (select count(*) from public.tenants)
);
