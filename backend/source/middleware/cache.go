package middleware

import (
	"fmt"
	"net/http"
	"strings"

	"github.com/gorilla/mux"

	"github.com/F4nk1/educca/backend/source/cache"
	"github.com/F4nk1/educca/backend/source/common"
	"github.com/F4nk1/educca/backend/source/model"
	"github.com/F4nk1/educca/backend/source/tracer"
)

func shouldBypassHTTPResponseCache(path string) bool {
	if strings.HasSuffix(path, "/qr") || strings.HasSuffix(path, "/monitoreo") {
		return true
	}
	if strings.HasPrefix(path, "/api/v1/arco/") {
		return true
	}
	if strings.HasSuffix(path, "/certificado/pdf") || strings.HasPrefix(path, "/api/v1/certificados/verificar/") || path == "/api/v1/mi/certificados" || path == "/api/v1/certificados" {
		return true
	}
	if strings.Contains(path, "/archivos") || path == "/api/v1/mi/materiales" {
		return true
	}
	if strings.Contains(path, "/evaluacion") || path == "/api/v1/mi/evaluaciones" {
		return true
	}
	return false
}

func Cache(c cache.Cache) mux.MiddlewareFunc {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			ctx := r.Context()
			if r.Method != http.MethodGet {
				recorder := cache.NewStatusRecorder(w)
				next.ServeHTTP(recorder, r)
				if recorder.StatusCode >= http.StatusOK && recorder.StatusCode < http.StatusBadRequest {
					c.Flush()
				}
				return
			}

			if shouldBypassHTTPResponseCache(r.URL.Path) {
				w.Header().Set("Cache-Control", "no-store")
				next.ServeHTTP(w, r)
				return
			}

			key := r.URL.RequestURI()
			if claims, ok := ctx.Value(common.UserContextKey).(*model.Claims); ok {
				key = fmt.Sprintf("%d:%s", claims.PersonaId, key)
			}

			if cached, found := c.Get(key); found {
				if entry, ok := cached.(cache.CachedResponse); ok {
					tracer.Debugf(ctx, "Cached response served for %s", key)
					w.Header().Set("Content-Type", common.ContentTypeJSON)
					w.WriteHeader(entry.StatusCode)
					_, _ = w.Write(entry.Body)
					return
				}
			}

			recorder := cache.NewRecorder(w)
			next.ServeHTTP(recorder, r)
			if recorder.StatusCode >= http.StatusOK && recorder.StatusCode < http.StatusMultipleChoices {
				bodyCopy := make([]byte, len(recorder.Body))
				copy(bodyCopy, recorder.Body)
				c.Set(key, cache.CachedResponse{
					StatusCode: recorder.StatusCode,
					Body:       bodyCopy,
				}, cache.DefaultTTL)
			}
		})
	}
}
