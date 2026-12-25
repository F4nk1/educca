-- ==============================================================================
-- Tabla: certificado
-- Descripción: Registro inmutable de certificados emitidos por sesión y persona
-- ==============================================================================

CREATE TABLE IF NOT EXISTS certificado (
    id                  BIGSERIAL PRIMARY KEY,
    sesion_id           BIGINT NOT NULL REFERENCES sesion(id) ON DELETE RESTRICT,
    persona_id          BIGINT NOT NULL REFERENCES persona(id) ON DELETE RESTRICT,
    codigo_verificacion VARCHAR(32) NOT NULL UNIQUE,
    calificacion_final  NUMERIC(4, 2) NOT NULL CHECK (calificacion_final >= 0 AND calificacion_final <= 20),
    emitido_en          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    estado              VARCHAR(15) NOT NULL DEFAULT 'VIGENTE' CHECK (estado IN (
                            'VIGENTE', 'REVOCADO'
                        )),
    motivo_revocacion   TEXT,
    UNIQUE (sesion_id, persona_id)
);

CREATE INDEX IF NOT EXISTS idx_certificado_persona_id ON certificado(persona_id);
CREATE INDEX IF NOT EXISTS idx_certificado_codigo ON certificado(codigo_verificacion);

-- Trigger de inmutabilidad: impide DELETE y protege campos clave contra UPDATE
CREATE OR REPLACE FUNCTION fn_certificado_inmutable()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'Los certificados son inmutables y no pueden eliminarse; utilice revocacion'
            USING ERRCODE = 'P0001';
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NEW.id IS DISTINCT FROM OLD.id
           OR NEW.sesion_id IS DISTINCT FROM OLD.sesion_id
           OR NEW.persona_id IS DISTINCT FROM OLD.persona_id
           OR NEW.codigo_verificacion IS DISTINCT FROM OLD.codigo_verificacion
           OR NEW.calificacion_final IS DISTINCT FROM OLD.calificacion_final
           OR NEW.emitido_en IS DISTINCT FROM OLD.emitido_en THEN
            RAISE EXCEPTION 'No se pueden modificar los datos inmutables del certificado'
                USING ERRCODE = 'P0001';
        END IF;

        IF OLD.estado = 'REVOCADO' AND NEW.estado = 'VIGENTE' THEN
            RAISE EXCEPTION 'Un certificado revocado no puede reactivarse'
                USING ERRCODE = 'P0001';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_certificado_inmutable ON certificado;
CREATE TRIGGER trg_certificado_inmutable
BEFORE UPDATE OR DELETE ON certificado
FOR EACH ROW
EXECUTE FUNCTION fn_certificado_inmutable();
