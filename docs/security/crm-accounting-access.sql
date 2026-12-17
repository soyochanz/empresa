-- Prepared migration; reviewed existing restrictive security_boundary_* policies.
-- Apply transactionally after access approval. No account receives this role here.
-- Role assignment must be made through trusted Auth administration only.
BEGIN;
DO $access$
DECLARE t text; op text; p record; staff text; combined text;
BEGIN
 FOREACH t IN ARRAY ARRAY['contacts','finance_transactions','finance_invoices','contracts_althera','events','activities','profiles','audit_logs'] LOOP
  FOREACH op IN ARRAY ARRAY['SELECT','INSERT','UPDATE'] LOOP
   IF t='audit_logs' AND op<>'INSERT' THEN CONTINUE; END IF;
   IF t='activities' AND op='UPDATE' THEN CONTINUE; END IF;
   staff := $$((select auth.uid()) IS NOT NULL AND (select auth.jwt())->'app_metadata'->>'althera_role' = 'crm_accounting')$$;
   IF t='profiles' AND op<>'SELECT' THEN
    staff := staff || $$ AND id::text = (select auth.uid())::text$$;
   END IF;
   SELECT * INTO p FROM pg_policies WHERE schemaname='public' AND tablename=t AND policyname='security_boundary_'||lower(op) AND permissive='RESTRICTIVE';
   IF NOT FOUND THEN RAISE EXCEPTION 'Expected restrictive boundary absent for %.%',t,op; END IF;
   combined := '(' || coalesce(CASE WHEN op='INSERT' THEN p.with_check ELSE p.qual END,'false') || ') OR (' || staff || ')';
   IF op='INSERT' THEN
    EXECUTE format('ALTER POLICY %I ON public.%I WITH CHECK (%s)',p.policyname,t,combined);
   ELSIF op='UPDATE' THEN
    EXECUTE format('ALTER POLICY %I ON public.%I USING (%s) WITH CHECK ((%s) OR (%s))',p.policyname,t,combined,coalesce(p.with_check,p.qual,'false'),staff);
   ELSE
    EXECUTE format('ALTER POLICY %I ON public.%I USING (%s)',p.policyname,t,combined);
   END IF;
   -- Keep existing permissive policies; provide only this explicitly scoped role.
   IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename=t AND policyname='crm_accounting_'||lower(op)) THEN
    EXECUTE format('CREATE POLICY %I ON public.%I FOR %s TO authenticated %s','crm_accounting_'||lower(op),t,op,
     CASE WHEN op='INSERT' THEN 'WITH CHECK ('||staff||')'
      WHEN op='UPDATE' THEN 'USING ('||staff||') WITH CHECK ('||staff||')'
      ELSE 'USING ('||staff||')' END);
   END IF;
  END LOOP;
 END LOOP;
END $access$;
COMMIT;
-- DELETE and unrelated tables retain their existing administrator boundary.
-- Revoke access: remove althera_role from trusted Auth app_metadata and revoke sessions.
-- Existing JWTs may retain the claim until expiry; account suspension is required
-- for an immediate emergency revoke at Auth while database JWTs expire.
