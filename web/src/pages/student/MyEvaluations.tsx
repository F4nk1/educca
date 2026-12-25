import React, { useEffect, useState, useCallback } from 'react';
import {
  ClipboardCheck,
  CalendarDays,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Play,
} from 'lucide-react';
import {
  evaluationService,
  MyEvaluationItem,
  EvaluationDetail,
  EvaluationSubmitResult,
} from '../../services/evaluationService';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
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

export const MyEvaluations: React.FC = () => {
  const [items, setItems] = useState<MyEvaluationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quiz taking modal
  const [activeEval, setActiveEval] = useState<EvaluationDetail | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<EvaluationSubmitResult | null>(null);

  const loadList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await evaluationService.listMyEvaluations();
      setItems(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar tus evaluaciones.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const handleOpenQuiz = async (sesionId: number) => {
    setError(null);
    setResult(null);
    setAnswers({});
    const detail = await evaluationService.getBySession(sesionId);
    if (!detail) {
      setError('No pudimos abrir esta evaluación en este momento.');
      return;
    }
    setActiveEval(detail);
  };

  const handleSubmit = async () => {
    if (!activeEval) return;
    const payload = activeEval.preguntas
      .filter(q => q.id && answers[q.id])
      .map(q => ({ pregunta_id: q.id!, opcion_id: answers[q.id!] }));

    if (payload.length < activeEval.preguntas.length) {
      setError('Responde todas las preguntas antes de enviar.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const res = await evaluationService.submitAttempt(activeEval.sesion_id, payload);
      setResult(res);
      await loadList();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar tu evaluación.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Evaluaciones</h1>
          <p className={styles.subtitle}>
            Rinde las evaluaciones de tus talleres y consulta tus calificaciones al instante.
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
            <span>Cargando evaluaciones...</span>
          </div>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <div className={styles.emptyState}>
            <ClipboardCheck size={42} color="#176B53" />
            <h2 className={styles.emptyTitle}>Aún no tienes evaluaciones asignadas</h2>
            <p className={styles.emptyText}>
              Cuando tu capacitador habilite una evaluación en tus talleres, aparecerá aquí.
            </p>
          </div>
        </Card>
      ) : (
        <div className={styles.grid}>
          {items.map(item => (
            <Card key={item.evaluacion_id}>
              <div className={styles.materialCard}>
                <div className={styles.cardTop}>
                  <div className={`${styles.iconBox} ${styles.iconFile}`}>
                    <ClipboardCheck size={20} />
                  </div>
                  <div className={styles.cardTitleGroup}>
                    <h3 className={styles.cardTitle}>{item.titulo}</h3>
                    <div className={styles.cardMeta}>{item.sesion_titulo}</div>
                  </div>
                  {item.aprobado ? (
                    <Badge variant="success" withDot>
                      Aprobado
                    </Badge>
                  ) : item.intentos_usados > 0 ? (
                    <Badge variant="danger" withDot>
                      Desaprobado
                    </Badge>
                  ) : (
                    <Badge variant="warning" withDot>
                      Pendiente
                    </Badge>
                  )}
                </div>

                <div className={styles.cardMeta} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={13} />
                    {item.organizacion_nombre}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <CalendarDays size={13} />
                    {formatDate(item.fecha_inicio)}
                  </span>
                  <span>
                    Intentos: <strong>{item.intentos_usados} / {item.max_intentos}</strong> · Nota mínima: <strong>{item.nota_minima.toFixed(2)}</strong>
                  </span>
                  {item.mejor_nota !== undefined && (
                    <span>
                      Tu mejor nota: <strong>{item.mejor_nota.toFixed(2)} / 20</strong>
                    </span>
                  )}
                </div>

                {!item.puede_rendir && item.motivo_no_disponible && (
                  <div className={styles.infoBanner} style={{ padding: '8px 12px', fontSize: '0.75rem' }}>
                    <Clock size={14} />
                    <span>{item.motivo_no_disponible}</span>
                  </div>
                )}

                <div className={styles.actions}>
                  {item.puede_rendir && (
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Play size={14} />}
                      onClick={() => handleOpenQuiz(item.sesion_id)}
                    >
                      {item.intentos_usados > 0 ? 'Volver a intentar' : 'Rendir evaluación'}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(activeEval)}
        onClose={() => setActiveEval(null)}
        title={activeEval?.titulo || 'Evaluación'}
        footer={
          result ? (
            <Button variant="primary" onClick={() => setActiveEval(null)}>
              Cerrar
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setActiveEval(null)}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Enviando...' : 'Enviar respuestas'}
              </Button>
            </>
          )
        }
      >
        {result ? (
          <div className={styles.emptyState} style={{ padding: '16px 8px' }}>
            {result.intento.aprobado ? (
              <CheckCircle2 size={48} color="#16A34A" />
            ) : (
              <XCircle size={48} color="#DC2626" />
            )}
            <h3 className={styles.emptyTitle}>
              {result.intento.aprobado ? '¡Aprobaste la evaluación!' : 'No alcanzaste la nota mínima'}
            </h3>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: '#153B2F' }}>
              {result.intento.calificacion.toFixed(2)} / 20
            </p>
            <p className={styles.emptyText}>
              Puntaje: {result.intento.puntaje_obtenido} de {result.intento.puntaje_total} · Mejor nota guardada: {result.mejor_nota.toFixed(2)} / 20 · Intentos restantes: {result.intentos_restantes}
            </p>
          </div>
        ) : (
          <div className={styles.formStack}>
            {activeEval?.instrucciones && (
              <p className={styles.description}>{activeEval.instrucciones}</p>
            )}
            {activeEval?.preguntas.map((q, idx) => (
              <div
                key={q.id}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <strong>
                  {idx + 1}. {q.enunciado}
                </strong>
                {q.opciones.map(opt => (
                  <label
                    key={opt.id}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.875rem', cursor: 'pointer' }}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={Boolean(q.id && answers[q.id] === opt.id)}
                      onChange={() => {
                        if (q.id && opt.id) {
                          setAnswers(prev => ({ ...prev, [q.id!]: opt.id! }));
                        }
                      }}
                    />
                    <span>{opt.texto}</span>
                  </label>
                ))}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};
