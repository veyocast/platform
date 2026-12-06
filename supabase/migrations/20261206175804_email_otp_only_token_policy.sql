create schema if not exists auth_hooks;
revoke all on schema auth_hooks from public, anon, authenticated;
grant usage on schema auth_hooks to supabase_auth_admin;

create or replace function auth_hooks.email_otp_only_v1(event jsonb)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  claims jsonb := event -> 'claims';
  methods jsonb := event #> '{claims,amr}';
begin
  if event ->> 'authentication_method' in ('otp', 'totp', 'token_refresh')
    and jsonb_typeof(claims) = 'object'
    and coalesce(claims ->> 'email', '') <> ''
    and coalesce(claims ->> 'is_anonymous', 'false') = 'false'
    and jsonb_typeof(methods) = 'array'
  then
    if exists (select 1 from jsonb_array_elements(methods) as entry where entry ->> 'method' = 'otp')
      and not exists (
        select 1 from jsonb_array_elements(methods) as entry
        where jsonb_typeof(entry) <> 'object'
          or coalesce(entry ->> 'method', '') not in ('otp', 'totp', 'token_refresh')
      )
    then
      return jsonb_build_object('claims', claims);
    end if;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403,
    'message', 'Log in met een eenmalige e-mailcode van 6 cijfers.'
  ));
end;
$$;

revoke all on function auth_hooks.email_otp_only_v1(jsonb) from public, anon, authenticated;
grant execute on function auth_hooks.email_otp_only_v1(jsonb) to supabase_auth_admin;
