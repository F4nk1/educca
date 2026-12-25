import { apiClient, ApiError } from './apiClient';
import { authService } from './authService';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://educca.cocorium.online/api/v1';

export type MaterialTipo =
  | 'MATERIAL_DIDACTICO'
  | 'FOTO_EVIDENCIA'
  | 'PADRON_FIRMADO'
  | 'ACTA';

export interface SessionMaterial {
  id: number;
  sesion_id: number;
  tipo: MaterialTipo;
  titulo: string;
  descripcion?: string;
  origen: 'ARCHIVO' | 'ENLACE';
  url_archivo: string;
  nombre_archivo?: string;
  mime_type?: string;
  tamano_bytes?: number;
  creado_en: string;
  actualizado_en: string;
}

export interface StudentMaterial {
  id: number;
  sesion_id: number;
  sesion_titulo: string;
  organizacion_nombre: string;
  fecha_inicio: string;
  tipo: MaterialTipo;
  titulo: string;
  descripcion?: string;
  origen: 'ARCHIVO' | 'ENLACE';
  url_archivo: string;
  nombre_archivo?: string;
  mime_type?: string;
  tamano_bytes?: number;
  creado_en: string;
}

const DEMO_MATERIALS: SessionMaterial[] = [
  {
    id: 1,
    sesion_id: 1,
    tipo: 'MATERIAL_DIDACTICO',
    titulo: 'Guía básica de segregación de residuos',
    descripcion: 'Orientaciones prácticas para separar residuos orgánicos, reciclables y no aprovechables.',
    origen: 'ENLACE',
    url_archivo: 'https://www.gob.pe/minam',
    creado_en: '2026-12-15T10:00:00-05:00',
    actualizado_en: '2026-12-15T10:00:00-05:00',
  },
];

export const formatFileSize = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const materialService = {
  async listBySession(sesionId: number | string): Promise<SessionMaterial[]> {
    if (authService.isDemo()) {
      return DEMO_MATERIALS;
    }
    return apiClient.get<SessionMaterial[]>(`/sesiones/${sesionId}/archivos`);
  },

  async listMyMaterials(): Promise<StudentMaterial[]> {
    if (authService.isDemo()) {
      return DEMO_MATERIALS.map(m => ({
        ...m,
        sesion_titulo: 'Segregación de Residuos Sólidos en la Fuente',
        organizacion_nombre: 'Mercado Central San Pedro',
        fecha_inicio: '2026-11-20T09:00:00-05:00',
      }));
    }
    return apiClient.get<StudentMaterial[]>('/mi/materiales');
  },

  async createLink(
    sesionId: number | string,
    payload: { tipo: MaterialTipo; titulo: string; descripcion?: string; url_archivo: string }
  ): Promise<{ id: number }> {
    return apiClient.post<{ id: number }>(`/sesiones/${sesionId}/archivos`, payload);
  },

  async uploadFile(
    sesionId: number | string,
    payload: { tipo: MaterialTipo; titulo: string; descripcion?: string; file: File }
  ): Promise<{ id: number }> {
    const token = apiClient.getAccessToken();
    const formData = new FormData();
    formData.append('tipo', payload.tipo);
    formData.append('titulo', payload.titulo);
    if (payload.descripcion) {
      formData.append('descripcion', payload.descripcion);
    }
    formData.append('file', payload.file);

    const response = await fetch(`${API_BASE_URL}/sesiones/${sesionId}/archivos/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });

    if (!response.ok) {
      let msg = 'No se pudo subir el archivo. Revisa el formato y el tamaño.';
      try {
        const data = await response.json();
        if (data?.error || data?.message) {
          msg = data.error || data.message;
        }
      } catch {
        // Keep default message
      }
      throw new ApiError(response.status, msg);
    }

    return response.json();
  },

  async updateMaterial(
    sesionId: number | string,
    archivoId: number,
    payload: { tipo: MaterialTipo; titulo: string; descripcion?: string; url_archivo?: string }
  ): Promise<void> {
    await apiClient.put(`/sesiones/${sesionId}/archivos/${archivoId}`, payload);
  },

  async deleteMaterial(sesionId: number | string, archivoId: number): Promise<void> {
    await apiClient.delete(`/sesiones/${sesionId}/archivos/${archivoId}`);
  },

  async downloadFile(sesionId: number | string, archivoId: number, fileName?: string): Promise<void> {
    const token = apiClient.getAccessToken();
    const response = await fetch(
      `${API_BASE_URL}/sesiones/${sesionId}/archivos/${archivoId}/descargar`,
      {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );

    if (!response.ok) {
      let msg = 'No se pudo descargar el archivo en este momento.';
      try {
        const data = await response.json();
        if (data?.error || data?.message) {
          msg = data.error || data.message;
        }
      } catch {
        // Keep default message
      }
      throw new ApiError(response.status, msg);
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || `material-${archivoId}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
