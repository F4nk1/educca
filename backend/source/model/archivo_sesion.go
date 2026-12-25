package model

import "time"

type ArchivoSesion struct {
	Id            int64     `json:"id" db:"id"`
	SesionId      int64     `json:"sesion_id" db:"sesion_id"`
	Tipo          string    `json:"tipo" db:"tipo"`
	Titulo        string    `json:"titulo" db:"titulo"`
	Descripcion   *string   `json:"descripcion,omitempty" db:"descripcion"`
	Origen        string    `json:"origen" db:"origen"`
	UrlArchivo    string    `json:"url_archivo" db:"url_archivo"`
	NombreArchivo *string   `json:"nombre_archivo,omitempty" db:"nombre_archivo"`
	MimeType      *string   `json:"mime_type,omitempty" db:"mime_type"`
	TamanoBytes   *int64    `json:"tamano_bytes,omitempty" db:"tamano_bytes"`
	CreadoEn      time.Time `json:"creado_en" db:"creado_en"`
	ActualizadoEn time.Time `json:"actualizado_en" db:"actualizado_en"`
}

type ArchivoSesionUpdateRequest struct {
	Tipo        string  `json:"tipo"`
	Titulo      string  `json:"titulo"`
	Descripcion *string `json:"descripcion"`
	UrlArchivo  *string `json:"url_archivo"`
}

type MiMaterial struct {
	Id                 int64     `json:"id"`
	SesionId           int64     `json:"sesion_id"`
	SesionTitulo       string    `json:"sesion_titulo"`
	OrganizacionNombre string    `json:"organizacion_nombre"`
	FechaInicio        time.Time `json:"fecha_inicio"`
	Tipo               string    `json:"tipo"`
	Titulo             string    `json:"titulo"`
	Descripcion        *string   `json:"descripcion,omitempty"`
	Origen             string    `json:"origen"`
	UrlArchivo         string    `json:"url_archivo"`
	NombreArchivo      *string   `json:"nombre_archivo,omitempty"`
	MimeType           *string   `json:"mime_type,omitempty"`
	TamanoBytes        *int64    `json:"tamano_bytes,omitempty"`
	CreadoEn           time.Time `json:"creado_en"`
}
