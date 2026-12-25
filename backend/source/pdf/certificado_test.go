package pdf

import (
	"bytes"
	"testing"
	"time"
)

func TestGenerateCertificadoPDF(t *testing.T) {
	data := CertificadoData{
		CodigoVerificacion: "EDU-2026-A1B2C3D4",
		Nombres:            "María José",
		Apellidos:          "Quispe Ñaupa",
		SesionTitulo:       "Segregación en la fuente y educación ambiental",
		EjeTematico:        "SEGREGACION_RECICLA",
		Modalidad:          "PRESENCIAL",
		OrganizacionNombre: "Mercado Central San Pedro",
		FechaInicio:        time.Date(2026, 12, 20, 10, 0, 0, 0, time.UTC),
		DuracionMinutos:    120,
		CalificacionFinal:  17.5,
		EmitidoEn:          time.Date(2026, 12, 24, 15, 0, 0, 0, time.UTC),
		VerificationURL:    "https://educca.cocorium.online/verificar/EDU-2026-A1B2C3D4",
	}

	out, err := GenerateCertificadoPDF(data)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if !bytes.HasPrefix(out, []byte("%PDF-")) {
		t.Fatalf("expected PDF header %%PDF-, got %q", out[:min(len(out), 8)])
	}
	if len(out) < 2000 {
		t.Fatalf("expected PDF larger than 2000 bytes, got %d", len(out))
	}
}
