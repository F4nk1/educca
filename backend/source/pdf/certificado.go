package pdf

import (
	"bytes"
	"fmt"
	"strings"
	"time"

	"github.com/go-pdf/fpdf"
	"github.com/skip2/go-qrcode"
)

// CertificadoData holds all fields rendered onto the official EDUCCA PDF certificate.
type CertificadoData struct {
	CodigoVerificacion string
	Nombres            string
	Apellidos          string
	SesionTitulo       string
	EjeTematico        string
	Modalidad          string
	OrganizacionNombre string
	FechaInicio        time.Time
	DuracionMinutos    int16
	CalificacionFinal  float64
	EmitidoEn          time.Time
	VerificationURL    string
}

var ejeLabels = map[string]string{
	"SEGREGACION_RECICLA": "Segregación y Reciclaje",
	"RECICLAJE_FORMAL":    "Reciclaje Formal",
	"COMPOSTAJE":          "Compostaje",
	"ECOEFICIENCIA":       "Ecoeficiencia",
	"GESTION_RESIDUOS":    "Gestión de Residuos Sólidos",
}

var mesesEs = []string{
	"", "enero", "febrero", "marzo", "abril", "mayo", "junio",
	"julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
}

var peruTZ = time.FixedZone("America/Lima", -5*3600)

func formatFechaEs(t time.Time) string {
	loc := t.In(peruTZ)
	return fmt.Sprintf("%02d de %s de %d", loc.Day(), mesesEs[int(loc.Month())], loc.Year())
}

// GenerateCertificadoPDF builds an A4 landscape PDF certificate with an embedded QR code PNG.
func GenerateCertificadoPDF(data CertificadoData) ([]byte, error) {
	qrPNG, err := qrcode.Encode(data.VerificationURL, qrcode.Medium, 256)
	if err != nil {
		return nil, fmt.Errorf("failed to generate QR code: %w", err)
	}

	pdf := fpdf.New("L", "mm", "A4", "")
	pdf.SetMargins(0, 0, 0)
	pdf.SetAutoPageBreak(false, 0)
	pdf.AddPage()

	tr := pdf.UnicodeTranslatorFromDescriptor("")

	// Page background (subtle warm white)
	pdf.SetFillColor(250, 252, 251)
	pdf.Rect(0, 0, 297, 210, "F")

	// Institutional top banner (#153B2F)
	pdf.SetFillColor(21, 59, 47)
	pdf.Rect(0, 0, 297, 14, "F")

	// Terracotta accent stripe (#C66C3F)
	pdf.SetFillColor(198, 108, 63)
	pdf.Rect(0, 14, 297, 2.5, "F")

	// Bottom banner (#176B53)
	pdf.SetFillColor(23, 107, 83)
	pdf.Rect(0, 203, 297, 7, "F")

	// Outer double decorative border
	pdf.SetDrawColor(23, 107, 83)
	pdf.SetLineWidth(0.9)
	pdf.Rect(10, 22, 277, 175, "D")

	pdf.SetDrawColor(198, 108, 63)
	pdf.SetLineWidth(0.35)
	pdf.Rect(13, 25, 271, 169, "D")

	// Header institution
	pdf.SetTextColor(21, 59, 47)
	pdf.SetFont("Helvetica", "B", 11)
	pdf.SetXY(20, 32)
	pdf.CellFormat(257, 6, tr("MUNICIPALIDAD PROVINCIAL DEL CUSCO  |  GERENCIA DE MEDIO AMBIENTE"), "", 1, "C", false, 0, "")

	pdf.SetTextColor(100, 116, 139)
	pdf.SetFont("Helvetica", "", 9.5)
	pdf.SetXY(20, 38)
	pdf.CellFormat(257, 5, tr("Programa Municipal de Educación, Cultura y Ciudadanía Ambiental (EDUCCA)"), "", 1, "C", false, 0, "")

	// Small divider line
	pdf.SetDrawColor(23, 107, 83)
	pdf.SetLineWidth(0.5)
	pdf.Line(118, 46, 179, 46)

	// Main title
	pdf.SetTextColor(23, 107, 83)
	pdf.SetFont("Helvetica", "B", 29)
	pdf.SetXY(20, 52)
	pdf.CellFormat(257, 13, tr("CERTIFICADO DE CAPACITACIÓN"), "", 1, "C", false, 0, "")

	// Recipient label
	pdf.SetTextColor(100, 116, 139)
	pdf.SetFont("Helvetica", "", 11.5)
	pdf.SetXY(20, 71)
	pdf.CellFormat(257, 6, tr("Se otorga el presente certificado a:"), "", 1, "C", false, 0, "")

	// Recipient full name
	nombreCompleto := strings.TrimSpace(data.Nombres + " " + data.Apellidos)
	pdf.SetTextColor(30, 41, 59)
	pdf.SetFont("Helvetica", "B", 25)
	pdf.SetXY(24, 80)
	pdf.CellFormat(249, 13, tr(nombreCompleto), "", 1, "C", false, 0, "")

	// Underline beneath name
	pdf.SetDrawColor(198, 108, 63)
	pdf.SetLineWidth(0.5)
	pdf.Line(68, 95, 229, 95)

	// Body description
	ejeTexto := ejeLabels[data.EjeTematico]
	if ejeTexto == "" {
		ejeTexto = data.EjeTematico
	}
	horas := float64(data.DuracionMinutos) / 60.0
	duracionTexto := fmt.Sprintf("%d min", data.DuracionMinutos)
	if data.DuracionMinutos >= 60 {
		duracionTexto = fmt.Sprintf("%.1f h (%d min)", horas, data.DuracionMinutos)
	}

	pdf.SetTextColor(51, 65, 85)
	pdf.SetFont("Helvetica", "", 11.5)
	pdf.SetXY(30, 102)
	pdf.MultiCell(
		237,
		6.5,
		tr(fmt.Sprintf("Por haber participado y aprobado satisfactoriamente el taller «%s»", data.SesionTitulo)),
		"",
		"C",
		false,
	)

	// Metadata pill box (#F0F7F4)
	pdf.SetFillColor(240, 247, 244)
	pdf.SetDrawColor(200, 226, 214)
	pdf.SetLineWidth(0.3)
	pdf.RoundedRect(34, 120, 229, 21, 2.5, "1234", "FD")

	pdf.SetTextColor(21, 59, 47)
	pdf.SetFont("Helvetica", "B", 9)
	pdf.SetXY(38, 123.5)
	pdf.CellFormat(74, 5, tr("EJE TEMÁTICO"), "", 0, "C", false, 0, "")
	pdf.CellFormat(74, 5, tr("SEDE / MODALIDAD"), "", 0, "C", false, 0, "")
	pdf.CellFormat(73, 5, tr("FECHA Y CALIFICACIÓN"), "", 1, "C", false, 0, "")

	pdf.SetTextColor(30, 41, 59)
	pdf.SetFont("Helvetica", "", 9.5)
	pdf.SetXY(38, 130.5)
	sedeInfo := data.OrganizacionNombre
	if strings.TrimSpace(sedeInfo) == "" {
		sedeInfo = data.Modalidad
	}
	pdf.CellFormat(74, 6, tr(ejeTexto), "", 0, "C", false, 0, "")
	pdf.CellFormat(74, 6, tr(sedeInfo), "", 0, "C", false, 0, "")
	pdf.CellFormat(73, 6, tr(fmt.Sprintf("%s  |  %.2f/20  |  %s", formatFechaEs(data.FechaInicio), data.CalificacionFinal, duracionTexto)), "", 1, "C", false, 0, "")

	// Emission date
	pdf.SetTextColor(100, 116, 139)
	pdf.SetFont("Helvetica", "I", 10)
	pdf.SetXY(20, 146)
	pdf.CellFormat(257, 6, tr("Cusco, "+formatFechaEs(data.EmitidoEn)), "", 1, "C", false, 0, "")

	// Signature block (left-center)
	pdf.SetDrawColor(30, 41, 59)
	pdf.SetLineWidth(0.35)
	pdf.Line(42, 174, 122, 174)
	pdf.SetTextColor(30, 41, 59)
	pdf.SetFont("Helvetica", "B", 9.5)
	pdf.SetXY(42, 176)
	pdf.CellFormat(80, 4.5, tr("Gerencia de Medio Ambiente"), "", 1, "C", false, 0, "")
	pdf.SetTextColor(100, 116, 139)
	pdf.SetFont("Helvetica", "", 8.5)
	pdf.SetXY(42, 181)
	pdf.CellFormat(80, 4, tr("Municipalidad Provincial del Cusco"), "", 1, "C", false, 0, "")

	// Second signature block (center)
	pdf.SetDrawColor(30, 41, 59)
	pdf.Line(134, 174, 214, 174)
	pdf.SetTextColor(30, 41, 59)
	pdf.SetFont("Helvetica", "B", 9.5)
	pdf.SetXY(134, 176)
	pdf.CellFormat(80, 4.5, tr("Coordinación Programa EDUCCA"), "", 1, "C", false, 0, "")
	pdf.SetTextColor(100, 116, 139)
	pdf.SetFont("Helvetica", "", 8.5)
	pdf.SetXY(134, 181)
	pdf.CellFormat(80, 4, tr("Certificación Ambiental Municipal"), "", 1, "C", false, 0, "")

	// QR Code verification box (bottom right)
	imgOpt := fpdf.ImageOptions{ImageType: "PNG", ReadDpi: true}
	pdf.RegisterImageOptionsReader("qr_verificacion", imgOpt, bytes.NewReader(qrPNG))
	pdf.SetFillColor(255, 255, 255)
	pdf.SetDrawColor(23, 107, 83)
	pdf.SetLineWidth(0.35)
	pdf.Rect(236, 150, 38, 38, "FD")
	pdf.ImageOptions("qr_verificacion", 238, 152, 34, 34, false, imgOpt, 0, "")

	pdf.SetTextColor(100, 116, 139)
	pdf.SetFont("Helvetica", "B", 7)
	pdf.SetXY(222, 189)
	pdf.CellFormat(62, 3.5, tr("CÓDIGO: "+data.CodigoVerificacion), "", 1, "C", false, 0, "")

	var buf bytes.Buffer
	if err := pdf.Output(&buf); err != nil {
		return nil, fmt.Errorf("failed to render PDF bytes: %w", err)
	}
	return buf.Bytes(), nil
}
