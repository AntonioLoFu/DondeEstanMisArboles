-- Permite a usuarios no autenticados (invitados) leer datos públicos:
-- incidencias validadas/resueltas, sus fotos, votos, comentarios y perfiles de autor.

-- Profiles: username + avatar necesarios para las cards del feed
CREATE POLICY "profiles: anon read"
  ON public.profiles FOR SELECT TO anon
  USING (true);

-- Incidencias: solo las validadas y resueltas
CREATE POLICY "incidents: anon select validated"
  ON public.incidents FOR SELECT TO anon
  USING (status IN ('validated', 'resolved'));

-- Fotos de incidencias validadas/resueltas
CREATE POLICY "incident_photos: anon select"
  ON public.incident_photos FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id
        AND i.status IN ('validated', 'resolved')
    )
  );

-- Votos de incidencias validadas/resueltas (para mostrar conteos)
CREATE POLICY "votes: anon select"
  ON public.votes FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id
        AND i.status IN ('validated', 'resolved')
    )
  );

-- Comentarios de incidencias validadas/resueltas (para mostrar conteos)
CREATE POLICY "comments: anon select"
  ON public.comments FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id
        AND i.status IN ('validated', 'resolved')
    )
  );
