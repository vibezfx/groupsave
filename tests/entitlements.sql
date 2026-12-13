do $$ declare u uuid:=gen_random_uuid();g jsonb;t text;res jsonb;begin
insert into auth.users(id,email) values(u,u::text||'@example.invalid');perform set_config('request.jwt.claim.sub',u::text,true);
g:=public.gs_api('create','{"title":"test","kind":"invite"}');t:=public.gs_api('home')->'groups'->0->>'token';
perform public.gs_api('join',jsonb_build_object('token',t,'phone','+12025550123','label','Test','consent',true));
res:=public.gs_api('list',jsonb_build_object('gid',g));assert jsonb_array_length(res)=1;
perform public.gs_api('export',jsonb_build_object('gid',g,'request',gen_random_uuid(),'ids',jsonb_build_array(u)));assert public.gs_api('home')->>'left'='9';
for j in 1..9 loop perform public.gs_api('export',jsonb_build_object('gid',g,'request',gen_random_uuid(),'ids',jsonb_build_array(u))); end loop;
assert public.gs_api('home')->>'left'='0';
begin perform public.gs_api('export',jsonb_build_object('gid',g,'request',gen_random_uuid(),'ids',jsonb_build_array(u)));raise exception 'missed';exception when raise_exception then if sqlerrm not like 'Daily allowance%' then raise;end if;end;
perform public.gs_payment((g#>>'{}')::uuid,u,'test');perform public.gs_payment((g#>>'{}')::uuid,u,'test');assert (public.gs_api('home')->'groups'->0->>'until_at')::timestamptz=now()+interval '168 hours';perform public.gs_api('export',jsonb_build_object('gid',g,'request',gen_random_uuid(),'ids',jsonb_build_array(u)));assert public.gs_api('home')->>'left'='0';perform public.gs_api('leave',jsonb_build_object('token',t));
raise exception 'gs_rollback';exception when raise_exception then if sqlerrm<>'gs_rollback' then raise;end if;end $$; select 'ok' as tests;
