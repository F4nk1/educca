package service

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"fmt"
	"strings"
	"time"

	"github.com/F4nk1/educca/backend/source/model"
)

func generateCertCode() (string, error) {
	b := make([]byte, 5)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return fmt.Sprintf("EDU-%d-%s", time.Now().Year(), strings.ToUpper(hex.EncodeToString(b))), nil
}

func (s *service) EmitirCertificado(ctx context.Context, sesionId, personaId int64, notaMinima float64) (*model.CertificadoDetalle, error) {
	codigo, err := generateCertCode()
	if err != nil {
		return nil, err
	}

	var c model.CertificadoDetalle
	var motivo sql.NullString
	err = s.conn.Db.QueryRowContext(
		ctx,
		`SELECT id, sesion_id, persona_id, codigo_verificacion, calificacion_final,
		        emitido_en, estado, motivo_revocacion, nombres, apellidos,
		        sesion_titulo, eje_tematico, modalidad, organizacion_nombre,
		        fecha_inicio, duracion_minutos
		 FROM fn_certificado_emitir($1, $2, $3, $4)`,
		sesionId, personaId, notaMinima, codigo,
	).Scan(
		&c.Id, &c.SesionId, &c.PersonaId, &c.CodigoVerificacion, &c.CalificacionFinal,
		&c.EmitidoEn, &c.Estado, &motivo, &c.Nombres, &c.Apellidos,
		&c.SesionTitulo, &c.EjeTematico, &c.Modalidad, &c.OrganizacionNombre,
		&c.FechaInicio, &c.DuracionMinutos,
	)
	if err != nil {
		return nil, classifyError(err, false)
	}
	if motivo.Valid {
		v := motivo.String
		c.MotivoRevocacion = &v
	}
	return &c, nil
}

func (s *service) ListMisCertificados(ctx context.Context, personaId int64, notaMinima float64) ([]model.MiCertificado, error) {
	return queryRows(
		ctx,
		s.conn.Db,
		`SELECT sesion_id, sesion_titulo, eje_tematico, modalidad, organizacion_nombre,
		        fecha_inicio, duracion_minutos, sesion_estado, tiene_asistencia,
		        calificacion, nota_minima, habilitado, motivo_no_habilitado,
		        certificado_id, codigo_verificacion, certificado_estado, emitido_en
		 FROM fn_certificado_listar_por_persona($1, $2)`,
		func(rows *sql.Rows) (model.MiCertificado, error) {
			var item model.MiCertificado
			var calif sql.NullFloat64
			var certId sql.NullInt64
			var codigo sql.NullString
			var estado sql.NullString
			var emitido sql.NullTime

			err := rows.Scan(
				&item.SesionId, &item.SesionTitulo, &item.EjeTematico, &item.Modalidad,
				&item.OrganizacionNombre, &item.FechaInicio, &item.DuracionMinutos,
				&item.SesionEstado, &item.TieneAsistencia, &calif, &item.NotaMinima,
				&item.Habilitado, &item.MotivoNoHabilitado, &certId, &codigo, &estado, &emitido,
			)
			if err != nil {
				return item, err
			}
			if calif.Valid {
				v := calif.Float64
				item.Calificacion = &v
			}
			if certId.Valid {
				v := certId.Int64
				item.CertificadoId = &v
			}
			if codigo.Valid {
				v := codigo.String
				item.CodigoVerificacion = &v
			}
			if estado.Valid {
				v := estado.String
				item.CertificadoEstado = &v
			}
			if emitido.Valid {
				v := emitido.Time
				item.EmitidoEn = &v
			}
			return item, nil
		},
		personaId, notaMinima,
	)
}

func (s *service) VerificarCertificado(ctx context.Context, codigo string) (*model.CertificadoVerificacionPublica, error) {
	var c model.CertificadoVerificacionPublica
	var motivo sql.NullString
	err := s.conn.Db.QueryRowContext(
		ctx,
		`SELECT codigo_verificacion, estado, titular, sesion_titulo, eje_tematico,
		        modalidad, organizacion_nombre, fecha_inicio, duracion_minutos,
		        calificacion_final, emitido_en, motivo_revocacion
		 FROM fn_certificado_verificar($1)`,
		codigo,
	).Scan(
		&c.CodigoVerificacion, &c.Estado, &c.Titular, &c.SesionTitulo, &c.EjeTematico,
		&c.Modalidad, &c.OrganizacionNombre, &c.FechaInicio, &c.DuracionMinutos,
		&c.CalificacionFinal, &c.EmitidoEn, &motivo,
	)
	if err == sql.ErrNoRows {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, classifyError(err, false)
	}
	if motivo.Valid {
		v := motivo.String
		c.MotivoRevocacion = &v
	}
	return &c, nil
}

func scanCertificadoCoordinadorRow(rows *sql.Rows) (model.CertificadoCoordinadorItem, error) {
	var item model.CertificadoCoordinadorItem
	var calif sql.NullFloat64
	var certId sql.NullInt64
	var codigo sql.NullString
	var estado sql.NullString
	var emitido sql.NullTime

	err := rows.Scan(
		&item.SesionId, &item.PersonaId, &item.ParticipanteNombre, &item.ParticipanteDni,
		&item.SesionTitulo, &item.EjeTematico, &item.Modalidad, &item.OrganizacionNombre,
		&item.FechaInicio, &item.DuracionMinutos, &item.SesionEstado, &item.TieneAsistencia,
		&calif, &item.NotaMinima, &item.Habilitado, &item.MotivoNoHabilitado,
		&certId, &codigo, &estado, &emitido,
	)
	if err != nil {
		return item, err
	}
	if calif.Valid {
		v := calif.Float64
		item.Calificacion = &v
	}
	if certId.Valid {
		v := certId.Int64
		item.CertificadoId = &v
	}
	if codigo.Valid {
		v := codigo.String
		item.CodigoVerificacion = &v
	}
	if estado.Valid {
		v := estado.String
		item.CertificadoEstado = &v
	}
	if emitido.Valid {
		v := emitido.Time
		item.EmitidoEn = &v
	}
	return item, nil
}

func (s *service) ListCertificadosCoordinador(ctx context.Context, notaMinima float64) ([]model.CertificadoCoordinadorItem, error) {
	return queryRows(
		ctx,
		s.conn.Db,
		`SELECT sesion_id, persona_id, participante_nombre, participante_dni,
		        sesion_titulo, eje_tematico, modalidad, organizacion_nombre,
		        fecha_inicio, duracion_minutos, sesion_estado, tiene_asistencia,
		        calificacion, nota_minima, habilitado, motivo_no_habilitado,
		        certificado_id, codigo_verificacion, certificado_estado, emitido_en
		 FROM fn_certificado_listar_todos($1)`,
		scanCertificadoCoordinadorRow,
		notaMinima,
	)
}

func (s *service) ListCertificadosPorResponsable(ctx context.Context, responsableId int64, notaMinima float64) ([]model.CertificadoCoordinadorItem, error) {
	return queryRows(
		ctx,
		s.conn.Db,
		`SELECT sesion_id, persona_id, participante_nombre, participante_dni,
		        sesion_titulo, eje_tematico, modalidad, organizacion_nombre,
		        fecha_inicio, duracion_minutos, sesion_estado, tiene_asistencia,
		        calificacion, nota_minima, habilitado, motivo_no_habilitado,
		        certificado_id, codigo_verificacion, certificado_estado, emitido_en
		 FROM fn_certificado_listar_por_responsable($1, $2)`,
		scanCertificadoCoordinadorRow,
		responsableId, notaMinima,
	)
}

func (s *service) RevocarCertificado(ctx context.Context, id int64, motivo string) error {
	return s.execBool(ctx, true, `SELECT fn_certificado_revocar($1, $2)`, id, motivo)
}
