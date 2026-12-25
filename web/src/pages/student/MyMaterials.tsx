import React, { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  Link as LinkIcon,
  Download,
  ExternalLink,
  CalendarDays,
  MapPin,
  AlertCircle,
  Loader2,
  BookOpen,
} from 'lucide-react';
import {
  materialService,
  StudentMaterial,
  formatFileSize,
} from '../../services/materialService';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import styles from '../trainer/MaterialsPage.module.css';

const formatDate = (iso: string): string => {
  try {
    return new Date(iso).toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
};

export const MyMaterials: React.FC = () => {
  const [items, setItems] = useState<StudentMaterial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMaterials = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await materialService.listMyMaterials();
      setItems(list);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No pudimos cargar los materiales.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  const handleDownload = async (item: StudentMaterial) => {
    try {
      await materialService.downloadFile(
        item.sesion_id,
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
            Consulta y descarga las guías y enlaces de los talleres en los que participas.
          </p>
        </div>
      </div>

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
      ) : items.length === 0 ? (
        <Card>
          <div className={styles.emptyState}>
            <BookOpen size={42} color="#176B53" />
            <h2 className={styles.emptyTitle}>Aún no tienes materiales disponibles</h2>
            <p className={styles.emptyText}>
              Cuando tu capacitador comparta guías o enlaces en tus talleres, aparecerán aquí.
            </p>
          </div>
        </Card>
      ) : (
        <div className={styles.grid}>
          {items.map(item => (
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
                      {item.sesion_titulo}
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

                <div className={styles.cardMeta} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={13} />
                    {item.organizacion_nombre}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <CalendarDays size={13} />
                    {formatDate(item.fecha_inicio)}
                  </span>
                </div>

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
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
