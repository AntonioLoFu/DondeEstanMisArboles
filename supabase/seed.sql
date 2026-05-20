-- Seed de incidencias de prueba en Sevilla
-- Usa el primer perfil que encuentre (el usuario ya registrado en la app)

DO $$
DECLARE
  author_id uuid;
  inc1 uuid := gen_random_uuid();
  inc2 uuid := gen_random_uuid();
  inc3 uuid := gen_random_uuid();
  inc4 uuid := gen_random_uuid();
  inc5 uuid := gen_random_uuid();
  inc6 uuid := gen_random_uuid();
BEGIN
  SELECT id INTO author_id FROM public.profiles LIMIT 1;
  IF author_id IS NULL THEN
    RAISE EXCEPTION 'No hay usuarios. Crea una cuenta en la app primero.';
  END IF;

  -- ── Incidencias ──────────────────────────────────────────────────
  INSERT INTO public.incidents
    (id, user_id, title, description, lat, lng, address, status, created_at)
  VALUES
    (inc1, author_id,
     'Árbol con ramas sobre la calzada',
     'Una rama principal de gran porte está inclinada sobre la calzada y roza los vehículos aparcados. Riesgo real de caída con viento.',
     37.3891, -5.9845,
     'Calle San Fernando, 3, Sevilla',
     'validated',
     NOW() - INTERVAL '2 days'),

    (inc2, author_id,
     'Alcorque roto levantando el pavimento',
     'Las raíces han partido las losas de la acera creando un escalón de unos 8 cm. Ya ha habido varias caídas en la zona.',
     37.3947, -5.9914,
     'Alameda de Hércules, 42, Sevilla',
     'validated',
     NOW() - INTERVAL '5 days'),

    (inc3, author_id,
     'Árbol seco con tronco agrietado',
     'Lleva al menos tres meses completamente seco. El tronco presenta grietas longitudinales que indican riesgo de fractura inminente.',
     37.3832, -5.9981,
     'Calle Betis, 14, Triana, Sevilla',
     'resolved',
     NOW() - INTERVAL '12 days'),

    (inc4, author_id,
     'Poda urgente: ramas sobre cableado eléctrico',
     'Varias ramas de gran tamaño han alcanzado el cableado eléctrico de baja tensión. Endesa ya ha notificado el riesgo al Ayuntamiento.',
     37.4132, -6.0019,
     'Avenida de la Palmera, 28, Sevilla',
     'validated',
     NOW() - INTERVAL '1 day'),

    (inc5, author_id,
     'Palmera con plaga de picudo rojo',
     'La palmera presenta síntomas claros de infestación por picudo rojo: hojas centrales caídas, olor característico y presencia del insecto.',
     37.3773, -5.9869,
     'Plaza de España (acceso norte), Sevilla',
     'validated',
     NOW() - INTERVAL '3 days'),

    (inc6, author_id,
     'Árbol caído tras tormenta bloqueando acera',
     'La tormenta de anoche tumbó un naranjo que ocupa toda la acera. La calzada queda libre pero hay riesgo de tropiezos.',
     37.3916, -5.9964,
     'Calle Sierpes, 67, Sevilla',
     'resolved',
     NOW() - INTERVAL '8 days');

  -- ── Votos ────────────────────────────────────────────────────────
  INSERT INTO public.votes (incident_id, user_id) VALUES
    (inc1, author_id),
    (inc2, author_id),
    (inc4, author_id),
    (inc5, author_id);

  -- ── Comentarios ──────────────────────────────────────────────────
  INSERT INTO public.comments (id, incident_id, user_id, body, created_at) VALUES
    (gen_random_uuid(), inc1, author_id,
     'Lo vi esta mañana de camino al trabajo. La rama roza claramente los coches aparcados.',
     NOW() - INTERVAL '1 day 6 hours'),

    (gen_random_uuid(), inc1, author_id,
     'Confirmo. Ayer casi me golpea al pasar en bici.',
     NOW() - INTERVAL '18 hours'),

    (gen_random_uuid(), inc2, author_id,
     'Mi vecina tropezó aquí el martes. Urge arreglarlo.',
     NOW() - INTERVAL '4 days'),

    (gen_random_uuid(), inc4, author_id,
     'He hablado con un técnico de Endesa y dicen que es prioridad alta.',
     NOW() - INTERVAL '20 hours'),

    (gen_random_uuid(), inc5, author_id,
     'Hay otras dos palmeras cerca con los mismos síntomas. Hay que revisar toda la zona.',
     NOW() - INTERVAL '2 days'),

    (gen_random_uuid(), inc6, author_id,
     'Ya está retirado. Buen trabajo del equipo municipal.',
     NOW() - INTERVAL '7 days');

  -- ── Historial de estado (incidencias resueltas) ───────────────────
  INSERT INTO public.incident_status_history
    (id, incident_id, changed_by, from_status, to_status, note, created_at)
  VALUES
    (gen_random_uuid(), inc3, author_id, 'pending',    'validated',
     'Verificado in situ por técnico de parques',
     NOW() - INTERVAL '10 days'),
    (gen_random_uuid(), inc3, author_id, 'validated',  'resolved',
     'Árbol retirado y alcorque restaurado',
     NOW() - INTERVAL '6 days'),

    (gen_random_uuid(), inc6, author_id, 'pending',    'validated',
     'Confirmado por policía local',
     NOW() - INTERVAL '7 days 20 hours'),
    (gen_random_uuid(), inc6, author_id, 'validated',  'resolved',
     'Árbol retirado por brigada de limpieza viaria',
     NOW() - INTERVAL '7 days');

END $$;
