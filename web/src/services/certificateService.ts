import { apiClient, ApiError } from './apiClient';
import { authService } from './authService';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://educca.cocorium.online/api/v1';

export interface MyCertificateItem {
  sesion_id: number;
  sesion_titulo: string;
  eje_tematico: string;
  modalidad: string;
  organizacion_nombre: string;
  fecha_inicio: string;
  duracion_minutos: number;
  sesion_estado: string;
  tiene_asistencia: boolean;
  calificacion: number | null;
  nota_minima: number;
  habilitado: boolean;
  motivo_no_habilitado: string;
  certificado_id: number | null;
  codigo_verificacion: string | null;
  certificado_estado: string | null;
  emitido_en: string | null;
}

export interface CoordinatorCertificateItem extends MyCertificateItem {
  persona_id: number;
  participante_nombre: string;
  participante_dni: string;
}

export interface CertificateVerification {
  codigo_verificacion: string;
  estado: 'VIGENTE' | 'REVOCADO';
  titular: string;
  sesion_titulo: string;
  eje_tematico: string;
  modalidad: string;
  organizacion_nombre: string;
  fecha_inicio: string;
  duracion_minutos: number;
  calificacion_final: number;
  emitido_en: string;
  motivo_revocacion?: string;
}

const DEMO_PARTICIPANT_CERTIFICATES: CoordinatorCertificateItem[] = [
  {
    sesion_id: 1,
    persona_id: 101,
    participante_nombre: 'Rosa Elena Huamán Quispe',
    participante_dni: '45821930',
    sesion_titulo: 'Segregación y reciclaje en mercados',
    eje_tematico: 'SEGREGACION_RECICLA',
    modalidad: 'PRESENCIAL',
    organizacion_nombre: 'Mercado Central San Pedro',
    fecha_inicio: '2026-12-10T10:00:00-05:00',
    duracion_minutos: 120,
    sesion_estado: 'VALIDADA',
    tiene_asistencia: true,
    calificacion: 17.5,
    nota_minima: 14.0,
    habilitado: true,
    motivo_no_habilitado: '',
    certificado_id: 1,
    codigo_verificacion: 'EDU-2026-DEMO1234',
    certificado_estado: 'VIGENTE',
    emitido_en: '2026-12-12T09:00:00-05:00',
  },
  {
    sesion_id: 2,
    persona_id: 102,
    participante_nombre: 'Carlos Alberto Mendoza Paredes',
    participante_dni: '70419285',
    sesion_titulo: 'Compostaje de residuos orgánicos',
    eje_tematico: 'COMPOSTAJE',
    modalidad: 'PRESENCIAL',
    organizacion_nombre: 'Local Comunal Wanchaq',
    fecha_inicio: '2026-12-18T15:00:00-05:00',
    duracion_minutos: 90,
    sesion_estado: 'VALIDADA',
    tiene_asistencia: true,
    calificacion: 12.0,
    nota_minima: 14.0,
    habilitado: false,
    motivo_no_habilitado: 'Nota por debajo del mínimo (12.00 de 20)',
    certificado_id: null,
    codigo_verificacion: null,
    certificado_estado: null,
    emitido_en: null,
  },
  {
    sesion_id: 1,
    persona_id: 103,
    participante_nombre: 'Lucía Fernanda Flores Ccama',
    participante_dni: '73104829',
    sesion_titulo: 'Segregación y reciclaje en mercados',
    eje_tematico: 'SEGREGACION_RECICLA',
    modalidad: 'PRESENCIAL',
    organizacion_nombre: 'Mercado Central San Pedro',
    fecha_inicio: '2026-12-10T10:00:00-05:00',
    duracion_minutos: 120,
    sesion_estado: 'VALIDADA',
    tiene_asistencia: true,
    calificacion: 16.0,
    nota_minima: 14.0,
    habilitado: true,
    motivo_no_habilitado: '',
    certificado_id: 2,
    codigo_verificacion: 'EDU-2026-DEMO5678',
    certificado_estado: 'VIGENTE',
    emitido_en: '2026-12-12T09:15:00-05:00',
  },
  {
    sesion_id: 3,
    persona_id: 104,
    participante_nombre: 'Jorge Luis Condori Mamani',
    participante_dni: '41290856',
    sesion_titulo: 'Ecoeficiencia en el hogar y comercio',
    eje_tematico: 'ECOEFICIENCIA',
    modalidad: 'PRESENCIAL',
    organizacion_nombre: 'Mercado Ttio',
    fecha_inicio: '2026-12-22T09:00:00-05:00',
    duracion_minutos: 90,
    sesion_estado: 'EJECUTADA',
    tiene_asistencia: true,
    calificacion: null,
    nota_minima: 14.0,
    habilitado: false,
    motivo_no_habilitado: 'Falta confirmar el cierre del taller',
    certificado_id: null,
    codigo_verificacion: null,
    certificado_estado: null,
    emitido_en: null,
  },
];

export const certificateService = {
  async getMyCertificates(): Promise<MyCertificateItem[]> {
    if (authService.isDemo()) {
      return DEMO_PARTICIPANT_CERTIFICATES.slice(0, 2);
    }
    return apiClient.get<MyCertificateItem[]>('/mi/certificados');
  },

  async getCoordinatorCertificates(): Promise<CoordinatorCertificateItem[]> {
    if (authService.isDemo()) {
      return DEMO_PARTICIPANT_CERTIFICATES;
    }
    return apiClient.get<CoordinatorCertificateItem[]>('/certificados');
  },

  async verifyCertificate(codigo: string): Promise<CertificateVerification> {
    const demoMatch = DEMO_PARTICIPANT_CERTIFICATES.find(
      item =>
        item.codigo_verificacion &&
        item.codigo_verificacion.toUpperCase() === codigo.trim().toUpperCase()
    );
    if (demoMatch && demoMatch.codigo_verificacion) {
      return {
        codigo_verificacion: demoMatch.codigo_verificacion,
        estado: 'VIGENTE',
        titular: demoMatch.participante_nombre,
        sesion_titulo: demoMatch.sesion_titulo,
        eje_tematico: demoMatch.eje_tematico,
        modalidad: demoMatch.modalidad,
        organizacion_nombre: demoMatch.organizacion_nombre,
        fecha_inicio: demoMatch.fecha_inicio,
        duracion_minutos: demoMatch.duracion_minutos,
        calificacion_final: demoMatch.calificacion ?? 0,
        emitido_en: demoMatch.emitido_en || demoMatch.fecha_inicio,
      };
    }

    const cleanCode = encodeURIComponent(codigo.trim());
    const response = await fetch(`${API_BASE_URL}/certificados/verificar/${cleanCode}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      let msg = 'No encontramos una constancia con ese código.';
      try {
        const data = await response.json();
        if (data?.error || data?.message) {
          msg = data.error || data.message;
        }
      } catch {
        // Keep friendly default message
      }
      throw new ApiError(response.status, msg);
    }

    return response.json();
  },

  async downloadCertificatePdf(
    sesionId: number,
    codigo?: string | null,
    personaId?: number
  ): Promise<void> {
    if (authService.isDemo()) {
      throw new ApiError(
        400,
        'La descarga de la constancia está disponible cuando ingresas con tu cuenta registrada.'
      );
    }

    const token = apiClient.getAccessToken();
    if (!token) {
      throw new ApiError(401, 'Por favor inicia sesión para descargar el certificado.');
    }

    const query = personaId ? `?persona_id=${personaId}` : '';
    const response = await fetch(`${API_BASE_URL}/sesiones/${sesionId}/certificado/pdf${query}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      let msg = 'No se pudo descargar el certificado en este momento.';
      try {
        const data = await response.json();
        if (data?.error || data?.message) {
          msg = data.error || data.message;
        }
      } catch {
        // Keep friendly default message
      }
      throw new ApiError(response.status, msg);
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = codigo ? `certificado-${codigo}.pdf` : `certificado-taller-${sesionId}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
