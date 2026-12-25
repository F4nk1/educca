-- ==============================================================================
-- Datos iniciales: persona_rol
-- ==============================================================================

-- Administrador principal
INSERT INTO persona_rol (persona_id, rol_id)
SELECT p.id, r.id
FROM persona p
JOIN rol r ON r.nombre = 'admin'
WHERE p.dni = '00000000'
ON CONFLICT (persona_id, rol_id) DO NOTHING;

-- Coordinador
INSERT INTO persona_rol (persona_id, rol_id)
SELECT p.id, r.id
FROM persona p
JOIN rol r ON r.nombre = 'coordinador'
WHERE p.dni = '45892134'
ON CONFLICT (persona_id, rol_id) DO NOTHING;

-- Capacitadores
INSERT INTO persona_rol (persona_id, rol_id)
SELECT p.id, r.id
FROM persona p
JOIN rol r ON r.nombre = 'capacitador'
WHERE p.dni IN ('41239876', '40982314', '43876521')
ON CONFLICT (persona_id, rol_id) DO NOTHING;

-- Capacitandos (participantes)
INSERT INTO persona_rol (persona_id, rol_id)
SELECT p.id, r.id
FROM persona p
JOIN rol r ON r.nombre = 'capacitando'
WHERE p.dni IN ('72341908', '23984512', '44781290', '71238945', '73459812', '24567812')
ON CONFLICT (persona_id, rol_id) DO NOTHING;
