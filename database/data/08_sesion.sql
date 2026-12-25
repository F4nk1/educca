-- ==============================================================================
-- Datos iniciales: sesion (Talleres y sesiones EDUCCA Cusco)
-- ==============================================================================

INSERT INTO sesion (meta_anual_id, organizacion_id, responsable_id, titulo, modalidad, eje_tematico, fecha_inicio, duracion_minutos, cupo_maximo, estado)
SELECT
    m.id,
    o.id,
    p.id,
    v.titulo,
    v.modalidad,
    v.eje_tematico,
    v.fecha_inicio::TIMESTAMPTZ,
    v.duracion_minutos,
    v.cupo_maximo,
    v.estado
FROM (VALUES
    ('PAC', 'Mercado Central San Pedro',                '41239876', 'Segregación de Residuos Sólidos en la Fuente',       'PRESENCIAL', 'SEGREGACION_RECICLA', '2026-11-20 09:00:00-05', 150, 35, 'EJECUTADA'),
    ('PAC', 'Centro de Acopio y Valorización Huancaro', '40982314', 'Compostaje Comunitario y Manejo de Orgánicos',       'PRESENCIAL', 'COMPOSTAJE',          '2026-11-22 10:00:00-05', 150, 30, 'PROGRAMADA'),
    ('PAC', 'Mercado Mayorista Vinocanchón',            '43876521', 'Buenas Prácticas Ambientales en Mercados',           'PRESENCIAL', 'GESTION_RESIDUOS',    '2026-11-24 08:30:00-05', 150, 40, 'PROGRAMADA'),
    ('PAJ', 'Mercado Central San Pedro',                '41239876', 'Formación de Promotores Ambientales Juveniles (PAJ)','PRESENCIAL', 'RECICLAJE_FORMAL',    '2026-11-18 15:00:00-05', 150, 25, 'VALIDADA'),
    ('PAC', 'Mercado Zonal de Ttio',                    '40982314', 'Ruta del Reciclaje Inclusivo en Wanchaq',            'PRESENCIAL', 'GESTION_RESIDUOS',    '2026-11-27 09:30:00-05', 150, 30, 'PROGRAMADA')
) AS v(actividad, org_nombre, resp_dni, titulo, modalidad, eje_tematico, fecha_inicio, duracion_minutos, cupo_maximo, estado)
JOIN meta_anual m ON m.anio = 2026 AND m.actividad_minam = v.actividad
JOIN organizacion o ON o.nombre = v.org_nombre
JOIN persona p ON p.dni = v.resp_dni
WHERE NOT EXISTS (
    SELECT 1 FROM sesion s WHERE s.titulo = v.titulo
);
