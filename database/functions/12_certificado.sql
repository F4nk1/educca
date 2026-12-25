-- ==============================================================================
-- Funciones: Certificados PDF verificables (RF-09)
-- ==============================================================================

CREATE OR REPLACE FUNCTION fn_certificado_emitir(
    p_sesion_id    BIGINT,
    p_persona_id   BIGINT,
    p_nota_minima  NUMERIC(4, 2),
    p_codigo_nuevo VARCHAR(32)
)
RETURNS TABLE (
    id                  BIGINT,
    sesion_id           BIGINT,
    persona_id          BIGINT,
    codigo_verificacion VARCHAR,
    calificacion_final  NUMERIC,
    emitido_en          TIMESTAMPTZ,
    estado              VARCHAR,
    motivo_revocacion   TEXT,
    nombres             VARCHAR,
    apellidos           VARCHAR,
    sesion_titulo       VARCHAR,
    eje_tematico        VARCHAR,
    modalidad           VARCHAR,
    organizacion_nombre VARCHAR,
    fecha_inicio        TIMESTAMPTZ,
    duracion_minutos    SMALLINT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_cert_id      BIGINT;
    v_sesion_est   VARCHAR(20);
    v_calificacion NUMERIC(4, 2);
BEGIN
    -- Idempotencia: si ya fue emitido, retornar el registro existente sin crear otro
    SELECT c.id INTO v_cert_id
    FROM certificado c
    WHERE c.sesion_id = p_sesion_id AND c.persona_id = p_persona_id;

    IF NOT FOUND THEN
        SELECT s.estado INTO v_sesion_est
        FROM sesion s
        WHERE s.id = p_sesion_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Sesion no encontrada' USING ERRCODE = 'P0002';
        END IF;

        IF v_sesion_est <> 'VALIDADA' THEN
            RAISE EXCEPTION 'El certificado solo se habilita cuando la sesion esta VALIDADA (estado actual: %)', v_sesion_est
                USING ERRCODE = 'P0001';
        END IF;

        SELECT a.calificacion INTO v_calificacion
        FROM asistencia a
        WHERE a.sesion_id = p_sesion_id AND a.persona_id = p_persona_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'El participante no registra asistencia en esta sesion'
                USING ERRCODE = 'P0001';
        END IF;

        IF v_calificacion IS NULL THEN
            RAISE EXCEPTION 'El participante aun no tiene calificacion registrada en esta sesion'
                USING ERRCODE = 'P0001';
        END IF;

        IF v_calificacion < p_nota_minima THEN
            RAISE EXCEPTION 'La calificacion obtenida (%) no alcanza la nota minima aprobatoria (%)', v_calificacion, p_nota_minima
                USING ERRCODE = 'P0001';
        END IF;

        INSERT INTO certificado (sesion_id, persona_id, codigo_verificacion, calificacion_final)
        VALUES (p_sesion_id, p_persona_id, p_codigo_nuevo, v_calificacion)
        ON CONFLICT (sesion_id, persona_id) DO NOTHING
        RETURNING certificado.id INTO v_cert_id;

        IF v_cert_id IS NULL THEN
            SELECT c.id INTO v_cert_id
            FROM certificado c
            WHERE c.sesion_id = p_sesion_id AND c.persona_id = p_persona_id;
        END IF;
    END IF;

    RETURN QUERY
    SELECT
        c.id,
        c.sesion_id,
        c.persona_id,
        c.codigo_verificacion,
        c.calificacion_final,
        c.emitido_en,
        c.estado,
        c.motivo_revocacion,
        p.nombres,
        p.apellidos,
        s.titulo,
        s.eje_tematico,
        s.modalidad,
        COALESCE(o.nombre, 'Modalidad Virtual'),
        s.fecha_inicio,
        s.duracion_minutos
    FROM certificado c
    JOIN persona p ON p.id = c.persona_id
    JOIN sesion s ON s.id = c.sesion_id
    LEFT JOIN organizacion o ON o.id = s.organizacion_id
    WHERE c.id = v_cert_id;
END;
$$;

CREATE OR REPLACE FUNCTION fn_certificado_listar_por_persona(
    p_persona_id  BIGINT,
    p_nota_minima NUMERIC(4, 2)
)
RETURNS TABLE (
    sesion_id           BIGINT,
    sesion_titulo       VARCHAR,
    eje_tematico        VARCHAR,
    modalidad           VARCHAR,
    organizacion_nombre VARCHAR,
    fecha_inicio        TIMESTAMPTZ,
    duracion_minutos    SMALLINT,
    sesion_estado       VARCHAR,
    tiene_asistencia    BOOLEAN,
    calificacion        NUMERIC,
    nota_minima         NUMERIC,
    habilitado          BOOLEAN,
    motivo_no_habilitado TEXT,
    certificado_id      BIGINT,
    codigo_verificacion VARCHAR,
    certificado_estado  VARCHAR,
    emitido_en          TIMESTAMPTZ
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
        UNION
        SELECT c.sesion_id FROM certificado c WHERE c.persona_id = p_persona_id
    )
    SELECT
        s.id,
        s.titulo,
        s.eje_tematico,
        s.modalidad,
        COALESCE(o.nombre, 'Modalidad Virtual'),
        s.fecha_inicio,
        s.duracion_minutos,
        s.estado,
        (a.persona_id IS NOT NULL) AS tiene_asistencia,
        COALESCE(c.calificacion_final, a.calificacion) AS calificacion,
        p_nota_minima AS nota_minima,
        (
            (c.id IS NOT NULL AND c.estado = 'VIGENTE')
            OR (
                c.id IS NULL
                AND s.estado = 'VALIDADA'
                AND a.persona_id IS NOT NULL
                AND a.calificacion IS NOT NULL
                AND a.calificacion >= p_nota_minima
            )
        ) AS habilitado,
        CASE
            WHEN c.id IS NOT NULL AND c.estado = 'REVOCADO' THEN 'Certificado revocado'
            WHEN c.id IS NOT NULL THEN ''
            WHEN s.estado = 'CANCELADA' THEN 'Sesion cancelada'
            WHEN s.estado <> 'VALIDADA' THEN 'Sesion pendiente de validacion por el coordinador'
            WHEN a.persona_id IS NULL THEN 'Asistencia no registrada en esta sesion'
            WHEN a.calificacion IS NULL THEN 'Evaluacion pendiente de calificacion'
            WHEN a.calificacion < p_nota_minima THEN
                'Nota por debajo del mínimo para aprobar (' || TO_CHAR(a.calificacion, 'FM90.00') || ' de 20)'
            ELSE ''
        END AS motivo_no_habilitado,
        c.id,
        c.codigo_verificacion,
        c.estado,
        c.emitido_en
    FROM sesiones_persona sp
    JOIN sesion s ON s.id = sp.sesion_id
    LEFT JOIN organizacion o ON o.id = s.organizacion_id
    LEFT JOIN asistencia a ON a.sesion_id = s.id AND a.persona_id = p_persona_id
    LEFT JOIN certificado c ON c.sesion_id = s.id AND c.persona_id = p_persona_id
    ORDER BY s.fecha_inicio DESC, s.id DESC;
END;
$$;

CREATE OR REPLACE FUNCTION fn_certificado_listar_todos(
    p_nota_minima NUMERIC(4, 2)
)
RETURNS TABLE (
    sesion_id            BIGINT,
    persona_id           BIGINT,
    participante_nombre  TEXT,
    participante_dni     VARCHAR,
    sesion_titulo        VARCHAR,
    eje_tematico         VARCHAR,
    modalidad            VARCHAR,
    organizacion_nombre  VARCHAR,
    fecha_inicio         TIMESTAMPTZ,
    duracion_minutos     SMALLINT,
    sesion_estado        VARCHAR,
    tiene_asistencia     BOOLEAN,
    calificacion         NUMERIC,
    nota_minima          NUMERIC,
    habilitado           BOOLEAN,
    motivo_no_habilitado TEXT,
    certificado_id       BIGINT,
    codigo_verificacion  VARCHAR,
    certificado_estado   VARCHAR,
    emitido_en           TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    RETURN QUERY
    WITH registros AS (
        SELECT i.sesion_id, i.persona_id FROM inscripcion i
        UNION
        SELECT a.sesion_id, a.persona_id FROM asistencia a
        UNION
        SELECT c.sesion_id, c.persona_id FROM certificado c
    )
    SELECT
        s.id,
        p.id,
        CASE
            WHEN p.anonimizado THEN 'Participante retirado'
            ELSE TRIM(p.nombres || ' ' || p.apellidos)
        END AS participante_nombre,
        p.dni,
        s.titulo,
        s.eje_tematico,
        s.modalidad,
        COALESCE(o.nombre, 'Virtual'),
        s.fecha_inicio,
        s.duracion_minutos,
        s.estado,
        (a.persona_id IS NOT NULL) AS tiene_asistencia,
        COALESCE(c.calificacion_final, a.calificacion) AS calificacion,
        p_nota_minima AS nota_minima,
        (
            (c.id IS NOT NULL AND c.estado = 'VIGENTE')
            OR (
                c.id IS NULL
                AND s.estado = 'VALIDADA'
                AND a.persona_id IS NOT NULL
                AND a.calificacion IS NOT NULL
                AND a.calificacion >= p_nota_minima
            )
        ) AS habilitado,
        CASE
            WHEN c.id IS NOT NULL AND c.estado = 'REVOCADO' THEN 'Constancia anulada'
            WHEN c.id IS NOT NULL THEN ''
            WHEN s.estado = 'CANCELADA' THEN 'Taller cancelado'
            WHEN s.estado <> 'VALIDADA' THEN 'Falta confirmar el cierre del taller'
            WHEN a.persona_id IS NULL THEN 'Sin asistencia registrada'
            WHEN a.calificacion IS NULL THEN 'Falta registrar la nota'
            WHEN a.calificacion < p_nota_minima THEN
                'Nota por debajo del mínimo (' || TO_CHAR(a.calificacion, 'FM90.00') || ' de 20)'
            ELSE ''
        END AS motivo_no_habilitado,
        c.id,
        c.codigo_verificacion,
        c.estado,
        c.emitido_en
    FROM registros r
    JOIN sesion s ON s.id = r.sesion_id
    JOIN persona p ON p.id = r.persona_id
    LEFT JOIN organizacion o ON o.id = s.organizacion_id
    LEFT JOIN asistencia a ON a.sesion_id = s.id AND a.persona_id = p.id
    LEFT JOIN certificado c ON c.sesion_id = s.id AND c.persona_id = p.id
    ORDER BY s.fecha_inicio DESC, participante_nombre ASC;
END;
$$;

CREATE OR REPLACE FUNCTION fn_certificado_listar_por_responsable(
    p_responsable_id BIGINT,
    p_nota_minima    NUMERIC(4, 2)
)
RETURNS TABLE (
    sesion_id            BIGINT,
    persona_id           BIGINT,
    participante_nombre  TEXT,
    participante_dni     VARCHAR,
    sesion_titulo        VARCHAR,
    eje_tematico         VARCHAR,
    modalidad            VARCHAR,
    organizacion_nombre  VARCHAR,
    fecha_inicio         TIMESTAMPTZ,
    duracion_minutos     SMALLINT,
    sesion_estado        VARCHAR,
    tiene_asistencia     BOOLEAN,
    calificacion         NUMERIC,
    nota_minima          NUMERIC,
    habilitado           BOOLEAN,
    motivo_no_habilitado TEXT,
    certificado_id       BIGINT,
    codigo_verificacion  VARCHAR,
    certificado_estado   VARCHAR,
    emitido_en           TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    RETURN QUERY
    SELECT t.*
    FROM fn_certificado_listar_todos(p_nota_minima) t
    JOIN sesion s ON s.id = t.sesion_id
    WHERE s.responsable_id = p_responsable_id;
END;
$$;

CREATE OR REPLACE FUNCTION fn_certificado_verificar(p_codigo VARCHAR)
RETURNS TABLE (
    codigo_verificacion VARCHAR,
    estado              VARCHAR,
    titular             TEXT,
    sesion_titulo       VARCHAR,
    eje_tematico        VARCHAR,
    modalidad           VARCHAR,
    organizacion_nombre VARCHAR,
    fecha_inicio        TIMESTAMPTZ,
    duracion_minutos    SMALLINT,
    calificacion_final  NUMERIC,
    emitido_en          TIMESTAMPTZ,
    motivo_revocacion   TEXT
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    RETURN QUERY
    SELECT
        c.codigo_verificacion,
        c.estado,
        CASE
            WHEN p.anonimizado THEN 'Titular anonimizado (LPDP)'
            ELSE TRIM(p.nombres || ' ' || p.apellidos)
        END AS titular,
        s.titulo,
        s.eje_tematico,
        s.modalidad,
        COALESCE(o.nombre, 'Modalidad Virtual'),
        s.fecha_inicio,
        s.duracion_minutos,
        c.calificacion_final,
        c.emitido_en,
        c.motivo_revocacion
    FROM certificado c
    JOIN persona p ON p.id = c.persona_id
    JOIN sesion s ON s.id = c.sesion_id
    LEFT JOIN organizacion o ON o.id = s.organizacion_id
    WHERE UPPER(c.codigo_verificacion) = UPPER(TRIM(p_codigo));
END;
$$;

CREATE OR REPLACE FUNCTION fn_certificado_revocar(p_id BIGINT, p_motivo TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE certificado
    SET estado = 'REVOCADO',
        motivo_revocacion = NULLIF(TRIM(COALESCE(p_motivo, '')), '')
    WHERE id = p_id AND estado = 'VIGENTE';

    RETURN FOUND;
END;
$$;
