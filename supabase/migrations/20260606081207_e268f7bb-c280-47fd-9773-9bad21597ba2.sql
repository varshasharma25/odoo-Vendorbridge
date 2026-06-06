
DROP POLICY IF EXISTS "notifs insert auth" ON public.notifications;
CREATE POLICY "notifs insert own" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
