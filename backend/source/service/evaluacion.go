package service

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"math"
	"time"

	"github.com/F4nk1/educca/backend/source/model"
)

func (s *service) GetEvaluacionBySesion(ctx context.Context, sesionId, personaId int64, includeCorrect bool) (*model.Evaluacion, error) {
	var e model.Evaluacion
	var instr sql.NullString
	var desde, hasta sql.NullTime

	err := s.conn.Db.QueryRowContext(
		ctx,
		`SELECT id, sesion_id, titulo, instrucciones, nota_minima, max_intentos,
		        habilitada_desde, habilitada_hasta, activa, creado_en, actualizado_en
		 FROM evaluacion
		 WHERE sesion_id = $1`,
		sesionId,
	).Scan(
		&e.Id, &e.SesionId, &e.Titulo, &instr, &e.NotaMinima, &e.MaxIntentos,
		&desde, &hasta, &e.Activa, &e.CreadoEn, &e.ActualizadoEn,
	)
	if err == sql.ErrNoRows {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, classifyError(err, false)
	}
	if instr.Valid {
		v := instr.String
		e.Instrucciones = &v
	}
	if desde.Valid {
		v := desde.Time
		e.HabilitadaDesde = &v
	}
	if hasta.Valid {
		v := hasta.Time
		e.HabilitadaHasta = &v
	}

	// Load questions
	pregRows, err := s.conn.Db.QueryContext(
		ctx,
		`SELECT id, evaluacion_id, enunciado, puntaje, orden
		 FROM evaluacion_pregunta
		 WHERE evaluacion_id = $1
		 ORDER BY orden ASC, id ASC`,
		e.Id,
	)
	if err != nil {
		return nil, classifyError(err, false)
	}
	defer pregRows.Close()

	var preguntas []model.EvaluacionPregunta
	pregIdx := map[int64]int{}
	for pregRows.Next() {
		var p model.EvaluacionPregunta
		if err := pregRows.Scan(&p.Id, &p.EvaluacionId, &p.Enunciado, &p.Puntaje, &p.Orden); err != nil {
			return nil, classifyError(err, false)
		}
		p.Opciones = []model.EvaluacionOpcion{}
		pregIdx[p.Id] = len(preguntas)
		preguntas = append(preguntas, p)
	}
	if err := pregRows.Err(); err != nil {
		return nil, classifyError(err, false)
	}

	// Load options
	optRows, err := s.conn.Db.QueryContext(
		ctx,
		`SELECT o.id, o.pregunta_id, o.texto, o.es_correcta
		 FROM evaluacion_opcion o
		 JOIN evaluacion_pregunta p ON p.id = o.pregunta_id
		 WHERE p.evaluacion_id = $1
		 ORDER BY o.id ASC`,
		e.Id,
	)
	if err != nil {
		return nil, classifyError(err, false)
	}
	defer optRows.Close()

	for optRows.Next() {
		var o model.EvaluacionOpcion
		var isCorrect bool
		if err := optRows.Scan(&o.Id, &o.PreguntaId, &o.Texto, &isCorrect); err != nil {
			return nil, classifyError(err, false)
		}
		if includeCorrect {
			c := isCorrect
			o.EsCorrecta = &c
		}
		if idx, ok := pregIdx[o.PreguntaId]; ok {
			preguntas[idx].Opciones = append(preguntas[idx].Opciones, o)
		}
	}
	if err := optRows.Err(); err != nil {
		return nil, classifyError(err, false)
	}
	e.Preguntas = preguntas

	// Participant attempt history & eligibility
	if personaId > 0 {
		intentos, err := s.listIntentosByEvalAndPersona(ctx, e.Id, personaId)
		if err != nil {
			return nil, err
		}
		e.MisIntentos = intentos
		e.IntentosUsados = len(intentos)
		rem := int(e.MaxIntentos) - e.IntentosUsados
		if rem < 0 {
			rem = 0
		}
		e.IntentosRestantes = rem

		var best float64
		for i, it := range intentos {
			if i == 0 || it.Calificacion > best {
				best = it.Calificacion
			}
			if it.Aprobado {
				e.Aprobado = true
			}
		}
		if len(intentos) > 0 {
			e.MejorNota = &best
		}

		e.PuedeRendir, e.MotivoNoDisponible = s.checkEvaluacionEligibility(ctx, &e, personaId)
	}

	return &e, nil
}

func (s *service) checkEvaluacionEligibility(ctx context.Context, e *model.Evaluacion, personaId int64) (bool, string) {
	if !e.Activa {
		return false, "Esta evaluación no está habilitada en este momento"
	}
	now := time.Now()
	if e.HabilitadaDesde != nil && now.Before(*e.HabilitadaDesde) {
		return false, "La evaluación aún no ha iniciado"
	}
	if e.HabilitadaHasta != nil && now.After(*e.HabilitadaHasta) {
		return false, "El plazo para rendir esta evaluación ya finalizó"
	}

	var hasAttendance bool
	err := s.conn.Db.QueryRowContext(
		ctx,
		`SELECT EXISTS(SELECT 1 FROM asistencia WHERE sesion_id = $1 AND persona_id = $2)`,
		e.SesionId, personaId,
	).Scan(&hasAttendance)
	if err != nil || !hasAttendance {
		return false, "Necesitas registrar tu asistencia en el taller para rendir esta evaluación"
	}

	if e.IntentosUsados >= int(e.MaxIntentos) {
		return false, "Ya utilizaste todos los intentos permitidos"
	}
	return true, ""
}

func (s *service) listIntentosByEvalAndPersona(ctx context.Context, evalId, personaId int64) ([]model.EvaluacionIntento, error) {
	return queryRows(
		ctx,
		s.conn.Db,
		`SELECT id, evaluacion_id, persona_id, numero_intento,
		        puntaje_obtenido, puntaje_total, calificacion, aprobado, enviado_en
		 FROM evaluacion_intento
		 WHERE evaluacion_id = $1 AND persona_id = $2
		 ORDER BY numero_intento DESC`,
		func(rows *sql.Rows) (model.EvaluacionIntento, error) {
			var it model.EvaluacionIntento
			err := rows.Scan(
				&it.Id, &it.EvaluacionId, &it.PersonaId, &it.NumeroIntento,
				&it.PuntajeObtenido, &it.PuntajeTotal, &it.Calificacion, &it.Aprobado, &it.EnviadoEn,
			)
			return it, err
		},
		evalId, personaId,
	)
}

func (s *service) UpsertEvaluacion(ctx context.Context, sesionId int64, req *model.EvaluacionUpsertRequest) (int64, error) {
	tx, err := s.conn.Db.BeginTx(ctx, nil)
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback() }()

	var exists bool
	if err := tx.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM sesion WHERE id = $1)`, sesionId).Scan(&exists); err != nil {
		return 0, classifyError(err, false)
	}
	if !exists {
		return 0, ErrNotFound
	}

	var evalId int64
	err = tx.QueryRowContext(
		ctx,
		`INSERT INTO evaluacion (sesion_id, titulo, instrucciones, nota_minima, max_intentos, habilitada_desde, habilitada_hasta, activa)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		 ON CONFLICT (sesion_id) DO UPDATE SET
		     titulo           = EXCLUDED.titulo,
		     instrucciones    = EXCLUDED.instrucciones,
		     nota_minima      = EXCLUDED.nota_minima,
		     max_intentos     = EXCLUDED.max_intentos,
		     habilitada_desde = EXCLUDED.habilitada_desde,
		     habilitada_hasta = EXCLUDED.habilitada_hasta,
		     activa           = EXCLUDED.activa,
		     actualizado_en   = NOW()
		 RETURNING id`,
		sesionId, req.Titulo, req.Instrucciones, req.NotaMinima, req.MaxIntentos,
		req.HabilitadaDesde, req.HabilitadaHasta, req.Activa,
	).Scan(&evalId)
	if err != nil {
		return 0, classifyError(err, false)
	}

	// Replace questions cleanly (only when no attempts exist yet; otherwise block structural rewrite)
	var attemptCount int
	if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM evaluacion_intento WHERE evaluacion_id = $1`, evalId).Scan(&attemptCount); err != nil {
		return 0, classifyError(err, false)
	}
	if attemptCount == 0 {
		if _, err := tx.ExecContext(ctx, `DELETE FROM evaluacion_pregunta WHERE evaluacion_id = $1`, evalId); err != nil {
			return 0, classifyError(err, false)
		}
		for i, q := range req.Preguntas {
			var qId int64
			puntaje := q.Puntaje
			if puntaje <= 0 {
				puntaje = 1.0
			}
			if err := tx.QueryRowContext(
				ctx,
				`INSERT INTO evaluacion_pregunta (evaluacion_id, enunciado, puntaje, orden) VALUES ($1, $2, $3, $4) RETURNING id`,
				evalId, q.Enunciado, puntaje, i+1,
			).Scan(&qId); err != nil {
				return 0, classifyError(err, false)
			}
			for _, opt := range q.Opciones {
				if _, err := tx.ExecContext(
					ctx,
					`INSERT INTO evaluacion_opcion (pregunta_id, texto, es_correcta) VALUES ($1, $2, $3)`,
					qId, opt.Texto, opt.EsCorrecta,
				); err != nil {
					return 0, classifyError(err, false)
				}
			}
		}
	}

	if err := tx.Commit(); err != nil {
		return 0, err
	}
	return evalId, nil
}

func (s *service) SubmitEvaluacionIntento(ctx context.Context, sesionId, personaId int64, req *model.EvaluacionSubmitRequest) (*model.EvaluacionSubmitResult, error) {
	tx, err := s.conn.Db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	var evalId int64
	var notaMinima float64
	var maxIntentos int16
	var desde, hasta sql.NullTime
	var activa bool

	err = tx.QueryRowContext(
		ctx,
		`SELECT id, nota_minima, max_intentos, habilitada_desde, habilitada_hasta, activa
		 FROM evaluacion WHERE sesion_id = $1`,
		sesionId,
	).Scan(&evalId, &notaMinima, &maxIntentos, &desde, &hasta, &activa)
	if err == sql.ErrNoRows {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, classifyError(err, false)
	}

	if !activa {
		return nil, fmt.Errorf("%w: esta evaluación no está habilitada en este momento", ErrUnprocessable)
	}
	now := time.Now()
	if desde.Valid && now.Before(desde.Time) {
		return nil, fmt.Errorf("%w: la evaluación aún no ha iniciado", ErrUnprocessable)
	}
	if hasta.Valid && now.After(hasta.Time) {
		return nil, fmt.Errorf("%w: el plazo para rendir esta evaluación ya finalizó", ErrUnprocessable)
	}

	var hasAttendance bool
	if err := tx.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM asistencia WHERE sesion_id = $1 AND persona_id = $2)`, sesionId, personaId).Scan(&hasAttendance); err != nil {
		return nil, classifyError(err, false)
	}
	if !hasAttendance {
		return nil, fmt.Errorf("%w: necesitas registrar tu asistencia en el taller para rendir esta evaluación", ErrUnprocessable)
	}

	var usedAttempts int
	if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM evaluacion_intento WHERE evaluacion_id = $1 AND persona_id = $2`, evalId, personaId).Scan(&usedAttempts); err != nil {
		return nil, classifyError(err, false)
	}
	if usedAttempts >= int(maxIntentos) {
		return nil, fmt.Errorf("%w: ya utilizaste todos los intentos permitidos", ErrUnprocessable)
	}

	// Build answer map
	answerByQuestion := make(map[int64]int64, len(req.Respuestas))
	for _, r := range req.Respuestas {
		answerByQuestion[r.PreguntaId] = r.OpcionId
	}

	// Load questions & correct options from DB
	rows, err := tx.QueryContext(
		ctx,
		`SELECT p.id, p.puntaje, o.id, o.es_correcta
		 FROM evaluacion_pregunta p
		 JOIN evaluacion_opcion o ON o.pregunta_id = p.id
		 WHERE p.evaluacion_id = $1`,
		evalId,
	)
	if err != nil {
		return nil, classifyError(err, false)
	}

	type qInfo struct {
		puntaje  float64
		optValid map[int64]bool
	}
	questions := map[int64]*qInfo{}
	for rows.Next() {
		var qId, oId int64
		var puntaje float64
		var correct bool
		if err := rows.Scan(&qId, &puntaje, &oId, &correct); err != nil {
			rows.Close()
			return nil, classifyError(err, false)
		}
		info, ok := questions[qId]
		if !ok {
			info = &qInfo{puntaje: puntaje, optValid: map[int64]bool{}}
			questions[qId] = info
		}
		info.optValid[oId] = correct
	}
	rows.Close()

	if len(questions) == 0 {
		return nil, errors.New("evaluacion sin preguntas")
	}

	var totalScore, earnedScore float64
	type gradedAns struct {
		preguntaId int64
		opcionId   *int64
		correct    bool
	}
	graded := make([]gradedAns, 0, len(questions))

	for qId, info := range questions {
		totalScore += info.puntaje
		optId, chosen := answerByQuestion[qId]
		isCorrect := false
		var optPtr *int64
		if chosen {
			if c, valid := info.optValid[optId]; valid {
				v := optId
				optPtr = &v
				isCorrect = c
			}
		}
		if isCorrect {
			earnedScore += info.puntaje
		}
		graded = append(graded, gradedAns{preguntaId: qId, opcionId: optPtr, correct: isCorrect})
	}

	calificacion := 0.0
	if totalScore > 0 {
		calificacion = math.Round((earnedScore/totalScore)*20.0*100) / 100
	}
	aprobado := calificacion >= notaMinima
	numeroIntento := int16(usedAttempts + 1)

	var intento model.EvaluacionIntento
	err = tx.QueryRowContext(
		ctx,
		`INSERT INTO evaluacion_intento (evaluacion_id, persona_id, numero_intento, puntaje_obtenido, puntaje_total, calificacion, aprobado)
		 VALUES ($1, $2, $3, $4, $5, $6, $7)
		 RETURNING id, evaluacion_id, persona_id, numero_intento, puntaje_obtenido, puntaje_total, calificacion, aprobado, enviado_en`,
		evalId, personaId, numeroIntento, earnedScore, totalScore, calificacion, aprobado,
	).Scan(
		&intento.Id, &intento.EvaluacionId, &intento.PersonaId, &intento.NumeroIntento,
		&intento.PuntajeObtenido, &intento.PuntajeTotal, &intento.Calificacion, &intento.Aprobado, &intento.EnviadoEn,
	)
	if err != nil {
		return nil, classifyError(err, false)
	}

	for _, g := range graded {
		if _, err := tx.ExecContext(
			ctx,
			`INSERT INTO evaluacion_respuesta (intento_id, pregunta_id, opcion_id, es_correcta) VALUES ($1, $2, $3, $4)`,
			intento.Id, g.preguntaId, g.opcionId, g.correct,
		); err != nil {
			return nil, classifyError(err, false)
		}
	}

	// Sync best score directly into asistencia.calificacion so RF-09 Certificates unlock automatically!
	var bestScore float64
	err = tx.QueryRowContext(
		ctx,
		`UPDATE asistencia
		 SET calificacion = GREATEST(COALESCE(calificacion, 0), $3)
		 WHERE sesion_id = $1 AND persona_id = $2
		 RETURNING calificacion`,
		sesionId, personaId, calificacion,
	).Scan(&bestScore)
	if err != nil {
		return nil, classifyError(err, false)
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	remaining := int(maxIntentos) - int(numeroIntento)
	if remaining < 0 {
		remaining = 0
	}

	return &model.EvaluacionSubmitResult{
		Intento:           intento,
		IntentosRestantes: remaining,
		MejorNota:         bestScore,
		NotaMinima:        notaMinima,
	}, nil
}

func (s *service) ListResultadosEvaluacion(ctx context.Context, sesionId int64) ([]model.EvaluacionIntento, error) {
	return queryRows(
		ctx,
		s.conn.Db,
		`SELECT i.id, i.evaluacion_id, i.persona_id,
		        TRIM(p.nombres || ' ' || p.apellidos) AS participante_nombre,
		        p.dni AS participante_dni,
		        i.numero_intento, i.puntaje_obtenido, i.puntaje_total,
		        i.calificacion, i.aprobado, i.enviado_en
		 FROM evaluacion_intento i
		 JOIN evaluacion e ON e.id = i.evaluacion_id
		 JOIN persona p ON p.id = i.persona_id
		 WHERE e.sesion_id = $1
		 ORDER BY i.enviado_en DESC`,
		func(rows *sql.Rows) (model.EvaluacionIntento, error) {
			var it model.EvaluacionIntento
			err := rows.Scan(
				&it.Id, &it.EvaluacionId, &it.PersonaId,
				&it.ParticipanteNombre, &it.ParticipanteDni,
				&it.NumeroIntento, &it.PuntajeObtenido, &it.PuntajeTotal,
				&it.Calificacion, &it.Aprobado, &it.EnviadoEn,
			)
			return it, err
		},
		sesionId,
	)
}

func (s *service) ListMisEvaluaciones(ctx context.Context, personaId int64) ([]model.MiEvaluacionItem, error) {
	items, err := queryRows(
		ctx,
		s.conn.Db,
		`WITH sesiones_persona AS (
			SELECT i.sesion_id FROM inscripcion i WHERE i.persona_id = $1
			UNION
			SELECT a.sesion_id FROM asistencia a WHERE a.persona_id = $1
		)
		SELECT e.id, s.id, s.titulo, COALESCE(o.nombre, 'Virtual'), s.fecha_inicio,
		       e.titulo, e.nota_minima, e.max_intentos,
		       COALESCE(att.intentos_usados, 0),
		       att.mejor_nota,
		       COALESCE(att.aprobado, FALSE),
		       e.habilitada_desde, e.habilitada_hasta, e.activa,
		       (a.persona_id IS NOT NULL) AS tiene_asistencia
		FROM sesiones_persona sp
		JOIN sesion s ON s.id = sp.sesion_id
		JOIN evaluacion e ON e.sesion_id = s.id
		LEFT JOIN organizacion o ON o.id = s.organizacion_id
		LEFT JOIN asistencia a ON a.sesion_id = s.id AND a.persona_id = $1
		LEFT JOIN (
			SELECT evaluacion_id,
			       COUNT(*)::int AS intentos_usados,
			       MAX(calificacion) AS mejor_nota,
			       BOOL_OR(aprobado) AS aprobado
			FROM evaluacion_intento
			WHERE persona_id = $1
			GROUP BY evaluacion_id
		) att ON att.evaluacion_id = e.id
		ORDER BY s.fecha_inicio DESC`,
		func(rows *sql.Rows) (model.MiEvaluacionItem, error) {
			var it model.MiEvaluacionItem
			var best sql.NullFloat64
			var desde, hasta sql.NullTime
			var hasAtt bool

			err := rows.Scan(
				&it.EvaluacionId, &it.SesionId, &it.SesionTitulo, &it.OrganizacionNombre, &it.FechaInicio,
				&it.Titulo, &it.NotaMinima, &it.MaxIntentos, &it.IntentosUsados,
				&best, &it.Aprobado, &desde, &hasta, &it.Activa, &hasAtt,
			)
			if err != nil {
				return it, err
			}
			if best.Valid {
				v := best.Float64
				it.MejorNota = &v
			}
			if desde.Valid {
				v := desde.Time
				it.HabilitadaDesde = &v
			}
			if hasta.Valid {
				v := hasta.Time
				it.HabilitadaHasta = &v
			}
			rem := int(it.MaxIntentos) - it.IntentosUsados
			if rem < 0 {
				rem = 0
			}
			it.IntentosRestantes = rem

			now := time.Now()
			switch {
			case !it.Activa:
				it.MotivoNoDisponible = "Esta evaluación aún no está habilitada"
			case it.HabilitadaDesde != nil && now.Before(*it.HabilitadaDesde):
				it.MotivoNoDisponible = "La evaluación aún no ha iniciado"
			case it.HabilitadaHasta != nil && now.After(*it.HabilitadaHasta):
				it.MotivoNoDisponible = "El plazo para rendir esta evaluación ya finalizó"
			case !hasAtt:
				it.MotivoNoDisponible = "Registra tu asistencia en el taller para rendirla"
			case it.IntentosUsados >= int(it.MaxIntentos):
				it.MotivoNoDisponible = "Ya utilizaste todos los intentos permitidos"
			default:
				it.PuedeRendir = true
			}
			return it, nil
		},
		personaId,
	)
	if err != nil {
		return nil, err
	}
	return items, nil
}
