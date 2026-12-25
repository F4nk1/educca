-- ==============================================================================
-- Datos iniciales: asistencia (ejemplos para pruebas de Certificados y Asistencia)
-- Sesión VALIDADA: "Formación de Promotores Ambientales Juveniles (PAJ)"
-- Nota mínima aprobatoria para certificado: 14.00 / 20
-- ==============================================================================

INSERT INTO asistencia (sesion_id, persona_id, participacion, calificacion, metodo_registro, distancia_metros)
SELECT s.id, p.id, v.participacion, v.calificacion, v.metodo_registro, v.distancia_metros
FROM (VALUES
    ('Formación de Promotores Ambientales Juveniles (PAJ)', '72341908', 'ASISTENTE',          17.50, 'QR_GPS', 18.40),
    ('Formación de Promotores Ambientales Juveniles (PAJ)', '23984512', 'ASISTENTE',          16.00, 'QR_GPS', 24.10),
    ('Formación de Promotores Ambientales Juveniles (PAJ)', '44781290', 'VOLUNTARIO_REPLICA', 15.00, 'MANUAL', NULL),
    ('Formación de Promotores Ambientales Juveniles (PAJ)', '71238945', 'ASISTENTE',          12.00, 'QR_GPS', 31.20),
    ('Segregación de Residuos Sólidos en la Fuente',        '73459812', 'ASISTENTE',          NULL,  'QR_GPS', 15.00),
    ('Segregación de Residuos Sólidos en la Fuente',        '24567812', 'ASISTENTE',          16.50, 'MANUAL', NULL)
) AS v(titulo, dni, participacion, calificacion, metodo_registro, distancia_metros)
JOIN sesion s ON s.titulo = v.titulo
JOIN persona p ON p.dni = v.dni
ON CONFLICT (sesion_id, persona_id) DO NOTHING;
