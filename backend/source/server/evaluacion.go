package server

import (
	"errors"
	"net/http"
	"strings"

	"github.com/F4nk1/educca/backend/source/common"
	"github.com/F4nk1/educca/backend/source/model"
)

func validateEvaluacionRequest(req *model.EvaluacionUpsertRequest) error {
	req.Titulo = strings.TrimSpace(req.Titulo)
	if req.Titulo == "" {
		return errors.New("el título de la evaluación es obligatorio")
	}
	if req.NotaMinima < 0 || req.NotaMinima > 20 {
		return errors.New("la nota mínima debe estar entre 0 y 20")
	}
	if req.MaxIntentos < 1 || req.MaxIntentos > 10 {
		return errors.New("los intentos permitidos deben estar entre 1 y 10")
	}
	if req.HabilitadaDesde != nil && req.HabilitadaHasta != nil && !req.HabilitadaHasta.After(*req.HabilitadaDesde) {
		return errors.New("la fecha de cierre debe ser posterior a la de inicio")
	}
	if len(req.Preguntas) == 0 {
		return errors.New("agrega al menos una pregunta a la evaluación")
	}
	for i, q := range req.Preguntas {
		if strings.TrimSpace(q.Enunciado) == "" {
			return errors.New("todas las preguntas deben tener un enunciado")
		}
		if len(q.Opciones) < 2 {
			return errors.New("cada pregunta debe tener al menos 2 opciones de respuesta")
		}
		correctCount := 0
		for _, opt := range q.Opciones {
			if strings.TrimSpace(opt.Texto) == "" {
				return errors.New("todas las opciones deben tener texto")
			}
			if opt.EsCorrecta {
				correctCount++
			}
		}
		if correctCount != 1 {
			if i >= 0 {
				return errors.New("cada pregunta debe tener exactamente una respuesta correcta")
			}
		}
	}
	return nil
}

func (s *Server) getEvaluacionSesion(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	claims, ok := r.Context().Value(common.UserContextKey).(*model.Claims)
	if !ok {
		common.WriteErrorResponse(w, common.ACCESS_DENIED_ERROR)
		return
	}

	// Only admin/coordinator or the assigned trainer can see correct answers
	includeCorrect := false
	if canManageAll, err := s.Service.HasPermission(r.Context(), claims.PersonaId, common.PermSesionesValidar); err == nil && canManageAll {
		includeCorrect = true
	} else if canManage, err := s.Service.HasPermission(r.Context(), claims.PersonaId, common.PermEvaluacionesGestionar); err == nil && canManage {
		if sesion, err := s.Service.GetSesion(r.Context(), sesionId); err == nil && sesion.ResponsableId == claims.PersonaId {
			includeCorrect = true
		}
	}

	eval, err := s.Service.GetEvaluacionBySesion(r.Context(), sesionId, claims.PersonaId, includeCorrect)
	if err != nil {
		writeServiceError(w, r, err, "Este taller aún no tiene una evaluación configurada")
		return
	}
	common.WriteObjectResponse(w, http.StatusOK, eval)
}

func (s *Server) upsertEvaluacionSesion(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	if !s.ensureCanManageSesionArchivos(w, r, sesionId) {
		return
	}

	var req model.EvaluacionUpsertRequest
	if !decodeJSON(w, r, &req) {
		return
	}
	if req.NotaMinima == 0 {
		req.NotaMinima = 14.0
	}
	if req.MaxIntentos == 0 {
		req.MaxIntentos = 2
	}
	if err := validateEvaluacionRequest(&req); err != nil {
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, err.Error())
		return
	}

	id, err := s.Service.UpsertEvaluacion(r.Context(), sesionId, &req)
	if err != nil {
		writeServiceError(w, r, err, "Taller no encontrado")
		return
	}
	common.WriteObjectResponse(w, http.StatusOK, map[string]int64{"id": id})
}

func (s *Server) submitEvaluacionIntento(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	claims, ok := r.Context().Value(common.UserContextKey).(*model.Claims)
	if !ok {
		common.WriteErrorResponse(w, common.ACCESS_DENIED_ERROR)
		return
	}

	var req model.EvaluacionSubmitRequest
	if !decodeJSON(w, r, &req) {
		return
	}
	result, err := s.Service.SubmitEvaluacionIntento(r.Context(), sesionId, claims.PersonaId, &req)
	if err != nil {
		writeServiceError(w, r, err, "Evaluación no encontrada")
		return
	}
	common.WriteObjectResponse(w, http.StatusCreated, result)
}

func (s *Server) listResultadosEvaluacion(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	if !s.ensureCanManageSesionArchivos(w, r, sesionId) {
		return
	}

	items, err := s.Service.ListResultadosEvaluacion(r.Context(), sesionId)
	if err != nil {
		writeServiceError(w, r, err, "Evaluación no encontrada")
		return
	}
	common.WriteObjectResponse(w, http.StatusOK, items)
}

func (s *Server) listMisEvaluaciones(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value(common.UserContextKey).(*model.Claims)
	if !ok {
		common.WriteErrorResponse(w, common.ACCESS_DENIED_ERROR)
		return
	}
	items, err := s.Service.ListMisEvaluaciones(r.Context(), claims.PersonaId)
	if err != nil {
		writeServiceError(w, r, err, "No se encontraron evaluaciones")
		return
	}
	common.WriteObjectResponse(w, http.StatusOK, items)
}
