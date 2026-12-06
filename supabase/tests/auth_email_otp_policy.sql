begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(18);

select ok(not has_schema_privilege('anon', 'auth_hooks', 'usage'), 'anonymous cannot access hook schema');
select ok(not has_schema_privilege('authenticated', 'auth_hooks', 'usage'), 'users cannot access hook schema');
select ok(not has_function_privilege('anon', 'auth_hooks.email_otp_only_v1(jsonb)', 'execute'), 'anonymous cannot invoke hook');
select ok(not has_function_privilege('authenticated', 'auth_hooks.email_otp_only_v1(jsonb)', 'execute'), 'users cannot invoke hook');
select ok(has_function_privilege('supabase_auth_admin', 'auth_hooks.email_otp_only_v1(jsonb)', 'execute'), 'Auth may invoke hook');
select ok(not (select prosecdef from pg_proc where oid = 'auth_hooks.email_otp_only_v1(jsonb)'::regprocedure), 'hook does not bypass RLS');

select is(auth_hooks.email_otp_only_v1('{"authentication_method":"otp","claims":{"email":"fixture@example.invalid","aal":"aal1","role":"authenticated","amr":[{"method":"otp","timestamp":1}]}}') -> 'claims', '{"email":"fixture@example.invalid","aal":"aal1","role":"authenticated","amr":[{"method":"otp","timestamp":1}]}'::jsonb, 'OTP preserves every signed claim');
select is(auth_hooks.email_otp_only_v1('{"authentication_method":"totp","claims":{"email":"fixture@example.invalid","aal":"aal2","amr":[{"method":"otp"},{"method":"totp"}]}}') #>> '{claims,aal}', 'aal2', 'OTP plus authenticator keeps AAL2');
select is(auth_hooks.email_otp_only_v1('{"authentication_method":"token_refresh","claims":{"email":"fixture@example.invalid","amr":[{"method":"otp"},{"method":"token_refresh"}]}}') #>> '{claims,email}', 'fixture@example.invalid', 'OTP refresh remains available');
select is(auth_hooks.email_otp_only_v1(jsonb_build_object('authentication_method', method, 'claims', '{"email":"fixture@example.invalid","amr":[{"method":"password"}]}'::jsonb)) #>> '{error,http_code}', '403', 'rejects ' || method)
from unnest(array['password', 'recovery', 'invite', 'magiclink', 'oauth', 'anonymous']) as method;
select is(auth_hooks.email_otp_only_v1('{"authentication_method":"token_refresh","claims":{"email":"fixture@example.invalid","amr":[{"method":"password"},{"method":"totp"}]}}') #>> '{error,http_code}', '403', 'old password session cannot refresh');
select is(auth_hooks.email_otp_only_v1('{"authentication_method":"otp","claims":{"email":"fixture@example.invalid","amr":{}}}') #>> '{error,http_code}', '403', 'malformed methods fail closed');
select is(auth_hooks.email_otp_only_v1('{"authentication_method":"otp","claims":{"email":"fixture@example.invalid","is_anonymous":true,"amr":[{"method":"otp"}]}}') #>> '{error,http_code}', '403', 'anonymous account cannot use email policy');

select * from finish();
rollback;
