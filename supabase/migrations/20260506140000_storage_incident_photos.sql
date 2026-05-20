-- Crea el bucket de fotos y sus políticas de acceso

INSERT INTO storage.buckets (id, name, public)
VALUES ('incident-photos', 'incident-photos', true)
ON CONFLICT DO NOTHING;

-- Cualquiera puede leer (para mostrar fotos en el feed y detalle)
CREATE POLICY "incident_photos storage: public read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'incident-photos');

-- Solo el propietario puede subir (la carpeta debe empezar con su user_id)
CREATE POLICY "incident_photos storage: owner upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'incident-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Solo el propietario puede borrar sus fotos
CREATE POLICY "incident_photos storage: owner delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'incident-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
