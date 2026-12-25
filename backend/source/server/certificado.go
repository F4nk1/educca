package server

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/gorilla/mux"

	"github.com/F4nk1/educca/backend/source/common"
	"github.com/F4nk1/educca/backend/source/model"
	"github.com/F4nk1/educca/backend/source/pdf"
	"github.com/F4nk1/educca/backend/source/tracer"
)

func (s *Server) certMinGrade() float64 {
	if s.Config != nil && s.Config.Server.CertMinGrade > 0 {
		return s.Config.Server.CertMinGrade
	}
	return 14.0
}

func (s *Server) publicWebURL() string {
	if s.Config != nil && strings.TrimSpace(s.Config.Server.PublicWebURL) != "" {
		return strings.TrimRight(strings.TrimSpace(s.Config.Server.PublicWebURL), "/")
	}
	return "https://educca.cocorium.online"
}

func (s *Server) listMisCertificados(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value(common.UserContextKey).(*model.Claims)
	if !ok {
		common.WriteErrorResponse(w, common.ACCESS_DENIED_ERROR)
		return
	}
	items, err := s.Service.ListMisCertificados(r.Context(), claims.PersonaId, s.certMinGrade())
	if err != nil {
		writeServiceError(w, r, err, "Certificados not found")
		return
	}
	common.WriteObjectResponse(w, http.StatusOK, items)
}

func (s *Server) listCertificadosCoordinador(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value(common.UserContextKey).(*model.Claims)
	if !ok {
		common.WriteErrorResponse(w, common.ACCESS_DENIED_ERROR)
		return
	}

	canManageAll, err := s.Service.HasPermission(r.Context(), claims.PersonaId, common.PermCertificadosRevocar)
	if err != nil {
		writeServiceError(w, r, err, "No se encontraron registros")
		return
	}

	var items []model.CertificadoCoordinadorItem
	if canManageAll {
		items, err = s.Service.ListCertificadosCoordinador(r.Context(), s.certMinGrade())
	} else {
		items, err = s.Service.ListCertificadosPorResponsable(r.Context(), claims.PersonaId, s.certMinGrade())
	}
	if err != nil {
		writeServiceError(w, r, err, "No se encontraron registros")
		return
	}
	common.WriteObjectResponse(w, http.StatusOK, items)
}

func (s *Server) downloadCertificadoPDF(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	claims, ok := r.Context().Value(common.UserContextKey).(*model.Claims)
	if !ok {
		common.WriteErrorResponse(w, common.ACCESS_DENIED_ERROR)
		return
	}

	targetPersonaId := claims.PersonaId
	if rawPersonaId := strings.TrimSpace(r.URL.Query().Get("persona_id")); rawPersonaId != "" {
		parsed, err := strconv.ParseInt(rawPersonaId, 10, 64)
		if err != nil || parsed <= 0 {
			common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, "Participante no válido")
			return
		}
		if parsed != claims.PersonaId {
			allowed, err := s.Service.HasPermission(r.Context(), claims.PersonaId, common.PermCertificadosRevocar)
			if err != nil || !allowed {
				common.WriteErrorResponse(w, common.MISSING_PERMISSION_ERROR)
				return
			}
			targetPersonaId = parsed
		}
	}

	cert, err := s.Service.EmitirCertificado(r.Context(), sesionId, targetPersonaId, s.certMinGrade())
	if err != nil {
		writeServiceError(w, r, err, "Sesion not found")
		return
	}
	if cert.Estado == "REVOCADO" {
		common.WriteErrorMessage(w, common.UNPROCESSABLE_ERROR, "Este certificado ha sido revocado y no puede descargarse")
		return
	}

	verificationURL := fmt.Sprintf("%s/verificar/%s", s.publicWebURL(), cert.CodigoVerificacion)
	pdfBytes, err := pdf.GenerateCertificadoPDF(pdf.CertificadoData{
		CodigoVerificacion: cert.CodigoVerificacion,
		Nombres:            cert.Nombres,
		Apellidos:          cert.Apellidos,
		SesionTitulo:       cert.SesionTitulo,
		EjeTematico:        cert.EjeTematico,
		Modalidad:          cert.Modalidad,
		OrganizacionNombre: cert.OrganizacionNombre,
		FechaInicio:        cert.FechaInicio,
		DuracionMinutos:    cert.DuracionMinutos,
		CalificacionFinal:  cert.CalificacionFinal,
		EmitidoEn:          cert.EmitidoEn,
		VerificationURL:    verificationURL,
	})
	if err != nil {
		tracer.Errorf(r.Context(), "Failed to generate PDF certificate: %s", err)
		common.WriteErrorMessage(w, common.INTERNAL_ERROR, "No se pudo generar el certificado PDF")
		return
	}

	w.Header().Set("Content-Type", "application/pdf")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="certificado-%s.pdf"`, cert.CodigoVerificacion))
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(pdfBytes)
}

func (s *Server) verificarCertificado(w http.ResponseWriter, r *http.Request) {
	codigo := strings.TrimSpace(mux.Vars(r)["codigo"])
	if codigo == "" {
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, "Codigo de verificacion requerido")
		return
	}
	result, err := s.Service.VerificarCertificado(r.Context(), codigo)
	if err != nil {
		writeServiceError(w, r, err, "Certificado no encontrado")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	common.WriteObjectResponse(w, http.StatusOK, result)
}

func (s *Server) revocarCertificado(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	var req model.RevocarCertificadoRequest
	_ = decodeJSON(w, r, &req)
	if err := s.Service.RevocarCertificado(r.Context(), id, req.Motivo); err != nil {
		writeServiceError(w, r, err, "Certificado no encontrado o ya revocado")
		return
	}
	common.WriteSuccessResponse(w, http.StatusOK, "Certificado revocado")
}
