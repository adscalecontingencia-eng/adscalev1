ALTER POLICY "Staff read clients by section" ON public.clients
USING ((SELECT public.staff_has_perm(ARRAY['clients'])));

CREATE OR REPLACE FUNCTION public.get_staff_client_directory()
RETURNS TABLE(id uuid, name text, company_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT c.id, c.name, c.company_name FROM public.clients c
  WHERE (SELECT public.staff_has_perm(ARRAY['clients','dashboard','financial','support','meta','meta-connections','pages','marketplace','sales-ads','terms-audit']))
  ORDER BY c.name, c.id
$$;
REVOKE ALL ON FUNCTION public.get_staff_client_directory() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_staff_client_directory() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_staff_dashboard_clients()
RETURNS TABLE(id uuid, name text, company_name text, client_type text, ad_accounts integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT c.id, c.name, c.company_name, c.client_type, c.ad_accounts FROM public.clients c
  WHERE (SELECT public.staff_has_perm(ARRAY['dashboard']))
  ORDER BY c.id
$$;
REVOKE ALL ON FUNCTION public.get_staff_dashboard_clients() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_staff_dashboard_clients() TO authenticated, service_role;