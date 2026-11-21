-- Private CEO ERP storage. Existing product tables and grants are untouched.
create schema ceo_erp_private;
revoke all on schema ceo_erp_private from public,anon;
grant usage on schema ceo_erp_private to authenticated;
create table ceo_erp_private.state (
 owner_id uuid primary key references auth.users(id),
 revision bigint not null default 0 check(revision>=0),
 snapshot jsonb not null default '{}'::jsonb check(jsonb_typeof(snapshot)='object'),
 lease_token uuid,
 lease_until timestamptz,
 updated_at timestamptz not null default now()
);
alter table ceo_erp_private.state enable row level security;
revoke all on ceo_erp_private.state from public,anon,authenticated;
grant select,update on ceo_erp_private.state to authenticated;
create policy ceo_erp_read on ceo_erp_private.state for select to authenticated using(owner_id=(select auth.uid()));
create policy ceo_erp_write on ceo_erp_private.state for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));

create function public.ceo_erp_store(p_action text,p_token uuid,p_revision bigint default 0,p_snapshot jsonb default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s ceo_erp_private.state%rowtype;
begin
 if auth.uid() is null then raise exception 'CEO authentication required' using errcode='42501'; end if;
 if p_token is null then raise exception 'Lease token required' using errcode='22023'; end if;
 select * into s from ceo_erp_private.state where owner_id=auth.uid() for update;
 if not found then raise exception 'CEO ERP access denied' using errcode='42501'; end if;
 if p_action='acquire' then
  if s.lease_until>clock_timestamp() then raise exception 'ERP busy' using errcode='PT409'; end if;
  update ceo_erp_private.state set lease_token=p_token,lease_until=clock_timestamp()+interval '90 seconds' where owner_id=auth.uid();
  return jsonb_build_object('revision',s.revision,'snapshot',s.snapshot);
 elsif p_action='commit' then
  if s.lease_token is distinct from p_token or s.lease_until<=clock_timestamp() or s.revision<>p_revision then raise exception 'ERP write conflict' using errcode='PT409'; end if;
  if p_snapshot is null or jsonb_typeof(p_snapshot)<>'object' or octet_length(p_snapshot::text)>8388608 then raise exception 'ERP snapshot limit exceeded' using errcode='22023'; end if;
  update ceo_erp_private.state set snapshot=p_snapshot,revision=revision+1,lease_token=null,lease_until=null,updated_at=now() where owner_id=auth.uid();
  return jsonb_build_object('ok',true);
 elsif p_action='release' then
  update ceo_erp_private.state set lease_token=null,lease_until=null where owner_id=auth.uid() and lease_token=p_token;
  return jsonb_build_object('ok',true);
 else raise exception 'Unsupported operation' using errcode='22023'; end if;
end $$;
revoke execute on function public.ceo_erp_store(text,uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.ceo_erp_store(text,uuid,bigint,jsonb) to authenticated;
