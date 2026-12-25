package server

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/google/uuid"

	"github.com/F4nk1/educca/backend/source/common"
	"github.com/F4nk1/educca/backend/source/model"
)

func (s *Server) ensureCanManageSesionArchivos(w http.ResponseWriter, r *http.Request, sesionId int64) bool {
	claims, ok := r.Context().Value(common.UserContextKey).(*model.Claims)
	if !ok {
		common.WriteErrorResponse(w, common.ACCESS_DENIED_ERROR)
		return false
	}

	// Coordinator and admin can manage files for any session
	if canManageAll, err := s.Service.HasPermission(r.Context(), claims.PersonaId, common.PermSesionesValidar); err == nil && canManageAll {
		return true
	}

	// Trainer can manage only their own assigned sessions
	sesion, err := s.Service.GetSesion(r.Context(), sesionId)
	if err != nil {
		writeServiceError(w, r, err, "Taller no encontrado")
		return false
	}
	if sesion.ResponsableId != claims.PersonaId {
		common.WriteErrorMessage(w, common.MISSING_PERMISSION_ERROR, "Solo puedes gestionar materiales de tus propios talleres")
		return false
	}
	return true
}

func (s *Server) listArchivosSesion(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	items, err := s.Service.ListArchivosSesion(r.Context(), sesionId)
	if err != nil {
		writeServiceError(w, r, err, "Taller no encontrado")
		return
	}
	common.WriteObjectResponse(w, http.StatusOK, items)
}

func (s *Server) listMyMateriales(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value(common.UserContextKey).(*model.Claims)
	if !ok {
		common.WriteErrorResponse(w, common.ACCESS_DENIED_ERROR)
		return
	}
	items, err := s.Service.ListMaterialesByPersona(r.Context(), claims.PersonaId)
	if err != nil {
		writeServiceError(w, r, err, "No se encontraron materiales")
		return
	}
	common.WriteObjectResponse(w, http.StatusOK, items)
}

func (s *Server) createArchivoSesion(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	if !s.ensureCanManageSesionArchivos(w, r, sesionId) {
		return
	}

	var req model.ArchivoSesion
	if !decodeJSON(w, r, &req) {
		return
	}
	req.SesionId = sesionId
	if strings.TrimSpace(req.Tipo) == "" {
		req.Tipo = "MATERIAL_DIDACTICO"
	}
	req.Origen = "ENLACE"
	if code, msg := validateArchivoSesion(&req); code != 0 {
		common.WriteErrorMessage(w, code, msg)
		return
	}
	if err := validateSafeEducationalURL(req.UrlArchivo); err != nil {
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, err.Error())
		return
	}
	req.UrlArchivo = strings.TrimSpace(req.UrlArchivo)
	req.Titulo = strings.TrimSpace(req.Titulo)
	if req.Titulo == "" {
		req.Titulo = "Enlace educativo"
	}

	id, err := s.Service.CreateArchivoSesion(r.Context(), &req)
	if err != nil {
		writeServiceError(w, r, err, "Taller no encontrado")
		return
	}
	common.WriteObjectResponse(w, http.StatusCreated, map[string]int64{"id": id})
}

func (s *Server) uploadArchivoSesion(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	if !s.ensureCanManageSesionArchivos(w, r, sesionId) {
		return
	}

	maxBytes := s.maxUploadBytes()
	r.Body = http.MaxBytesReader(w, r.Body, maxBytes+1024*1024)
	if err := r.ParseMultipartForm(maxBytes); err != nil {
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, "El archivo supera el tamaño máximo permitido de 10 MB")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		common.WriteErrorMessage(w, common.MISSING_FIELDS_ERROR, "Selecciona un archivo para subir")
		return
	}
	defer file.Close()

	if header.Size <= 0 {
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, "El archivo está vacío")
		return
	}
	if header.Size > maxBytes {
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, "El archivo supera el tamaño máximo permitido de 10 MB")
		return
	}

	sniffBuf := make([]byte, 512)
	n, _ := file.Read(sniffBuf)
	ext, mimeType, err := validateUploadedFileType(header.Filename, sniffBuf[:n])
	if err != nil {
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, err.Error())
		return
	}
	if _, err := file.Seek(0, io.SeekStart); err != nil {
		common.WriteErrorMessage(w, common.INTERNAL_ERROR, "No se pudo leer el archivo")
		return
	}

	uploadDir := s.uploadsDir()
	if err := os.MkdirAll(uploadDir, 0750); err != nil {
		common.WriteErrorMessage(w, common.INTERNAL_ERROR, "No se pudo preparar el almacenamiento de archivos")
		return
	}

	storedName := uuid.NewString() + ext
	destPath := filepath.Join(uploadDir, storedName)
	dst, err := os.Create(destPath)
	if err != nil {
		common.WriteErrorMessage(w, common.INTERNAL_ERROR, "No se pudo guardar el archivo")
		return
	}

	written, err := io.Copy(dst, io.LimitReader(file, maxBytes+1))
	_ = dst.Close()
	if err != nil || written > maxBytes {
		_ = os.Remove(destPath)
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, "El archivo supera el tamaño máximo permitido de 10 MB")
		return
	}

	tipo := strings.TrimSpace(r.FormValue("tipo"))
	if tipo == "" {
		tipo = "MATERIAL_DIDACTICO"
	}
	if !validTiposArchivo[tipo] {
		_ = os.Remove(destPath)
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, "Tipo de material no válido")
		return
	}

	titulo := strings.TrimSpace(r.FormValue("titulo"))
	if titulo == "" {
		titulo = strings.TrimSuffix(filepath.Base(header.Filename), filepath.Ext(header.Filename))
	}
	var descPtr *string
	if desc := strings.TrimSpace(r.FormValue("descripcion")); desc != "" {
		descPtr = &desc
	}
	originalName := filepath.Base(header.Filename)

	item := &model.ArchivoSesion{
		SesionId:      sesionId,
		Tipo:          tipo,
		Titulo:        titulo,
		Descripcion:   descPtr,
		Origen:        "ARCHIVO",
		UrlArchivo:    storedName,
		NombreArchivo: &originalName,
		MimeType:      &mimeType,
		TamanoBytes:   &written,
	}

	id, err := s.Service.CreateArchivoSesion(r.Context(), item)
	if err != nil {
		_ = os.Remove(destPath)
		writeServiceError(w, r, err, "Taller no encontrado")
		return
	}
	common.WriteObjectResponse(w, http.StatusCreated, map[string]int64{"id": id})
}

func (s *Server) updateArchivoSesion(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	archivoId, ok := parseID[int64](w, r, "archivo_id", 64)
	if !ok {
		return
	}
	if !s.ensureCanManageSesionArchivos(w, r, sesionId) {
		return
	}

	existing, err := s.Service.GetArchivoSesion(r.Context(), archivoId, sesionId)
	if err != nil {
		writeServiceError(w, r, err, "Material no encontrado")
		return
	}

	var req model.ArchivoSesionUpdateRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	tipo := strings.TrimSpace(req.Tipo)
	if tipo == "" {
		tipo = existing.Tipo
	}
	if !validTiposArchivo[tipo] {
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, "Tipo de material no válido")
		return
	}

	urlValue := existing.UrlArchivo
	if existing.Origen == "ENLACE" && req.UrlArchivo != nil && strings.TrimSpace(*req.UrlArchivo) != "" {
		if err := validateSafeEducationalURL(*req.UrlArchivo); err != nil {
			common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, err.Error())
			return
		}
		urlValue = strings.TrimSpace(*req.UrlArchivo)
	}

	titulo := strings.TrimSpace(req.Titulo)
	if titulo == "" {
		titulo = existing.Titulo
	}

	updated := &model.ArchivoSesion{
		Id:          archivoId,
		SesionId:    sesionId,
		Tipo:        tipo,
		Titulo:      titulo,
		Descripcion: req.Descripcion,
		UrlArchivo:  urlValue,
	}

	if err := s.Service.UpdateArchivoSesion(r.Context(), updated); err != nil {
		writeServiceError(w, r, err, "Material no encontrado")
		return
	}
	common.WriteSuccessResponse(w, http.StatusOK, "Material actualizado")
}

func (s *Server) downloadArchivoSesion(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	archivoId, ok := parseID[int64](w, r, "archivo_id", 64)
	if !ok {
		return
	}

	item, err := s.Service.GetArchivoSesion(r.Context(), archivoId, sesionId)
	if err != nil {
		writeServiceError(w, r, err, "Material no encontrado")
		return
	}
	if item.Origen != "ARCHIVO" {
		common.WriteErrorMessage(w, common.INVALID_REQUEST_ERROR, "Este recurso es un enlace externo")
		return
	}

	safeStoredName := filepath.Base(item.UrlArchivo)
	fullPath := filepath.Join(s.uploadsDir(), safeStoredName)
	data, err := os.ReadFile(fullPath)
	if err != nil {
		common.WriteErrorMessage(w, common.NOT_FOUND_ERROR, "Archivo no disponible en el servidor")
		return
	}

	mimeType := "application/octet-stream"
	if item.MimeType != nil && strings.TrimSpace(*item.MimeType) != "" {
		mimeType = *item.MimeType
	}
	downloadName := safeStoredName
	if item.NombreArchivo != nil && strings.TrimSpace(*item.NombreArchivo) != "" {
		downloadName = filepath.Base(*item.NombreArchivo)
	}

	w.Header().Set("Content-Type", mimeType)
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, downloadName))
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(data)
}

func (s *Server) deleteArchivoSesion(w http.ResponseWriter, r *http.Request) {
	sesionId, ok := parseID[int64](w, r, "id", 64)
	if !ok {
		return
	}
	archivoId, ok := parseID[int64](w, r, "archivo_id", 64)
	if !ok {
		return
	}
	if !s.ensureCanManageSesionArchivos(w, r, sesionId) {
		return
	}

	existing, err := s.Service.GetArchivoSesion(r.Context(), archivoId, sesionId)
	if err != nil {
		writeServiceError(w, r, err, "Material no encontrado")
		return
	}

	if err := s.Service.DeleteArchivoSesion(r.Context(), archivoId, sesionId); err != nil {
		writeServiceError(w, r, err, "Material no encontrado")
		return
	}

	if existing.Origen == "ARCHIVO" {
		_ = os.Remove(filepath.Join(s.uploadsDir(), filepath.Base(existing.UrlArchivo)))
	}
	common.WriteSuccessResponse(w, http.StatusOK, "Material retirado")
}
