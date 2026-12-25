-- ==============================================================================
-- Tablas: Evaluaciones en línea con calificación automática (RF-08)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS evaluacion (
    id               BIGSERIAL PRIMARY KEY,
    sesion_id        BIGINT NOT NULL UNIQUE REFERENCES sesion(id) ON DELETE CASCADE,
    titulo           VARCHAR(150) NOT NULL,
    instrucciones    TEXT,
    nota_minima      NUMERIC(4, 2) NOT NULL DEFAULT 14.00 CHECK (nota_minima >= 0 AND nota_minima <= 20),
    max_intentos     SMALLINT NOT NULL DEFAULT 2 CHECK (max_intentos >= 1 AND max_intentos <= 10),
    habilitada_desde TIMESTAMPTZ,
    habilitada_hasta TIMESTAMPTZ,
    activa           BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (habilitada_desde IS NULL OR habilitada_hasta IS NULL OR habilitada_hasta > habilitada_desde)
);

CREATE TABLE IF NOT EXISTS evaluacion_pregunta (
    id            BIGSERIAL PRIMARY KEY,
    evaluacion_id BIGINT NOT NULL REFERENCES evaluacion(id) ON DELETE CASCADE,
    enunciado     TEXT NOT NULL,
    puntaje       NUMERIC(5, 2) NOT NULL DEFAULT 1.00 CHECK (puntaje > 0),
    orden         SMALLINT NOT NULL DEFAULT 1 CHECK (orden >= 1)
);

CREATE INDEX IF NOT EXISTS idx_evaluacion_pregunta_eval_id ON evaluacion_pregunta(evaluacion_id);

CREATE TABLE IF NOT EXISTS evaluacion_opcion (
    id          BIGSERIAL PRIMARY KEY,
    pregunta_id BIGINT NOT NULL REFERENCES evaluacion_pregunta(id) ON DELETE CASCADE,
    texto       VARCHAR(300) NOT NULL,
    es_correcta BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_evaluacion_opcion_pregunta_id ON evaluacion_opcion(pregunta_id);

CREATE TABLE IF NOT EXISTS evaluacion_intento (
    id               BIGSERIAL PRIMARY KEY,
    evaluacion_id    BIGINT NOT NULL REFERENCES evaluacion(id) ON DELETE CASCADE,
    persona_id       BIGINT NOT NULL REFERENCES persona(id) ON DELETE RESTRICT,
    numero_intento   SMALLINT NOT NULL CHECK (numero_intento >= 1),
    puntaje_obtenido NUMERIC(6, 2) NOT NULL CHECK (puntaje_obtenido >= 0),
    puntaje_total    NUMERIC(6, 2) NOT NULL CHECK (puntaje_total > 0),
    calificacion     NUMERIC(4, 2) NOT NULL CHECK (calificacion >= 0 AND calificacion <= 20),
    aprobado         BOOLEAN NOT NULL,
    enviado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (evaluacion_id, persona_id, numero_intento)
);

CREATE INDEX IF NOT EXISTS idx_evaluacion_intento_eval_persona ON evaluacion_intento(evaluacion_id, persona_id);

CREATE TABLE IF NOT EXISTS evaluacion_respuesta (
    intento_id  BIGINT NOT NULL REFERENCES evaluacion_intento(id) ON DELETE CASCADE,
    pregunta_id BIGINT NOT NULL REFERENCES evaluacion_pregunta(id) ON DELETE CASCADE,
    opcion_id   BIGINT REFERENCES evaluacion_opcion(id) ON DELETE SET NULL,
    es_correcta BOOLEAN NOT NULL,
    PRIMARY KEY (intento_id, pregunta_id)
);
