package config

type Server struct {
	Port                 string   `json:"port"`
	Env                  string   `json:"env"`
	AccessSecret         string   `json:"-"`
	RefreshSecret        string   `json:"-"`
	QRSecret             string   `json:"-"`
	QRTTLSeconds         int      `json:"qr_ttl_seconds"`
	PrivacyPolicyVersion string   `json:"privacy_policy_version"`
	PublicWebURL         string   `json:"public_web_url"`
	CertMinGrade         float64  `json:"cert_min_grade"`
	UploadsDir           string   `json:"uploads_dir"`
	MaxUploadBytes       int64    `json:"max_upload_bytes"`
	AllowedOrigins       []string `json:"allowed_origins"`
}
