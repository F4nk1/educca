-- ==============================================================================
-- Datos iniciales: evaluacion (Evaluación de ejemplo lista para probar en vivo)
-- ==============================================================================

DO $$
DECLARE
    v_sesion_id BIGINT;
    v_eval_id   BIGINT;
    v_p1        BIGINT;
    v_p2        BIGINT;
    v_p3        BIGINT;
BEGIN
    SELECT id INTO v_sesion_id
    FROM sesion
    WHERE titulo = 'Segregación de Residuos Sólidos en la Fuente'
    LIMIT 1;

    IF v_sesion_id IS NULL THEN
        RETURN;
    END IF;

    IF EXISTS (SELECT 1 FROM evaluacion WHERE sesion_id = v_sesion_id) THEN
        RETURN;
    END IF;

    INSERT INTO evaluacion (sesion_id, titulo, instrucciones, nota_minima, max_intentos, activa)
    VALUES (
        v_sesion_id,
        'Evaluación de Segregación en la Fuente',
        'Responde cada pregunta eligiendo una sola opción. Se conserva tu mejor nota.',
        14.00,
        2,
        TRUE
    )
    RETURNING id INTO v_eval_id;

    INSERT INTO evaluacion_pregunta (evaluacion_id, enunciado, puntaje, orden)
    VALUES (v_eval_id, '¿Qué residuos deben ir en el contenedor marrón (orgánicos)?', 1.00, 1)
    RETURNING id INTO v_p1;

    INSERT INTO evaluacion_opcion (pregunta_id, texto, es_correcta) VALUES
        (v_p1, 'Restos de frutas, verduras y comida', TRUE),
        (v_p1, 'Botellas de plástico y latas', FALSE),
        (v_p1, 'Pilas y baterías usadas', FALSE);

    INSERT INTO evaluacion_pregunta (evaluacion_id, enunciado, puntaje, orden)
    VALUES (v_eval_id, '¿Cuál es el primer paso para facilitar el reciclaje formal?', 1.00, 2)
    RETURNING id INTO v_p2;

    INSERT INTO evaluacion_opcion (pregunta_id, texto, es_correcta) VALUES
        (v_p2, 'Mezclar todos los residuos en una sola bolsa', FALSE),
        (v_p2, 'Separar los residuos limpios y secos en el lugar donde se generan', TRUE),
        (v_p2, 'Quemar los papeles y cartones', FALSE);

    INSERT INTO evaluacion_pregunta (evaluacion_id, enunciado, puntaje, orden)
    VALUES (v_eval_id, '¿Cuál de los siguientes materiales es aprovechable para reciclaje?', 1.00, 3)
    RETURNING id INTO v_p3;

    INSERT INTO evaluacion_opcion (pregunta_id, texto, es_correcta) VALUES
        (v_p3, 'Papel limpio, cartón y botellas PET', TRUE),
        (v_p3, 'Servilletas sucias con aceite', FALSE),
        (v_p3, 'Residuos sanitarios', FALSE);
END;
$$;
