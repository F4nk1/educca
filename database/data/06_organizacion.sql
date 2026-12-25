-- ==============================================================================
-- Datos iniciales: organizacion (Sedes georreferenciadas EDUCCA Cusco)
-- ==============================================================================

INSERT INTO organizacion (nombre, tipo, sector_ubicacion, latitud, longitud, radio_metros)
SELECT v.nombre, v.tipo, v.sector_ubicacion, v.latitud, v.longitud, v.radio_metros
FROM (VALUES
    ('Mercado Central San Pedro',                 'MERCADO',             'Calle Cascaparo s/n, Centro Histórico, Cusco',    -13.5186, -71.9839, 80),
    ('Mercado Mayorista Vinocanchón',             'MERCADO',             'Av. Huayna Cápac s/n, San Jerónimo, Cusco',       -13.5422, -71.8967, 80),
    ('Centro de Acopio y Valorización Huancaro',  'CENTRO_ACOPIO',       'Recinto Ferial de Huancaro, Santiago, Cusco',     -13.5358, -71.9792, 80),
    ('Mercado Zonal de Ttio',                     'MERCADO',             'Urb. Ttio s/n, Wanchaq, Cusco',                   -13.5264, -71.9615, 80),
    ('Planta de Segregación San Sebastián',       'CENTRO_ACOPIO',       'Zona Industrial Larapa, San Sebastián, Cusco',    -13.5312, -71.9324, 80),
    ('Auditorio Palacio Municipal de Cusco',      'INSTITUCION_PUBLICA', 'Plaza Regocijo s/n, Centro Histórico, Cusco',     -13.5168, -71.9788, 80)
) AS v(nombre, tipo, sector_ubicacion, latitud, longitud, radio_metros)
WHERE NOT EXISTS (
    SELECT 1 FROM organizacion o WHERE o.nombre = v.nombre
);
