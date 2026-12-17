-- Commit a pending method change, invoice items and short link in one transaction.
create or replace function public.crm_pending_method(p_id text,p_old text,p_amount numeric,p_new text,p_method text,p_link jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
 update finance_transactions set description=p_new
 where id=p_id and type='income' and status='pending' and amount=p_amount and description=p_old;
 if not found then raise exception 'Payment changed'; end if;
 if p_link is not null then
   if p_link->>'previous' is not null then
     update stripe_short_links set stripe_url=p_link->>'url',stripe_checkout_session_id=p_link->>'session'
       where slug=p_link->>'slug' and stripe_checkout_session_id=p_link->>'previous' and pending_tx_id=p_id and client_id=p_link->>'client';
     if not found then raise exception 'Link changed'; end if;
   else
     insert into stripe_short_links(slug,stripe_url,stripe_checkout_session_id,client_id,pending_tx_id,stripe_plan_id,concept)
       values(p_link->>'slug',p_link->>'url',p_link->>'session',p_link->>'client',p_id,p_link->>'plan',p_link->>'concept');
   end if;
 end if;
 update finance_invoices set items=(select jsonb_agg(case when i->>'pendingTxId'=p_id or i->>'id'=p_id then i||jsonb_build_object('paymentMethod',p_method) else i end order by ord)
 from jsonb_array_elements(items) with ordinality a(i,ord))
 where items @> jsonb_build_array(jsonb_build_object('pendingTxId',p_id)) or items @> jsonb_build_array(jsonb_build_object('id',p_id));
end $$;
revoke all on function public.crm_pending_method(text,text,numeric,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.crm_pending_method(text,text,numeric,text,text,jsonb) to service_role;
