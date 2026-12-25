package service

import (
	"context"
	"database/sql"

	"github.com/F4nk1/educca/backend/source/model"
)

func scanArchivoSesion(rows *sql.Rows) (model.ArchivoSesion, error) {
	var a model.ArchivoSesion
	var desc, nombre, mime sql.NullString
	var tamano sql.NullInt64

	err := rows.Scan(
		&a.Id, &a.SesionId, &a.Tipo, &a.Titulo, &desc,
		&a.Origen, &a.UrlArchivo, &nombre, &mime, &tamano,
		&a.CreadoEn, &a.ActualizadoEn,
	)
	if err != nil {
		return a, err
	}
	if desc.Valid {
		v := desc.String
		a.Descripcion = &v
	}
	if nombre.Valid {
		v := nombre.String
		a.NombreArchivo = &v
	}
	if mime.Valid {
		v := mime.String
		a.MimeType = &v
	}
	if tamano.Valid {
		v := tamano.Int64
		a.TamanoBytes = &v
	}
	return a, nil
}

func (s *service) ListArchivosSesion(ctx context.Context, sesionId int64) ([]model.ArchivoSesion, error) {
	return queryRows(
		ctx,
		s.conn.Db,
		`SELECT id, sesion_id, tipo, titulo, descripcion, origen, url_archivo,
		        nombre_archivo, mime_type, tamano_bytes, creado_en, actualizado_en
		 FROM fn_archivo_sesion_listar($1)`,
		scanArchivoSesion,
		sesionId,
	)
}

func (s *service) GetArchivoSesion(ctx context.Context, id, sesionId int64) (*model.ArchivoSesion, error) {
	var a model.ArchivoSesion
	var desc, nombre, mime sql.NullString
	var tamano sql.NullInt64

	err := s.conn.Db.QueryRowContext(
		ctx,
		`SELECT id, sesion_id, tipo, titulo, descripcion, origen, url_archivo,
		        nombre_archivo, mime_type, tamano_bytes, creado_en, actualizado_en
		 FROM fn_archivo_sesion_obtener($1, $2)`,
		id, sesionId,
	).Scan(
		&a.Id, &a.SesionId, &a.Tipo, &a.Titulo, &desc,
		&a.Origen, &a.UrlArchivo, &nombre, &mime, &tamano,
		&a.CreadoEn, &a.ActualizadoEn,
	)
	if err == sql.ErrNoRows {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, classifyError(err, false)
	}
	if desc.Valid {
		v := desc.String
		a.Descripcion = &v
	}
	if nombre.Valid {
		v := nombre.String
		a.NombreArchivo = &v
	}
	if mime.Valid {
		v := mime.String
		a.MimeType = &v
	}
	if tamano.Valid {
		v := tamano.Int64
		a.TamanoBytes = &v
	}
	return &a, nil
}

func (s *service) CreateArchivoSesion(ctx context.Context, a *model.ArchivoSesion) (int64, error) {
	origen := a.Origen
	if origen == "" {
		origen = "ENLACE"
	}
	var id int64
	err := s.conn.Db.QueryRowContext(
		ctx,
		`SELECT fn_archivo_sesion_crear($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
		a.SesionId, a.Tipo, a.Titulo, a.Descripcion, origen,
		a.UrlArchivo, a.NombreArchivo, a.MimeType, a.TamanoBytes,
	).Scan(&id)
	if err != nil {
		return 0, classifyError(err, false)
	}
	return id, nil
}

func (s *service) UpdateArchivoSesion(ctx context.Context, a *model.ArchivoSesion) error {
	return s.execBool(
		ctx,
		true,
		`SELECT fn_archivo_sesion_actualizar($1, $2, $3, $4, $5, $6)`,
		a.Id, a.SesionId, a.Tipo, a.Titulo, a.Descripcion, a.UrlArchivo,
	)
}

func (s *service) DeleteArchivoSesion(ctx context.Context, id, sesionId int64) error {
	return s.execBool(ctx, true, `SELECT fn_archivo_sesion_eliminar($1, $2)`, id, sesionId)
}

func (s *service) ListMaterialesByPersona(ctx context.Context, personaId int64) ([]model.MiMaterial, error) {
	return queryRows(
		ctx,
		s.conn.Db,
		`SELECT id, sesion_id, sesion_titulo, organizacion_nombre, fecha_inicio,
		        tipo, titulo, descripcion, origen, url_archivo,
		        nombre_archivo, mime_type, tamano_bytes, creado_en
		 FROM fn_archivo_sesion_listar_por_persona($1)`,
		func(rows *sql.Rows) (model.MiMaterial, error) {
			var m model.MiMaterial
			var desc, nombre, mime sql.NullString
			var tamano sql.NullInt64

			err := rows.Scan(
				&m.Id, &m.SesionId, &m.SesionTitulo, &m.OrganizacionNombre, &m.FechaInicio,
				&m.Tipo, &m.Titulo, &desc, &m.Origen, &m.UrlArchivo,
				&nombre, &mime, &tamano, &m.CreadoEn,
			)
			if err != nil {
				return m, err
			}
			if desc.Valid {
				v := desc.String
				m.Descripcion = &v
			}
			if nombre.Valid {
				v := nombre.String
				m.NombreArchivo = &v
			}
			if mime.Valid {
				v := mime.String
				m.MimeType = &v
			}
			if tamano.Valid {
				v := tamano.Int64
				m.TamanoBytes = &v
			}
			return m, nil
		},
		personaId,
	)
}
