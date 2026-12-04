begin;
set local statement_timeout = '30s';

do $$
begin
  if exists(select 1 from public.tenants) or exists(select 1 from auth.users) or
     exists(select 1 from public.platform_memberships) then
    raise exception 'S319 check requires the explicitly approved empty project';
  end if;
end $$;

insert into auth.users(id,aud,role,email,created_at,updated_at,raw_app_meta_data,raw_user_meta_data)
values
 ('73190000-0000-4000-8000-000000000001','authenticated','authenticated','s319-a@example.invalid',now(),now(),'{}','{}'),
 ('73190000-0000-4000-8000-000000000002','authenticated','authenticated','s319-b@example.invalid',now(),now(),'{}','{}');
insert into public.profiles(id,display_name) values
 ('73190000-0000-4000-8000-000000000001','S319 check A'),
 ('73190000-0000-4000-8000-000000000002','S319 check B');
insert into public.tenants(id,name,slug) values
 ('73190000-0000-4000-8000-000000000011','S319 check A','s319-check-a'),
 ('73190000-0000-4000-8000-000000000012','S319 check B','s319-check-b');
insert into public.tenant_memberships(tenant_id,user_id,role) values
 ('73190000-0000-4000-8000-000000000011','73190000-0000-4000-8000-000000000001','tenant_admin'),
 ('73190000-0000-4000-8000-000000000012','73190000-0000-4000-8000-000000000002','tenant_admin');
insert into public.playlists(id,tenant_id,name,created_by) values
 ('73190000-0000-4000-8000-000000000021','73190000-0000-4000-8000-000000000011','S319 playlist A','73190000-0000-4000-8000-000000000001'),
 ('73190000-0000-4000-8000-000000000022','73190000-0000-4000-8000-000000000012','S319 playlist B','73190000-0000-4000-8000-000000000002');

set local role authenticated;
select set_config('request.jwt.claim.sub','73190000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claim.aal','aal2',true);
do $$
declare affected integer;
begin
  if (select count(*) from public.tenants) <> 1 or
     not exists(select 1 from public.tenants where slug='s319-check-a') or
     (select count(*) from public.playlists) <> 1 then
    raise exception 'Tenant A isolation/read check failed';
  end if;
  update public.playlists set name='S319 own update' where id='73190000-0000-4000-8000-000000000021';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Tenant A own update failed'; end if;
  update public.playlists set name='S319 forbidden update' where id='73190000-0000-4000-8000-000000000022';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Tenant A cross-tenant update permitted'; end if;
  begin
    insert into public.playlists(tenant_id,name,created_by)
    values('73190000-0000-4000-8000-000000000012','Forbidden','73190000-0000-4000-8000-000000000001');
    raise exception 'Tenant A cross-tenant insert permitted';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub','73190000-0000-4000-8000-000000000002',true);
do $$
declare affected integer;
begin
  if (select count(*) from public.tenants) <> 1 or
     not exists(select 1 from public.tenants where slug='s319-check-b') or
     (select count(*) from public.playlists) <> 1 then
    raise exception 'Tenant B isolation/read check failed';
  end if;
  update public.playlists set name='S319 forbidden update' where id='73190000-0000-4000-8000-000000000021';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Tenant B cross-tenant update permitted'; end if;
end $$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$
begin
  if exists(select 1 from public.tenants) or exists(select 1 from public.playlists) then
    raise exception 'Anonymous tenant access permitted';
  end if;
end $$;
reset role;
rollback;

select 'S319 tenant A/B read/write isolation and anonymous denial passed; all fixtures rolled back' as result,
 (select count(*) from public.tenants) as tenants,
 (select count(*) from auth.users) as auth_users,
 (select count(*) from public.playlists) as playlists,
 (select count(*) from public.platform_memberships) as platform_memberships;
