-- ==============================================================================
-- Tabla: archivo_sesion
-- Descripción: Evidencias, guías prácticas, manuales y enlaces asociados a cada sesión
-- ==============================================================================

CREATE TABLE IF NOT EXISTS archivo_sesion (
    id             BIGSERIAL PRIMARY KEY,
    sesion_id      BIGINT NOT NULL REFERENCES sesion(id) ON DELETE CASCADE,
    tipo           VARCHAR(25) NOT NULL CHECK (tipo IN (
                       'FOTO_EVIDENCIA', 'PADRON_FIRMADO', 'ACTA', 'MATERIAL_DIDACTICO'
                   )),
    titulo         VARCHAR(150) NOT NULL DEFAULT '',
    descripcion    TEXT,
    origen         VARCHAR(10) NOT NULL DEFAULT 'ENLACE' CHECK (origen IN ('ARCHIVO', 'ENLACE')),
    url_archivo    TEXT NOT NULL,
    nombre_archivo VARCHAR(255),
    mime_type      VARCHAR(100),
    tamano_bytes   BIGINT CHECK (tamano_bytes IS NULL OR tamano_bytes >= 0),
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_archivo_sesion_sesion_id ON archivo_sesion(sesion_id);
