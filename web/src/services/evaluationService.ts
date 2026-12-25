import { apiClient } from './apiClient';
import { authService } from './authService';

export interface EvaluationOption {
  id?: number;
  pregunta_id?: number;
  texto: string;
  es_correcta?: boolean;
}

export interface EvaluationQuestion {
  id?: number;
  enunciado: string;
  puntaje: number;
  orden?: number;
  opciones: EvaluationOption[];
}

export interface EvaluationAttempt {
  id: number;
  evaluacion_id: number;
  persona_id?: number;
  participante_nombre?: string;
  participante_dni?: string;
  numero_intento: number;
  puntaje_obtenido: number;
  puntaje_total: number;
  calificacion: number;
  aprobado: boolean;
  enviado_en: string;
}

export interface EvaluationDetail {
  id: number;
  sesion_id: number;
  titulo: string;
  instrucciones?: string;
  nota_minima: number;
  max_intentos: number;
  habilitada_desde?: string;
  habilitada_hasta?: string;
  activa: boolean;
  preguntas: EvaluationQuestion[];
  intentos_usados: number;
  intentos_restantes: number;
  mejor_nota?: number;
  aprobado: boolean;
  puede_rendir: boolean;
  motivo_no_disponible?: string;
  mis_intentos?: EvaluationAttempt[];
}

export interface MyEvaluationItem {
  evaluacion_id: number;
  sesion_id: number;
  sesion_titulo: string;
  organizacion_nombre: string;
  fecha_inicio: string;
  titulo: string;
  nota_minima: number;
  max_intentos: number;
  intentos_usados: number;
  intentos_restantes: number;
  mejor_nota?: number;
  aprobado: boolean;
  habilitada_desde?: string;
  habilitada_hasta?: string;
  activa: boolean;
  puede_rendir: boolean;
  motivo_no_disponible?: string;
}

export interface EvaluationSubmitResult {
  intento: EvaluationAttempt;
  intentos_restantes: number;
  mejor_nota: number;
  nota_minima: number;
}

export interface EvaluationUpsertPayload {
  titulo: string;
  instrucciones?: string;
  nota_minima: number;
  max_intentos: number;
  habilitada_desde?: string | null;
  habilitada_hasta?: string | null;
  activa: boolean;
  preguntas: {
    enunciado: string;
    puntaje: number;
    opciones: { texto: string; es_correcta: boolean }[];
  }[];
}

export const evaluationService = {
  async getBySession(sesionId: number | string): Promise<EvaluationDetail | null> {
    if (authService.isDemo()) {
      return null;
    }
    try {
      return await apiClient.get<EvaluationDetail>(`/sesiones/${sesionId}/evaluacion`);
    } catch {
      return null;
    }
  },

  async saveEvaluation(sesionId: number | string, payload: EvaluationUpsertPayload): Promise<{ id: number }> {
    return apiClient.put<{ id: number }>(`/sesiones/${sesionId}/evaluacion`, payload);
  },

  async getResults(sesionId: number | string): Promise<EvaluationAttempt[]> {
    if (authService.isDemo()) {
      return [];
    }
    return apiClient.get<EvaluationAttempt[]>(`/sesiones/${sesionId}/evaluacion/resultados`);
  },

  async listMyEvaluations(): Promise<MyEvaluationItem[]> {
    if (authService.isDemo()) {
      return [];
    }
    return apiClient.get<MyEvaluationItem[]>('/mi/evaluaciones');
  },

  async submitAttempt(
    sesionId: number | string,
    respuestas: { pregunta_id: number; opcion_id: number }[]
  ): Promise<EvaluationSubmitResult> {
    return apiClient.post<EvaluationSubmitResult>(`/sesiones/${sesionId}/evaluacion/intentos`, {
      respuestas,
    });
  },
};
