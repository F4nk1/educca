package model

import "time"

type CertificadoDetalle struct {
	Id                 int64     `json:"id"`
	SesionId           int64     `json:"sesion_id"`
	PersonaId          int64     `json:"persona_id"`
	CodigoVerificacion string    `json:"codigo_verificacion"`
	CalificacionFinal  float64   `json:"calificacion_final"`
	EmitidoEn          time.Time `json:"emitido_en"`
	Estado             string    `json:"estado"`
	MotivoRevocacion   *string   `json:"motivo_revocacion,omitempty"`
	Nombres            string    `json:"nombres"`
	Apellidos          string    `json:"apellidos"`
	SesionTitulo       string    `json:"sesion_titulo"`
	EjeTematico        string    `json:"eje_tematico"`
	Modalidad          string    `json:"modalidad"`
	OrganizacionNombre string    `json:"organizacion_nombre"`
	FechaInicio        time.Time `json:"fecha_inicio"`
	DuracionMinutos    int16     `json:"duracion_minutos"`
}

type MiCertificado struct {
	SesionId           int64      `json:"sesion_id"`
	SesionTitulo       string     `json:"sesion_titulo"`
	EjeTematico        string     `json:"eje_tematico"`
	Modalidad          string     `json:"modalidad"`
	OrganizacionNombre string     `json:"organizacion_nombre"`
	FechaInicio        time.Time  `json:"fecha_inicio"`
	DuracionMinutos    int16      `json:"duracion_minutos"`
	SesionEstado       string     `json:"sesion_estado"`
	TieneAsistencia    bool       `json:"tiene_asistencia"`
	Calificacion       *float64   `json:"calificacion"`
	NotaMinima         float64    `json:"nota_minima"`
	Habilitado         bool       `json:"habilitado"`
	MotivoNoHabilitado string     `json:"motivo_no_habilitado"`
	CertificadoId      *int64     `json:"certificado_id"`
	CodigoVerificacion *string    `json:"codigo_verificacion"`
	CertificadoEstado  *string    `json:"certificado_estado"`
	EmitidoEn          *time.Time `json:"emitido_en"`
}

type CertificadoVerificacionPublica struct {
	CodigoVerificacion string    `json:"codigo_verificacion"`
	Estado             string    `json:"estado"`
	Titular            string    `json:"titular"`
	SesionTitulo       string    `json:"sesion_titulo"`
	EjeTematico        string    `json:"eje_tematico"`
	Modalidad          string    `json:"modalidad"`
	OrganizacionNombre string    `json:"organizacion_nombre"`
	FechaInicio        time.Time `json:"fecha_inicio"`
	DuracionMinutos    int16     `json:"duracion_minutos"`
	CalificacionFinal  float64   `json:"calificacion_final"`
	EmitidoEn          time.Time `json:"emitido_en"`
	MotivoRevocacion   *string   `json:"motivo_revocacion,omitempty"`
}

type CertificadoCoordinadorItem struct {
	SesionId           int64      `json:"sesion_id"`
	PersonaId          int64      `json:"persona_id"`
	ParticipanteNombre string     `json:"participante_nombre"`
	ParticipanteDni    string     `json:"participante_dni"`
	SesionTitulo       string     `json:"sesion_titulo"`
	EjeTematico        string     `json:"eje_tematico"`
	Modalidad          string     `json:"modalidad"`
	OrganizacionNombre string     `json:"organizacion_nombre"`
	FechaInicio        time.Time  `json:"fecha_inicio"`
	DuracionMinutos    int16      `json:"duracion_minutos"`
	SesionEstado       string     `json:"sesion_estado"`
	TieneAsistencia    bool       `json:"tiene_asistencia"`
	Calificacion       *float64   `json:"calificacion"`
	NotaMinima         float64    `json:"nota_minima"`
	Habilitado         bool       `json:"habilitado"`
	MotivoNoHabilitado string     `json:"motivo_no_habilitado"`
	CertificadoId      *int64     `json:"certificado_id"`
	CodigoVerificacion *string    `json:"codigo_verificacion"`
	CertificadoEstado  *string    `json:"certificado_estado"`
	EmitidoEn          *time.Time `json:"emitido_en"`
}

type RevocarCertificadoRequest struct {
	Motivo string `json:"motivo"`
}
