-- ================================================================
-- PROFILES
-- Puede que ya exista de la Fase 1 con solo id + username.
-- CREATE TABLE IF NOT EXISTS + ADD COLUMN IF NOT EXISTS son idempotentes.
-- ================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id          uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username    text        UNIQUE NOT NULL,
  avatar_url  text,
  bio         text,
  role        text        NOT NULL DEFAULT 'citizen'
                          CHECK (role IN ('citizen', 'moderator', 'admin')),
  points      integer     NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url  text,
  ADD COLUMN IF NOT EXISTS bio         text,
  ADD COLUMN IF NOT EXISTS role        text NOT NULL DEFAULT 'citizen',
  ADD COLUMN IF NOT EXISTS points      integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS created_at  timestamptz NOT NULL DEFAULT now();


-- ================================================================
-- INCIDENTS
-- ================================================================
CREATE TABLE public.incidents (
  id          uuid             PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid             NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title       text             NOT NULL,
  description text,
  lat         double precision NOT NULL,
  lng         double precision NOT NULL,
  address     text,
  status      text             NOT NULL DEFAULT 'pending'
                               CHECK (status IN ('pending', 'validated', 'rejected', 'resolved')),
  created_at  timestamptz      NOT NULL DEFAULT now(),
  updated_at  timestamptz      NOT NULL DEFAULT now()
);


-- ================================================================
-- INCIDENT_PHOTOS
-- ================================================================
CREATE TABLE public.incident_photos (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id  uuid        NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  storage_path text        NOT NULL,
  position     integer     NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now()
);


-- ================================================================
-- INCIDENT_STATUS_HISTORY
-- ================================================================
CREATE TABLE public.incident_status_history (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id  uuid        NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  changed_by   uuid        NOT NULL REFERENCES public.profiles(id),
  from_status  text,
  to_status    text        NOT NULL,
  note         text,
  created_at   timestamptz NOT NULL DEFAULT now()
);


-- ================================================================
-- COMMENTS
-- ================================================================
CREATE TABLE public.comments (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id  uuid        NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  user_id      uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body         text        NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);


-- ================================================================
-- VOTES  (un voto por usuario por incidencia)
-- ================================================================
CREATE TABLE public.votes (
  incident_id  uuid        NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  user_id      uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (incident_id, user_id)
);


-- ================================================================
-- INDEXES
-- ================================================================
CREATE INDEX IF NOT EXISTS incidents_user_id_idx        ON public.incidents(user_id);
CREATE INDEX IF NOT EXISTS incidents_status_idx         ON public.incidents(status);
CREATE INDEX IF NOT EXISTS incident_photos_incident_idx ON public.incident_photos(incident_id);
CREATE INDEX IF NOT EXISTS status_history_incident_idx  ON public.incident_status_history(incident_id);
CREATE INDEX IF NOT EXISTS comments_incident_id_idx     ON public.comments(incident_id);
CREATE INDEX IF NOT EXISTS votes_incident_id_idx        ON public.votes(incident_id);


-- ================================================================
-- TRIGGER: updated_at automático en incidents
-- ================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS incidents_set_updated_at ON public.incidents;
CREATE TRIGGER incidents_set_updated_at
  BEFORE UPDATE ON public.incidents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ================================================================
-- HELPER: rol del usuario actual
-- SECURITY DEFINER evita loops de recursión en políticas RLS.
-- ================================================================
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;


-- ================================================================
-- RLS — HABILITAR
-- ================================================================
ALTER TABLE public.profiles                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_photos         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes                   ENABLE ROW LEVEL SECURITY;


-- ================================================================
-- RLS — PROFILES
-- ================================================================
CREATE POLICY "profiles: authenticated read"
  ON public.profiles FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "profiles: owner insert"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles: owner update own"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles: admin update any"
  ON public.profiles FOR UPDATE TO authenticated
  USING (get_my_role() = 'admin');


-- ================================================================
-- RLS — INCIDENTS
-- ================================================================
CREATE POLICY "incidents: select"
  ON public.incidents FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR status IN ('validated', 'resolved')
    OR get_my_role() IN ('moderator', 'admin')
  );

CREATE POLICY "incidents: insert"
  ON public.incidents FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "incidents: owner update pending"
  ON public.incidents FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND status = 'pending')
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "incidents: admin update any"
  ON public.incidents FOR UPDATE TO authenticated
  USING (get_my_role() = 'admin');

CREATE POLICY "incidents: owner delete pending"
  ON public.incidents FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND status = 'pending');

CREATE POLICY "incidents: admin delete any"
  ON public.incidents FOR DELETE TO authenticated
  USING (get_my_role() = 'admin');


-- ================================================================
-- RLS — INCIDENT_PHOTOS
-- ================================================================
CREATE POLICY "incident_photos: select"
  ON public.incident_photos FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id
        AND (
          i.user_id = auth.uid()
          OR i.status IN ('validated', 'resolved')
          OR get_my_role() IN ('moderator', 'admin')
        )
    )
  );

CREATE POLICY "incident_photos: owner insert"
  ON public.incident_photos FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id AND i.user_id = auth.uid()
    )
  );

CREATE POLICY "incident_photos: owner delete on pending"
  ON public.incident_photos FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id
        AND i.user_id = auth.uid()
        AND i.status = 'pending'
    )
  );


-- ================================================================
-- RLS — INCIDENT_STATUS_HISTORY
-- ================================================================
CREATE POLICY "status_history: select"
  ON public.incident_status_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id
        AND (
          i.user_id = auth.uid()
          OR i.status IN ('validated', 'resolved')
          OR get_my_role() IN ('moderator', 'admin')
        )
    )
  );

CREATE POLICY "status_history: admin insert"
  ON public.incident_status_history FOR INSERT TO authenticated
  WITH CHECK (get_my_role() = 'admin');


-- ================================================================
-- RLS — COMMENTS
-- ================================================================
CREATE POLICY "comments: select"
  ON public.comments FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id
        AND (
          i.user_id = auth.uid()
          OR i.status IN ('validated', 'resolved')
          OR get_my_role() IN ('moderator', 'admin')
        )
    )
  );

CREATE POLICY "comments: authenticated insert on validated"
  ON public.comments FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id AND i.status IN ('validated', 'resolved')
    )
  );

CREATE POLICY "comments: owner delete own"
  ON public.comments FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "comments: admin delete any"
  ON public.comments FOR DELETE TO authenticated
  USING (get_my_role() = 'admin');


-- ================================================================
-- RLS — VOTES
-- ================================================================
CREATE POLICY "votes: select"
  ON public.votes FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "votes: insert on validated"
  ON public.votes FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id AND i.status IN ('validated', 'resolved')
    )
  );

CREATE POLICY "votes: owner delete own"
  ON public.votes FOR DELETE TO authenticated
  USING (user_id = auth.uid());
