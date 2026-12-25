import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Download,
  ExternalLink,
  CalendarDays,
  MapPin,
  Clock,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Search,
} from 'lucide-react';
import {
  certificateService,
  MyCertificateItem,
  CoordinatorCertificateItem,
} from '../../services/certificateService';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { Table } from '../../components/ui/Table';
import styles from './MyCertificates.module.css';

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

export const MyCertificates: React.FC = () => {
  const { isCoordinator, isTrainer } = useAuth();
  const isStaffListView = isCoordinator || isTrainer;
  const canDownloadOthers = isCoordinator;
  const [myItems, setMyItems] = useState<MyCertificateItem[]>([]);
  const [coordinatorItems, setCoordinatorItems] = useState<CoordinatorCertificateItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'READY' | 'PENDING'>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCertificates = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (isStaffListView) {
        const list = await certificateService.getCoordinatorCertificates();
        setCoordinatorItems(list);
      } else {
        const list = await certificateService.getMyCertificates();
        setMyItems(list);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar la lista de certificados. Intenta nuevamente.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isStaffListView]);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  const handleDownload = async (
    sesionId: number,
    codigo?: string | null,
    personaId?: number
  ) => {
    const key = `${sesionId}-${personaId || 'me'}`;
    setDownloadingKey(key);
    setError(null);
    try {
      await certificateService.downloadCertificatePdf(sesionId, codigo, personaId);
      await loadCertificates();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo descargar el certificado en este momento.'
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  const filteredCoordinatorItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return coordinatorItems.filter(item => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'READY' && item.habilitado) ||
        (statusFilter === 'PENDING' && !item.habilitado);

      if (!matchesStatus) return false;
      if (!term) return true;

      return (
        item.participante_nombre.toLowerCase().includes(term) ||
        item.participante_dni.toLowerCase().includes(term) ||
        item.sesion_titulo.toLowerCase().includes(term) ||
        item.organizacion_nombre.toLowerCase().includes(term)
      );
    });
  }, [coordinatorItems, searchTerm, statusFilter]);

  const totalCount = isStaffListView ? coordinatorItems.length : myItems.length;
  const readyCount = isStaffListView
    ? coordinatorItems.filter(i => i.habilitado).length
    : myItems.filter(i => i.habilitado).length;
  const pendingCount = totalCount - readyCount;

  return (
    <div className={styles.pageContainer}>
      <div className={styles.header}>
        <h1 className={styles.title}>Certificados</h1>
      </div>

      <div className={styles.summaryRow}>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>
            {isStaffListView ? 'Total de participaciones' : 'Talleres registrados'}
          </div>
          <div className={styles.summaryValue}>{totalCount}</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Listos para descargar</div>
          <div className={styles.summaryValue}>{readyCount}</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Pendientes</div>
          <div className={styles.summaryValue}>{pendingCount}</div>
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
            <span>Cargando certificados...</span>
          </div>
        </Card>
      ) : isStaffListView ? (
        <>
          <div className={styles.filtersBar}>
            <Input
              label="Buscar participante o taller"
              placeholder="Escribe un nombre, DNI o nombre del taller..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              icon={<Search size={16} />}
            />
            <Select
              label="Mostrar"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'ALL' | 'READY' | 'PENDING')}
              options={[
                { value: 'ALL', label: 'Todos los estados' },
                { value: 'READY', label: 'Listos para descargar' },
                { value: 'PENDING', label: 'Pendientes' },
              ]}
            />
          </div>

          {filteredCoordinatorItems.length === 0 ? (
            <Card>
              <div className={styles.emptyState}>
                <Award size={42} color="#176B53" />
                <h2 className={styles.emptyTitle}>No hay registros para mostrar</h2>
                <p className={styles.emptyText}>
                  A medida que los participantes asistan a tus talleres, aparecerán aquí para consultar o descargar sus certificados.
                </p>
              </div>
            </Card>
          ) : (
            <Table
              headers={['Participante', 'Taller', 'Fecha', 'Nota', 'Estado', 'Acciones']}
              isEmpty={filteredCoordinatorItems.length === 0}
              emptyMessage="No se encontraron participantes con ese filtro."
            >
              {filteredCoordinatorItems.map(item => {
                const key = `${item.sesion_id}-${item.persona_id}`;
                return (
                  <tr key={key}>
                    <td>
                      <div className={styles.participantCell}>
                        <span className={styles.participantName}>{item.participante_nombre}</span>
                        <span className={styles.participantDni}>DNI: {item.participante_dni}</span>
                      </div>
                    </td>
                    <td>
                      <div className={styles.workshopCell}>
                        <span>{item.sesion_titulo}</span>
                        <span className={styles.workshopVenue}>{item.organizacion_nombre}</span>
                      </div>
                    </td>
                    <td>{formatDate(item.fecha_inicio)}</td>
                    <td>
                      {item.calificacion !== null
                        ? `${item.calificacion.toFixed(2)} / 20`
                        : 'Pendiente'}
                    </td>
                    <td>
                      <div className={styles.statusCell}>
                        {item.habilitado ? (
                          <Badge variant="success" withDot>
                            Listo
                          </Badge>
                        ) : item.certificado_estado === 'REVOCADO' ? (
                          <Badge variant="danger" withDot>
                            Anulado
                          </Badge>
                        ) : (
                          <Badge variant="warning" withDot>
                            Pendiente
                          </Badge>
                        )}
                        {!item.habilitado && item.motivo_no_habilitado && (
                          <span className={styles.statusHint}>{item.motivo_no_habilitado}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        {canDownloadOthers && item.habilitado && (
                          <Button
                            variant="primary"
                            size="sm"
                            icon={<Download size={14} />}
                            disabled={downloadingKey === key}
                            onClick={() =>
                              handleDownload(
                                item.sesion_id,
                                item.codigo_verificacion,
                                item.persona_id
                              )
                            }
                          >
                            {downloadingKey === key ? 'Descargando...' : 'Descargar'}
                          </Button>
                        )}
                        {item.codigo_verificacion ? (
                          <Link to={`/verificar/${item.codigo_verificacion}`}>
                            <Button
                              variant="outline"
                              size="sm"
                              icon={<ExternalLink size={14} />}
                            >
                              Ver constancia
                            </Button>
                          </Link>
                        ) : (
                          !canDownloadOthers && (
                            <span className={styles.statusHint}>Solo lectura</span>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </Table>
          )}
        </>
      ) : myItems.length === 0 ? (
        <Card>
          <div className={styles.emptyState}>
            <Award size={44} color="#176B53" />
            <h2 className={styles.emptyTitle}>Aún no tienes certificados disponibles</h2>
            <p className={styles.emptyText}>
              Cuando participes y apruebes un taller, podrás descargar tu certificado desde esta pantalla.
            </p>
            <div className={styles.checklist}>
              <div className={styles.metaRow}>
                <CheckCircle2 size={15} />
                <span>Asiste al taller en el horario indicado.</span>
              </div>
              <div className={styles.metaRow}>
                <CheckCircle2 size={15} />
                <span>Aprueba la evaluación con nota mínima de 14.</span>
              </div>
              <div className={styles.metaRow}>
                <CheckCircle2 size={15} />
                <span>Espera la confirmación de cierre del taller.</span>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <div className={styles.grid}>
          {myItems.map(item => {
            const key = `${item.sesion_id}-me`;
            return (
              <Card key={item.sesion_id}>
                <div className={styles.certCard}>
                  <div className={styles.certTop}>
                    <h3 className={styles.certTitle}>{item.sesion_titulo}</h3>
                    {item.habilitado ? (
                      <Badge variant="success" withDot>
                        Listo
                      </Badge>
                    ) : item.certificado_estado === 'REVOCADO' ? (
                      <Badge variant="danger" withDot>
                        Anulado
                      </Badge>
                    ) : (
                      <Badge variant="warning" withDot>
                        Pendiente
                      </Badge>
                    )}
                  </div>

                  <div className={styles.metaList}>
                    <div className={styles.metaRow}>
                      <MapPin size={14} />
                      <span>{item.organizacion_nombre}</span>
                    </div>
                    <div className={styles.metaRow}>
                      <CalendarDays size={14} />
                      <span>
                        {formatDate(item.fecha_inicio)} · {item.duracion_minutos} min
                      </span>
                    </div>
                    <div className={styles.metaRow}>
                      <Award size={14} />
                      <span>
                        Calificación:{' '}
                        <strong>
                          {item.calificacion !== null
                            ? `${item.calificacion.toFixed(2)} / 20`
                            : 'Por registrar'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {!item.habilitado && item.motivo_no_habilitado && (
                    <div className={styles.reasonBox}>
                      <Clock size={14} />
                      <span>{item.motivo_no_habilitado}</span>
                    </div>
                  )}

                  <div className={styles.actions}>
                    {item.habilitado && (
                      <Button
                        variant="primary"
                        icon={<Download size={16} />}
                        disabled={downloadingKey === key}
                        onClick={() => handleDownload(item.sesion_id, item.codigo_verificacion)}
                      >
                        {downloadingKey === key ? 'Descargando...' : 'Descargar certificado'}
                      </Button>
                    )}

                    {item.codigo_verificacion && (
                      <Link to={`/verificar/${item.codigo_verificacion}`}>
                        <Button variant="outline" icon={<ExternalLink size={16} />}>
                          Ver constancia
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
