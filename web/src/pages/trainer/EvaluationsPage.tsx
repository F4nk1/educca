import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Trash2,
  Save,
  ClipboardList,
  AlertCircle,
  CheckCircle2,
  Loader2,
  BarChart3,
} from 'lucide-react';
import { workshopService } from '../../services/workshopService';
import {
  evaluationService,
  EvaluationAttempt,
} from '../../services/evaluationService';
import { SessionItem } from '../../models/types';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Table } from '../../components/ui/Table';
import styles from '../trainer/MaterialsPage.module.css';

interface EditableOption {
  texto: string;
  es_correcta: boolean;
}

interface EditableQuestion {
  enunciado: string;
  puntaje: number;
  opciones: EditableOption[];
}

const createEmptyQuestion = (): EditableQuestion => ({
  enunciado: '',
  puntaje: 1,
  opciones: [
    { texto: '', es_correcta: true },
    { texto: '', es_correcta: false },
  ],
});

const formatDateTime = (iso: string): string => {
  try {
    return new Date(iso).toLocaleString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

export const EvaluationsPage: React.FC = () => {
  const { user, isCoordinator } = useAuth();
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [activeTab, setActiveTab] = useState<'CONFIG' | 'RESULTS'>('CONFIG');

  // Form state
  const [titulo, setTitulo] = useState('');
  const [instrucciones, setInstrucciones] = useState('');
  const [notaMinima, setNotaMinima] = useState('14');
  const [maxIntentos, setMaxIntentos] = useState('2');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [activa, setActiva] = useState(true);
  const [preguntas, setPreguntas] = useState<EditableQuestion[]>([createEmptyQuestion()]);

  const [results, setResults] = useState<EvaluationAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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
      setError(err instanceof Error ? err.message : 'No pudimos cargar los talleres.');
    } finally {
      setIsLoading(false);
    }
  }, [isCoordinator, user?.id]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const toLocalInput = (iso?: string): string => {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
      return '';
    }
  };

  const loadEvaluationData = useCallback(async (sesionId: string) => {
    if (!sesionId) return;
    setIsLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const [evalData, resList] = await Promise.all([
        evaluationService.getBySession(sesionId),
        evaluationService.getResults(sesionId).catch(() => []),
      ]);
      setResults(resList);
      if (evalData) {
        setTitulo(evalData.titulo);
        setInstrucciones(evalData.instrucciones || '');
        setNotaMinima(String(evalData.nota_minima));
        setMaxIntentos(String(evalData.max_intentos));
        setDesde(toLocalInput(evalData.habilitada_desde));
        setHasta(toLocalInput(evalData.habilitada_hasta));
        setActiva(evalData.activa);
        setPreguntas(
          evalData.preguntas.length > 0
            ? evalData.preguntas.map(q => ({
                enunciado: q.enunciado,
                puntaje: q.puntaje || 1,
                opciones: q.opciones.map(o => ({
                  texto: o.texto,
                  es_correcta: Boolean(o.es_correcta),
                })),
              }))
            : [createEmptyQuestion()]
        );
      } else {
        setTitulo('');
        setInstrucciones('');
        setNotaMinima('14');
        setMaxIntentos('2');
        setDesde('');
        setHasta('');
        setActiva(true);
        setPreguntas([createEmptyQuestion()]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar la evaluación.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSessionId) {
      loadEvaluationData(selectedSessionId);
    }
  }, [selectedSessionId, loadEvaluationData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionId) return;
    setError(null);
    setSuccessMsg(null);
    setIsSaving(true);
    try {
      await evaluationService.saveEvaluation(selectedSessionId, {
        titulo: titulo.trim(),
        instrucciones: instrucciones.trim() || undefined,
        nota_minima: parseFloat(notaMinima) || 14,
        max_intentos: parseInt(maxIntentos, 10) || 2,
        habilitada_desde: desde ? new Date(desde).toISOString() : null,
        habilitada_hasta: hasta ? new Date(hasta).toISOString() : null,
        activa,
        preguntas: preguntas.map(q => ({
          enunciado: q.enunciado.trim(),
          puntaje: Number(q.puntaje) || 1,
          opciones: q.opciones.map(o => ({
            texto: o.texto.trim(),
            es_correcta: o.es_correcta,
          })),
        })),
      });
      setSuccessMsg('Evaluación guardada correctamente.');
      await loadEvaluationData(selectedSessionId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la evaluación.');
    } finally {
      setIsSaving(false);
    }
  };

  const setCorrectOption = (qIdx: number, oIdx: number) => {
    setPreguntas(prev =>
      prev.map((q, i) =>
        i !== qIdx
          ? q
          : {
              ...q,
              opciones: q.opciones.map((o, j) => ({
                ...o,
                es_correcta: j === oIdx,
              })),
            }
      )
    );
  };

  return (
    <div className={styles.pageContainer}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Evaluaciones</h1>
          <p className={styles.subtitle}>
            Crea cuestionarios de opción múltiple y revisa los resultados de cada taller.
          </p>
        </div>
        <div className={styles.headerActions}>
          <Button
            variant={activeTab === 'CONFIG' ? 'primary' : 'outline'}
            icon={<ClipboardList size={16} />}
            onClick={() => setActiveTab('CONFIG')}
          >
            Configurar evaluación
          </Button>
          <Button
            variant={activeTab === 'RESULTS' ? 'primary' : 'outline'}
            icon={<BarChart3 size={16} />}
            onClick={() => setActiveTab('RESULTS')}
          >
            Resultados ({results.length})
          </Button>
        </div>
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

      {error && (
        <div className={styles.errorBox}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div
          className={styles.infoBanner}
          style={{ background: '#DCFCE7', borderColor: '#BBF7D0', color: '#166534' }}
        >
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {isLoading ? (
        <Card>
          <div className={styles.emptyState}>
            <Loader2 size={28} />
            <span>Cargando evaluación...</span>
          </div>
        </Card>
      ) : activeTab === 'RESULTS' ? (
        <Table
          headers={['Participante', 'Intento', 'Puntaje', 'Nota', 'Estado', 'Fecha']}
          isEmpty={results.length === 0}
          emptyMessage="Todavía no hay resultados registrados en este taller."
        >
          {results.map(r => (
            <tr key={r.id}>
              <td>
                <div style={{ fontWeight: 600 }}>{r.participante_nombre}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  DNI: {r.participante_dni}
                </div>
              </td>
              <td>#{r.numero_intento}</td>
              <td>
                {r.puntaje_obtenido} / {r.puntaje_total}
              </td>
              <td>
                <strong>{r.calificacion.toFixed(2)} / 20</strong>
              </td>
              <td>
                {r.aprobado ? (
                  <Badge variant="success" withDot>
                    Aprobado
                  </Badge>
                ) : (
                  <Badge variant="danger" withDot>
                    Desaprobado
                  </Badge>
                )}
              </td>
              <td>{formatDateTime(r.enviado_en)}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <form onSubmit={handleSave} className={styles.formStack}>
          <Card>
            <div className={styles.formStack}>
              <Input
                label="Título de la evaluación"
                placeholder="Ej. Evaluación final de segregación"
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                required
              />
              <Input
                label="Indicaciones para el participante (opcional)"
                placeholder="Ej. Responde cada pregunta eligiendo una sola opción."
                value={instrucciones}
                onChange={e => setInstrucciones(e.target.value)}
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <Input
                  label="Nota mínima aprobatoria"
                  type="number"
                  step="0.5"
                  min="0"
                  max="20"
                  value={notaMinima}
                  onChange={e => setNotaMinima(e.target.value)}
                  required
                />
                <Input
                  label="Intentos permitidos"
                  type="number"
                  min="1"
                  max="10"
                  value={maxIntentos}
                  onChange={e => setMaxIntentos(e.target.value)}
                  required
                />
                <Input
                  label="Disponible desde (opcional)"
                  type="datetime-local"
                  value={desde}
                  onChange={e => setDesde(e.target.value)}
                />
                <Input
                  label="Disponible hasta (opcional)"
                  type="datetime-local"
                  value={hasta}
                  onChange={e => setHasta(e.target.value)}
                />
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={activa}
                  onChange={e => setActiva(e.target.checked)}
                />
                <span>Evaluación habilitada para los participantes</span>
              </label>
            </div>
          </Card>

          {preguntas.map((q, qIdx) => (
            <Card key={qIdx}>
              <div className={styles.formStack}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <strong>Pregunta {qIdx + 1}</strong>
                  {preguntas.length > 1 && (
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      icon={<Trash2 size={14} />}
                      onClick={() => setPreguntas(prev => prev.filter((_, i) => i !== qIdx))}
                    >
                      Quitar
                    </Button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 12 }}>
                  <Input
                    label="Enunciado"
                    placeholder="Escribe la pregunta..."
                    value={q.enunciado}
                    onChange={e =>
                      setPreguntas(prev =>
                        prev.map((item, i) =>
                          i === qIdx ? { ...item, enunciado: e.target.value } : item
                        )
                      )
                    }
                    required
                  />
                  <Input
                    label="Puntaje"
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={q.puntaje}
                    onChange={e =>
                      setPreguntas(prev =>
                        prev.map((item, i) =>
                          i === qIdx ? { ...item, puntaje: parseFloat(e.target.value) || 1 } : item
                        )
                      )
                    }
                    required
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span className={styles.helperText}>
                    Opciones (marca la respuesta correcta):
                  </span>
                  {q.opciones.map((opt, oIdx) => (
                    <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="radio"
                        name={`correcta-${qIdx}`}
                        checked={opt.es_correcta}
                        onChange={() => setCorrectOption(qIdx, oIdx)}
                        title="Marcar como respuesta correcta"
                      />
                      <div style={{ flex: 1 }}>
                        <Input
                          placeholder={`Opción ${oIdx + 1}`}
                          value={opt.texto}
                          onChange={e =>
                            setPreguntas(prev =>
                              prev.map((item, i) =>
                                i !== qIdx
                                  ? item
                                  : {
                                      ...item,
                                      opciones: item.opciones.map((o, j) =>
                                        j === oIdx ? { ...o, texto: e.target.value } : o
                                      ),
                                    }
                              )
                            )
                          }
                          required
                        />
                      </div>
                      {q.opciones.length > 2 && (
                        <Button
                          variant="outline"
                          size="sm"
                          type="button"
                          onClick={() =>
                            setPreguntas(prev =>
                              prev.map((item, i) =>
                                i !== qIdx
                                  ? item
                                  : {
                                      ...item,
                                      opciones: item.opciones.filter((_, j) => j !== oIdx),
                                    }
                              )
                            )
                          }
                        >
                          <Trash2 size={14} />
                        </Button>
                      )}
                    </div>
                  ))}
                  <div>
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      icon={<Plus size={14} />}
                      onClick={() =>
                        setPreguntas(prev =>
                          prev.map((item, i) =>
                            i === qIdx
                              ? {
                                  ...item,
                                  opciones: [...item.opciones, { texto: '', es_correcta: false }],
                                }
                              : item
                          )
                        )
                      }
                    >
                      Agregar opción
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}

          <div className={styles.headerActions}>
            <Button
              variant="outline"
              type="button"
              icon={<Plus size={16} />}
              onClick={() => setPreguntas(prev => [...prev, createEmptyQuestion()])}
            >
              Agregar pregunta
            </Button>
            <Button
              variant="primary"
              type="submit"
              icon={<Save size={16} />}
              disabled={isSaving}
            >
              {isSaving ? 'Guardando...' : 'Guardar evaluación'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
