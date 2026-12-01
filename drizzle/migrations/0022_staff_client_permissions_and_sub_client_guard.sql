-- Section permission check for staff, enforced in the database (not only in the menu).
CREATE OR REPLACE FUNCTION public.staff_has_perm(_perms text[])
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role)
      OR (
        EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'support'::public.app_role)
        AND EXISTS (SELECT 1 FROM public.support_users su WHERE su.auth_user_id = auth.uid() AND su.permissions && _perms)
      )
$$;
REVOKE EXECUTE ON FUNCTION public.staff_has_perm(text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_has_perm(text[]) TO authenticated, service_role;

-- clients: staff access now follows the collaborator's sections.
DROP POLICY IF EXISTS "Admins full access clients" ON public.clients;

CREATE POLICY "Staff read clients by section" ON public.clients
  FOR SELECT TO authenticated
  USING ((SELECT public.staff_has_perm(ARRAY['clients','dashboard','financial','support','meta','meta-connections','pages','marketplace'])));

CREATE POLICY "Staff insert clients" ON public.clients
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.staff_has_perm(ARRAY['clients'])));

CREATE POLICY "Staff update clients" ON public.clients
  FOR UPDATE TO authenticated
  USING ((SELECT public.staff_has_perm(ARRAY['clients'])))
  WITH CHECK ((SELECT public.staff_has_perm(ARRAY['clients'])));

CREATE POLICY "Staff delete clients" ON public.clients
  FOR DELETE TO authenticated
  USING ((SELECT public.staff_has_perm(ARRAY['clients'])));

-- agency_sub_clients.client_id links a real client to an agency and opens that client's
-- data to the agency; only the signup flow (service role) and staff may set it.
CREATE OR REPLACE FUNCTION public.agency_sub_clients_client_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF COALESCE(auth.role(), '') NOT IN ('authenticated', 'anon') OR public.is_staff() THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.client_id := NULL;
  ELSE
    NEW.client_id := OLD.client_id;
    NEW.agency_client_id := OLD.agency_client_id;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_agency_sub_clients_client_guard ON public.agency_sub_clients;
CREATE TRIGGER trg_agency_sub_clients_client_guard
  BEFORE INSERT OR UPDATE ON public.agency_sub_clients
  FOR EACH ROW EXECUTE FUNCTION public.agency_sub_clients_client_guard();