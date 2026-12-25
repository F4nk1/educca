package server

import (
	"errors"
	"net/http"
	"net/url"
	"path/filepath"
	"strings"
)

const defaultMaxUploadBytes int64 = 10 << 20 // 10 MB

var allowedExtensions = map[string]bool{
	".pdf":  true,
	".png":  true,
	".jpg":  true,
	".jpeg": true,
	".docx": true,
	".pptx": true,
	".xlsx": true,
}

var allowedDetectedMIME = map[string]bool{
	"application/pdf":        true,
	"image/png":              true,
	"image/jpeg":             true,
	"application/zip":        true, // DOCX, PPTX, XLSX are OOXML ZIP containers
	"application/octet-stream": false,
}

func (s *Server) uploadsDir() string {
	if s.Config != nil && strings.TrimSpace(s.Config.Server.UploadsDir) != "" {
		return strings.TrimSpace(s.Config.Server.UploadsDir)
	}
	return "./uploads"
}

func (s *Server) maxUploadBytes() int64 {
	if s.Config != nil && s.Config.Server.MaxUploadBytes > 0 {
		return s.Config.Server.MaxUploadBytes
	}
	return defaultMaxUploadBytes
}

func validateSafeEducationalURL(raw string) error {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return errors.New("la dirección del enlace es obligatoria")
	}
	parsed, err := url.Parse(trimmed)
	if err != nil {
		return errors.New("el enlace no tiene un formato válido")
	}
	scheme := strings.ToLower(parsed.Scheme)
	if scheme != "http" && scheme != "https" {
		return errors.New("solo se permiten enlaces que comiencen con http:// o https://")
	}
	if strings.TrimSpace(parsed.Host) == "" {
		return errors.New("el enlace debe incluir un sitio web válido")
	}
	return nil
}

func validateUploadedFileType(originalName string, headerBytes []byte) (string, string, error) {
	ext := strings.ToLower(filepath.Ext(originalName))
	if !allowedExtensions[ext] {
		return "", "", errors.New("tipo de archivo no permitido (usa PDF, imagen JPG/PNG o documentos Office)")
	}

	detected := http.DetectContentType(headerBytes)
	// Strip charset or parameters if any
	if idx := strings.Index(detected, ";"); idx != -1 {
		detected = strings.TrimSpace(detected[:idx])
	}

	switch ext {
	case ".pdf":
		if detected != "application/pdf" {
			return "", "", errors.New("el archivo no corresponde a un PDF válido")
		}
		return ext, "application/pdf", nil
	case ".png":
		if detected != "image/png" {
			return "", "", errors.New("el archivo no corresponde a una imagen PNG válida")
		}
		return ext, "image/png", nil
	case ".jpg", ".jpeg":
		if detected != "image/jpeg" {
			return "", "", errors.New("el archivo no corresponde a una imagen JPG válida")
		}
		return ext, "image/jpeg", nil
	case ".docx":
		if detected != "application/zip" {
			return "", "", errors.New("el archivo no corresponde a un documento DOCX válido")
		}
		return ext, "application/vnd.openxmlformats-officedocument.wordprocessingml.document", nil
	case ".pptx":
		if detected != "application/zip" {
			return "", "", errors.New("el archivo no corresponde a una presentación PPTX válida")
		}
		return ext, "application/vnd.openxmlformats-officedocument.presentationml.presentation", nil
	case ".xlsx":
		if detected != "application/zip" {
			return "", "", errors.New("el archivo no corresponde a una hoja XLSX válida")
		}
		return ext, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", nil
	default:
		if !allowedDetectedMIME[detected] {
			return "", "", errors.New("formato de archivo no permitido")
		}
		return ext, detected, nil
	}
}
