import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  FileText,
  Link as LinkIcon,
  Upload,
  Plus,
  Download,
  ExternalLink,
  Edit2,
  Trash2,
  AlertCircle,
  Loader2,
  Lock,
  BookOpen,
} from 'lucide-react';
import { workshopService } from '../../services/workshopService';
import {
  materialService,
  SessionMaterial,
  MaterialTipo,
  formatFileSize,
} from '../../services/materialService';
import { SessionItem } from '../../models/types';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import styles from './MaterialsPage.module.css';

const TIPO_LABELS: Record<MaterialTipo, string> = {
  MATERIAL_DIDACTICO: 'Guía o material',
  FOTO_EVIDENCIA: 'Foto',
  PADRON_FIRMADO: 'Padrón firmado',
  ACTA: 'Acta',
};

export const MaterialsPage: React.FC = () => {
  const { user, isCoordinator } = useAuth();
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [materials, setMaterials] = useState<SessionMaterial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [modalMode, setModalMode] = useState<'UPLOAD' | 'LINK' | 'EDIT' | null>(null);
  const [editingItem, setEditingItem] = useState<SessionMaterial | null>(null);
  const [formTipo, setFormTipo] = useState<MaterialTipo>('MATERIAL_DIDACTICO');
  const [formTitulo, setFormTitulo] = useState('');
  const [formDescripcion, setFormDescripcion] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formFile, setFormFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete modal
  const [deletingItem, setDeletingItem] = useState<SessionMaterial | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadSessions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await workshopService.getSessions();
      const visible = isCoordinator
        ? list
        : list.filter(s => String(s.capacitadorId) === String(user?.id));
      setSessions(visible);
      if (visible.length > 0) {
        setSelectedSessionId(prev => prev || visible[0].id);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No pudimos cargar los talleres.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isCoordinator, user?.id]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const activeSession = useMemo(
    () => sessions.find(s => s.id === selectedSessionId) || null,
    [sessions, selectedSessionId]
  );

  const isClosed = Boolean(
    activeSession &&
      (activeSession.estado === 'VALIDADA' || activeSession.estado === 'CANCELADA')
  );

  const loadMaterials = useCallback(async (sesionId: string) => {
    if (!sesionId) {
      setMaterials([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const list = await materialService.listBySession(sesionId);
      setMaterials(list);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No pudimos cargar los materiales.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSessionId) {
      loadMaterials(selectedSessionId);
    }
  }, [selectedSessionId, loadMaterials]);

  const openModal = (mode: 'UPLOAD' | 'LINK' | 'EDIT', item?: SessionMaterial) => {
    setModalMode(mode);
    setFormError(null);
    setFormFile(null);
    if (mode === 'EDIT' && item) {
      setEditingItem(item);
      setFormTipo(item.tipo);
      setFormTitulo(item.titulo);
      setFormDescripcion(item.descripcion || '');
      setFormUrl(item.origen === 'ENLACE' ? item.url_archivo : '');
    } else {
      setEditingItem(null);
      setFormTipo('MATERIAL_DIDACTICO');
      setFormTitulo('');
      setFormDescripcion('');
      setFormUrl('');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionId) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      if (modalMode === 'UPLOAD') {
        if (!formFile) {
          setFormError('Selecciona un archivo para continuar.');
          setIsSubmitting(false);
          return;
        }
        await materialService.uploadFile(selectedSessionId, {
          tipo: formTipo,
          titulo: formTitulo.trim(),
          descripcion: formDescripcion.trim() || undefined,
          file: formFile,
        });
      } else if (modalMode === 'LINK') {
        await materialService.createLink(selectedSessionId, {
          tipo: formTipo,
          titulo: formTitulo.trim(),
          descripcion: formDescripcion.trim() || undefined,
          url_archivo: formUrl.trim(),
        });
      } else if (modalMode === 'EDIT' && editingItem) {
        await materialService.updateMaterial(selectedSessionId, editingItem.id, {
          tipo: formTipo,
          titulo: formTitulo.trim(),
          descripcion: formDescripcion.trim() || undefined,
          url_archivo: editingItem.origen === 'ENLACE' ? formUrl.trim() : undefined,
        });
      }

      setModalMode(null);
      await loadMaterials(selectedSessionId);
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo guardar el material.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem || !selectedSessionId) return;
    setIsDeleting(true);
    setError(null);
    try {
      await materialService.deleteMaterial(selectedSessionId, deletingItem.id);
      setDeletingItem(null);
      await loadMaterials(selectedSessionId);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo retirar el material.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownload = async (item: SessionMaterial) => {
    try {
      await materialService.downloadFile(
        selectedSessionId,
        item.id,
        item.nombre_archivo || item.titulo
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo descargar el archivo.'
      );
    }
  };

  return (
    <div className={styles.pageContainer}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Materiales</h1>
          <p className={styles.subtitle}>
            Publica y organiza guías prácticas, documentos y enlaces para cada taller.
          </p>
        </div>
        {activeSession && !isClosed && (
          <div className={styles.headerActions}>
            <Button
              variant="outline"
              icon={<LinkIcon size={16} />}
              onClick={() => openModal('LINK')}
            >
              Agregar enlace
            </Button>
            <Button
              variant="primary"
              icon={<Upload size={16} />}
              onClick={() => openModal('UPLOAD')}
            >
              Subir archivo
            </Button>
          </div>
        )}
      </div>

      {sessions.length > 0 && (
        <div className={styles.selectorRow}>
          <Select
            label="Taller"
            value={selectedSessionId}
            onChange={e => setSelectedSessionId(e.target.value)}
            options={sessions.map(s => ({
              value: s.id,
              label: `${s.tallerNombre} — ${s.sedeNombre}`,
            }))}
          />
        </div>
      )}

      {isClosed && activeSession && (
        <div className={styles.infoBanner}>
          <Lock size={16} />
          <span>
            Este taller ya está cerrado o cancelado. Puedes consultar los materiales publicados, pero no agregar ni retirar nuevos.
          </span>
        </div>
      )}

      {error && (
        <div className={styles.errorBox}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <Card>
          <div className={styles.emptyState}>
            <Loader2 size={28} />
            <span>Cargando materiales...</span>
          </div>
        </Card>
      ) : sessions.length === 0 ? (
        <Card>
          <div className={styles.emptyState}>
            <BookOpen size={42} color="#176B53" />
            <h2 className={styles.emptyTitle}>No tienes talleres asignados</h2>
            <p className={styles.emptyText}>
              Cuando tengas talleres asignados, podrás compartir guías y enlaces con tus participantes aquí.
            </p>
          </div>
        </Card>
      ) : materials.length === 0 ? (
        <Card>
          <div className={styles.emptyState}>
            <FileText size={42} color="#176B53" />
            <h2 className={styles.emptyTitle}>Aún no hay materiales en este taller</h2>
            <p className={styles.emptyText}>
              Comparte una guía en PDF, un documento o un enlace educativo para que los participantes puedan consultarlo.
            </p>
            {!isClosed && (
              <div className={styles.headerActions}>
                <Button
                  variant="primary"
                  icon={<Plus size={16} />}
                  onClick={() => openModal('UPLOAD')}
                >
                  Subir primer archivo
                </Button>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <div className={styles.grid}>
          {materials.map(item => (
            <Card key={item.id}>
              <div className={styles.materialCard}>
                <div className={styles.cardTop}>
                  <div
                    className={`${styles.iconBox} ${
                      item.origen === 'ARCHIVO' ? styles.iconFile : styles.iconLink
                    }`}
                  >
                    {item.origen === 'ARCHIVO' ? (
                      <FileText size={20} />
                    ) : (
                      <LinkIcon size={20} />
                    )}
                  </div>
                  <div className={styles.cardTitleGroup}>
                    <h3 className={styles.cardTitle}>
                      {item.titulo || item.nombre_archivo || 'Material educativo'}
                    </h3>
                    <div className={styles.cardMeta}>
                      {TIPO_LABELS[item.tipo]}
                      {item.tamano_bytes ? ` · ${formatFileSize(item.tamano_bytes)}` : ''}
                    </div>
                  </div>
                  <Badge variant={item.origen === 'ARCHIVO' ? 'primary' : 'info'}>
                    {item.origen === 'ARCHIVO' ? 'Archivo' : 'Enlace'}
                  </Badge>
                </div>

                {item.descripcion && (
                  <p className={styles.description}>{item.descripcion}</p>
                )}

                <div className={styles.actions}>
                  {item.origen === 'ARCHIVO' ? (
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Download size={14} />}
                      onClick={() => handleDownload(item)}
                    >
                      Descargar
                    </Button>
                  ) : (
                    <a href={item.url_archivo} target="_blank" rel="noopener noreferrer">
                      <Button variant="primary" size="sm" icon={<ExternalLink size={14} />}>
                        Abrir enlace
                      </Button>
                    </a>
                  )}

                  {!isClosed && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<Edit2 size={14} />}
                        onClick={() => openModal('EDIT', item)}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<Trash2 size={14} />}
                        onClick={() => setDeletingItem(item)}
                      >
                        Retirar
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Upload / Link / Edit Modal */}
      <Modal
        isOpen={modalMode !== null}
        onClose={() => setModalMode(null)}
        title={
          modalMode === 'UPLOAD'
            ? 'Subir archivo'
            : modalMode === 'LINK'
              ? 'Agregar enlace'
              : 'Editar material'
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setModalMode(null)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="material-form"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Guardando...' : 'Guardar'}
            </Button>
          </>
        }
      >
        <form id="material-form" className={styles.formStack} onSubmit={handleSave}>
          {formError && (
            <div className={styles.errorBox}>
              <AlertCircle size={16} />
              <span>{formError}</span>
            </div>
          )}

          <Select
            label="Categoría"
            value={formTipo}
            onChange={e => setFormTipo(e.target.value as MaterialTipo)}
            options={[
              { value: 'MATERIAL_DIDACTICO', label: 'Guía o material educativo' },
              { value: 'ACTA', label: 'Acta' },
              { value: 'PADRON_FIRMADO', label: 'Padrón firmado' },
              { value: 'FOTO_EVIDENCIA', label: 'Foto del taller' },
            ]}
          />

          <Input
            label="Título"
            placeholder="Ej. Guía práctica de reciclaje"
            value={formTitulo}
            onChange={e => setFormTitulo(e.target.value)}
            required
          />

          <Input
            label="Descripción (opcional)"
            placeholder="Breve detalle de lo que contiene este material"
            value={formDescripcion}
            onChange={e => setFormDescripcion(e.target.value)}
          />

          {modalMode === 'UPLOAD' && (
            <label className={styles.fileDropLabel}>
              <span>Archivo</span>
              <input
                type="file"
                className={styles.fileInput}
                accept=".pdf,.png,.jpg,.jpeg,.docx,.pptx,.xlsx"
                onChange={e => setFormFile(e.target.files?.[0] || null)}
                required
              />
              <span className={styles.helperText}>
                Formatos permitidos: PDF, imágenes (JPG/PNG) o documentos Office. Máximo 10 MB.
              </span>
            </label>
          )}

          {(modalMode === 'LINK' ||
            (modalMode === 'EDIT' && editingItem?.origen === 'ENLACE')) && (
            <Input
              label="Dirección del enlace"
              type="url"
              placeholder="https://..."
              value={formUrl}
              onChange={e => setFormUrl(e.target.value)}
              required
            />
          )}
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Retirar material"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingItem(null)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? 'Retirando...' : 'Sí, retirar'}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, color: '#334155' }}>
          ¿Deseas retirar <strong>{deletingItem?.titulo}</strong> de este taller?
        </p>
      </Modal>
    </div>
  );
};
