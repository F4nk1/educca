package server

import "testing"

func TestValidateSafeEducationalURL(t *testing.T) {
	valid := []string{
		"https://www.gob.pe/minam",
		"http://educca.cusco.gob.pe/guia.pdf",
		"https://youtube.com/watch?v=12345",
	}
	for _, u := range valid {
		if err := validateSafeEducationalURL(u); err != nil {
			t.Fatalf("expected valid URL %q, got error: %v", u, err)
		}
	}

	invalid := []string{
		"",
		"javascript:alert(1)",
		"data:text/html,<script>alert(1)</script>",
		"file:///etc/passwd",
		"ftp://example.com/file.pdf",
		"https://",
	}
	for _, u := range invalid {
		if err := validateSafeEducationalURL(u); err == nil {
			t.Fatalf("expected invalid URL %q to be rejected", u)
		}
	}
}

func TestValidateUploadedFileType(t *testing.T) {
	pdfMagic := []byte("%PDF-1.7\n%...")
	if ext, mime, err := validateUploadedFileType("guia.pdf", pdfMagic); err != nil || ext != ".pdf" || mime != "application/pdf" {
		t.Fatalf("expected valid pdf, got ext=%q mime=%q err=%v", ext, mime, err)
	}

	if _, _, err := validateUploadedFileType("script.sh", []byte("#!/bin/sh\necho hi")); err == nil {
		t.Fatal("expected .sh file to be rejected")
	}

	if _, _, err := validateUploadedFileType("fake.pdf", []byte("<html>not a pdf</html>")); err == nil {
		t.Fatal("expected disguised HTML with .pdf extension to be rejected")
	}
}
