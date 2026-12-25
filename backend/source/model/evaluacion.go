package model

import "time"

type EvaluacionOpcion struct {
	Id         int64  `json:"id"`
	PreguntaId int64  `json:"pregunta_id,omitempty"`
	Texto      string `json:"texto"`
	EsCorrecta *bool  `json:"es_correcta,omitempty"`
}

type EvaluacionPregunta struct {
	Id           int64              `json:"id"`
	EvaluacionId int64              `json:"evaluacion_id,omitempty"`
	Enunciado    string             `json:"enunciado"`
	Puntaje      float64            `json:"puntaje"`
	Orden        int16              `json:"orden"`
	Opciones     []EvaluacionOpcion `json:"opciones"`
}

type EvaluacionIntento struct {
	Id                 int64     `json:"id"`
	EvaluacionId       int64     `json:"evaluacion_id"`
	PersonaId          int64     `json:"persona_id,omitempty"`
	ParticipanteNombre string    `json:"participante_nombre,omitempty"`
	ParticipanteDni    string    `json:"participante_dni,omitempty"`
	NumeroIntento      int16     `json:"numero_intento"`
	PuntajeObtenido    float64   `json:"puntaje_obtenido"`
	PuntajeTotal       float64   `json:"puntaje_total"`
	Calificacion       float64   `json:"calificacion"`
	Aprobado           bool      `json:"aprobado"`
	EnviadoEn          time.Time `json:"enviado_en"`
}

type Evaluacion struct {
	Id                 int64                `json:"id"`
	SesionId           int64                `json:"sesion_id"`
	Titulo             string               `json:"titulo"`
	Instrucciones      *string              `json:"instrucciones,omitempty"`
	NotaMinima         float64              `json:"nota_minima"`
	MaxIntentos        int16                `json:"max_intentos"`
	HabilitadaDesde    *time.Time           `json:"habilitada_desde,omitempty"`
	HabilitadaHasta    *time.Time           `json:"habilitada_hasta,omitempty"`
	Activa             bool                 `json:"activa"`
	CreadoEn           time.Time            `json:"creado_en"`
	ActualizadoEn      time.Time            `json:"actualizado_en"`
	Preguntas          []EvaluacionPregunta `json:"preguntas"`
	IntentosUsados     int                  `json:"intentos_usados"`
	IntentosRestantes  int                  `json:"intentos_restantes"`
	MejorNota          *float64             `json:"mejor_nota,omitempty"`
	Aprobado           bool                 `json:"aprobado"`
	PuedeRendir        bool                 `json:"puede_rendir"`
	MotivoNoDisponible string               `json:"motivo_no_disponible,omitempty"`
	MisIntentos        []EvaluacionIntento  `json:"mis_intentos,omitempty"`
}

type EvaluacionUpsertOption struct {
	Texto      string `json:"texto"`
	EsCorrecta bool   `json:"es_correcta"`
}

type EvaluacionUpsertQuestion struct {
	Enunciado string                   `json:"enunciado"`
	Puntaje   float64                  `json:"puntaje"`
	Opciones  []EvaluacionUpsertOption `json:"opciones"`
}

type EvaluacionUpsertRequest struct {
	Titulo          string                     `json:"titulo"`
	Instrucciones   *string                    `json:"instrucciones"`
	NotaMinima      float64                    `json:"nota_minima"`
	MaxIntentos     int16                      `json:"max_intentos"`
	HabilitadaDesde *time.Time                 `json:"habilitada_desde"`
	HabilitadaHasta *time.Time                 `json:"habilitada_hasta"`
	Activa          bool                       `json:"activa"`
	Preguntas       []EvaluacionUpsertQuestion `json:"preguntas"`
}

type EvaluacionRespuestaSubmit struct {
	PreguntaId int64 `json:"pregunta_id"`
	OpcionId   int64 `json:"opcion_id"`
}

type EvaluacionSubmitRequest struct {
	Respuestas []EvaluacionRespuestaSubmit `json:"respuestas"`
}

type MiEvaluacionItem struct {
	EvaluacionId       int64      `json:"evaluacion_id"`
	SesionId           int64      `json:"sesion_id"`
	SesionTitulo       string     `json:"sesion_titulo"`
	OrganizacionNombre string     `json:"organizacion_nombre"`
	FechaInicio        time.Time  `json:"fecha_inicio"`
	Titulo             string     `json:"titulo"`
	NotaMinima         float64    `json:"nota_minima"`
	MaxIntentos        int16      `json:"max_intentos"`
	IntentosUsados     int        `json:"intentos_usados"`
	IntentosRestantes  int        `json:"intentos_restantes"`
	MejorNota          *float64   `json:"mejor_nota,omitempty"`
	Aprobado           bool       `json:"aprobado"`
	HabilitadaDesde    *time.Time `json:"habilitada_desde,omitempty"`
	HabilitadaHasta    *time.Time `json:"habilitada_hasta,omitempty"`
	Activa             bool       `json:"activa"`
	PuedeRendir        bool       `json:"puede_rendir"`
	MotivoNoDisponible string     `json:"motivo_no_disponible,omitempty"`
}

type EvaluacionSubmitResult struct {
	Intento           EvaluacionIntento `json:"intento"`
	IntentosRestantes int               `json:"intentos_restantes"`
	MejorNota         float64           `json:"mejor_nota"`
	NotaMinima        float64           `json:"nota_minima"`
}
