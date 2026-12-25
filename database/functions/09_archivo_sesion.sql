-- ==============================================================================
-- Funciones: Archivo y Material Didáctico de Sesión (RF-04)
-- ==============================================================================

CREATE OR REPLACE FUNCTION fn_archivo_sesion_listar(p_sesion_id BIGINT)
RETURNS TABLE (
    id             BIGINT,
    sesion_id      BIGINT,
    tipo           VARCHAR,
    titulo         VARCHAR,
    descripcion    TEXT,
    origen         VARCHAR,
    url_archivo    TEXT,
    nombre_archivo VARCHAR,
    mime_type      VARCHAR,
    tamano_bytes   BIGINT,
    creado_en      TIMESTAMPTZ,
    actualizado_en TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM sesion s WHERE s.id = p_sesion_id) THEN
        RAISE EXCEPTION 'Sesion no encontrada' USING ERRCODE = 'P0002';
    END IF;

    RETURN QUERY
    SELECT
        a.id,
        a.sesion_id,
        a.tipo,
        a.titulo,
        a.descripcion,
        a.origen,
        a.url_archivo,
        a.nombre_archivo,
        a.mime_type,
        a.tamano_bytes,
        a.creado_en,
        a.actualizado_en
    FROM archivo_sesion a
    WHERE a.sesion_id = p_sesion_id
    ORDER BY a.creado_en DESC, a.id DESC;
END;
$$;

CREATE OR REPLACE FUNCTION fn_archivo_sesion_obtener(p_id BIGINT, p_sesion_id BIGINT)
RETURNS TABLE (
    id             BIGINT,
    sesion_id      BIGINT,
    tipo           VARCHAR,
    titulo         VARCHAR,
    descripcion    TEXT,
    origen         VARCHAR,
    url_archivo    TEXT,
    nombre_archivo VARCHAR,
    mime_type      VARCHAR,
    tamano_bytes   BIGINT,
    creado_en      TIMESTAMPTZ,
    actualizado_en TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    RETURN QUERY
    SELECT
        a.id,
        a.sesion_id,
        a.tipo,
        a.titulo,
        a.descripcion,
        a.origen,
        a.url_archivo,
        a.nombre_archivo,
        a.mime_type,
        a.tamano_bytes,
        a.creado_en,
        a.actualizado_en
    FROM archivo_sesion a
    WHERE a.id = p_id AND a.sesion_id = p_sesion_id;
END;
$$;

CREATE OR REPLACE FUNCTION fn_archivo_sesion_crear(
    p_sesion_id      BIGINT,
    p_tipo           VARCHAR,
    p_titulo         VARCHAR,
    p_descripcion    TEXT,
    p_origen         VARCHAR,
    p_url_archivo    TEXT,
    p_nombre_archivo VARCHAR,
    p_mime_type      VARCHAR,
    p_tamano_bytes   BIGINT
)
RETURNS BIGINT
LANGUAGE plpgsql
AS $$
DECLARE
    v_estado VARCHAR(20);
    v_id     BIGINT;
BEGIN
    SELECT estado INTO v_estado FROM sesion WHERE id = p_sesion_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Sesion no encontrada' USING ERRCODE = 'P0002';
    END IF;

    IF v_estado IN ('VALIDADA', 'CANCELADA') THEN
        RAISE EXCEPTION 'No se pueden agregar materiales a un taller cerrado o cancelado' USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO archivo_sesion (
        sesion_id, tipo, titulo, descripcion, origen,
        url_archivo, nombre_archivo, mime_type, tamano_bytes
    )
    VALUES (
        p_sesion_id, p_tipo, COALESCE(TRIM(p_titulo), ''), NULLIF(TRIM(COALESCE(p_descripcion, '')), ''),
        p_origen, p_url_archivo, p_nombre_archivo, p_mime_type, p_tamano_bytes
    )
    RETURNING id INTO v_id;

    RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION fn_archivo_sesion_actualizar(
    p_id          BIGINT,
    p_sesion_id   BIGINT,
    p_tipo        VARCHAR,
    p_titulo      VARCHAR,
    p_descripcion TEXT,
    p_url_archivo TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_estado VARCHAR(20);
    v_origen VARCHAR(10);
BEGIN
    SELECT estado INTO v_estado FROM sesion WHERE id = p_sesion_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Sesion no encontrada' USING ERRCODE = 'P0002';
    END IF;

    IF v_estado IN ('VALIDADA', 'CANCELADA') THEN
        RAISE EXCEPTION 'No se pueden editar materiales de un taller cerrado o cancelado' USING ERRCODE = 'P0001';
    END IF;

    SELECT origen INTO v_origen FROM archivo_sesion WHERE id = p_id AND sesion_id = p_sesion_id;
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    UPDATE archivo_sesion
    SET tipo = p_tipo,
        titulo = COALESCE(NULLIF(TRIM(p_titulo), ''), titulo),
        descripcion = NULLIF(TRIM(COALESCE(p_descripcion, '')), ''),
        url_archivo = CASE
            WHEN v_origen = 'ENLACE' AND NULLIF(TRIM(COALESCE(p_url_archivo, '')), '') IS NOT NULL
                THEN TRIM(p_url_archivo)
            ELSE url_archivo
        END,
        actualizado_en = NOW()
    WHERE id = p_id AND sesion_id = p_sesion_id;

    RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION fn_archivo_sesion_eliminar(p_id BIGINT, p_sesion_id BIGINT)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_estado VARCHAR(20);
BEGIN
    SELECT estado INTO v_estado FROM sesion WHERE id = p_sesion_id;
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    IF v_estado IN ('VALIDADA', 'CANCELADA') THEN
        RAISE EXCEPTION 'No se pueden retirar materiales de un taller cerrado o cancelado' USING ERRCODE = 'P0001';
    END IF;

    DELETE FROM archivo_sesion WHERE id = p_id AND sesion_id = p_sesion_id;
    RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION fn_archivo_sesion_listar_por_persona(p_persona_id BIGINT)
RETURNS TABLE (
    id                  BIGINT,
    sesion_id           BIGINT,
    sesion_titulo       VARCHAR,
    organizacion_nombre VARCHAR,
    fecha_inicio        TIMESTAMPTZ,
    tipo                VARCHAR,
    titulo              VARCHAR,
    descripcion         TEXT,
    origen              VARCHAR,
    url_archivo         TEXT,
    nombre_archivo      VARCHAR,
    mime_type           VARCHAR,
    tamano_bytes        BIGINT,
    creado_en           TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    RETURN QUERY
    WITH sesiones_persona AS (
        SELECT i.sesion_id FROM inscripcion i WHERE i.persona_id = p_persona_id
        UNION
        SELECT a.sesion_id FROM asistencia a WHERE a.persona_id = p_persona_id
    )
    SELECT
        ar.id,
        s.id,
        s.titulo,
        COALESCE(o.nombre, 'Virtual'),
        s.fecha_inicio,
        ar.tipo,
        ar.titulo,
        ar.descripcion,
        ar.origen,
        ar.url_archivo,
        ar.nombre_archivo,
        ar.mime_type,
        ar.tamano_bytes,
        ar.creado_en
    FROM sesiones_persona sp
    JOIN sesion s ON s.id = sp.sesion_id
    LEFT JOIN organizacion o ON o.id = s.organizacion_id
    JOIN archivo_sesion ar ON ar.sesion_id = s.id
    WHERE ar.tipo = 'MATERIAL_DIDACTICO'
    ORDER BY s.fecha_inicio DESC, ar.creado_en DESC;
END;
$$;
