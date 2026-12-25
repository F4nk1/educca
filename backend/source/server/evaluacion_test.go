package server

import (
	"testing"

	"github.com/F4nk1/educca/backend/source/model"
)

func TestValidateEvaluacionRequest(t *testing.T) {
	valid := &model.EvaluacionUpsertRequest{
		Titulo:      "Evaluación de Segregación",
		NotaMinima:  14.0,
		MaxIntentos: 2,
		Activa:      true,
		Preguntas: []model.EvaluacionUpsertQuestion{
			{
				Enunciado: "¿Qué va en el contenedor marrón?",
				Puntaje:   1,
				Opciones: []model.EvaluacionUpsertOption{
					{Texto: "Orgánicos", EsCorrecta: true},
					{Texto: "Pilas", EsCorrecta: false},
				},
			},
		},
	}
	if err := validateEvaluacionRequest(valid); err != nil {
		t.Fatalf("expected valid quiz, got error: %v", err)
	}

	noCorrect := *valid
	noCorrect.Preguntas = []model.EvaluacionUpsertQuestion{
		{
			Enunciado: "Pregunta sin correcta",
			Puntaje:   1,
			Opciones: []model.EvaluacionUpsertOption{
				{Texto: "A", EsCorrecta: false},
				{Texto: "B", EsCorrecta: false},
			},
		},
	}
	if err := validateEvaluacionRequest(&noCorrect); err == nil {
		t.Fatal("expected quiz without correct answer to be rejected")
	}
}
