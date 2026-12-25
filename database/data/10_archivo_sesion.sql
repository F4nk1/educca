-- ==============================================================================
-- Datos iniciales: archivo_sesion (Material educativo de ejemplo)
-- ==============================================================================

INSERT INTO archivo_sesion (sesion_id, tipo, titulo, descripcion, origen, url_archivo)
SELECT s.id, v.tipo, v.titulo, v.descripcion, v.origen, v.url_archivo
FROM (VALUES
    ('Segregación de Residuos Sólidos en la Fuente',        'MATERIAL_DIDACTICO', 'Guía básica de segregación de residuos',          'Orientaciones prácticas para separar residuos orgánicos, reciclables y no aprovechables.', 'ENLACE', 'https://www.gob.pe/minam'),
    ('Compostaje Comunitario y Manejo de Orgánicos',        'MATERIAL_DIDACTICO', 'Manual de compostaje domiciliario',               'Paso a paso para aprovechar restos orgánicos en el hogar o mercado.',                       'ENLACE', 'https://www.gob.pe/minam'),
    ('Formación de Promotores Ambientales Juveniles (PAJ)', 'MATERIAL_DIDACTICO', 'Recursos de educación y ciudadanía ambiental',    'Material complementario del Programa Municipal EDUCCA.',                                    'ENLACE', 'https://www.gob.pe/minam')
) AS v(sesion_titulo, tipo, titulo, descripcion, origen, url_archivo)
JOIN sesion s ON s.titulo = v.sesion_titulo
WHERE NOT EXISTS (
    SELECT 1 FROM archivo_sesion a WHERE a.sesion_id = s.id AND a.titulo = v.titulo
);
