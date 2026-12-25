import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Leaf, ShieldCheck, ShieldAlert, SearchX, Loader2, ArrowLeft } from 'lucide-react';
import {
  certificateService,
  CertificateVerification,
} from '../../services/certificateService';
import { Button } from '../../components/ui/Button';
import styles from './VerifyCertificate.module.css';

const formatDate = (iso: string): string => {
  try {
    return new Date(iso).toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
};

export const VerifyCertificate: React.FC = () => {
  const { codigo } = useParams<{ codigo: string }>();
  const [cert, setCert] = useState<CertificateVerification | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!codigo) {
      setError('No se proporcionó un código de verificación.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    certificateService
      .verifyCertificate(codigo)
      .then(data => setCert(data))
      .catch((err: unknown) => {
        setCert(null);
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudo verificar el certificado.'
        );
      })
      .finally(() => setIsLoading(false));
  }, [codigo]);

  return (
    <div className={styles.page}>
      <main className={styles.card}>
        <div className={styles.header}>
          <div className={styles.logoBox}>
            <Leaf size={22} />
          </div>
          <div>
            <div className={styles.institution}>
              Municipalidad Provincial del Cusco · EDUCCA
            </div>
            <h1 className={styles.title}>Constancia de Certificado</h1>
          </div>
        </div>

        {isLoading && (
          <div className={styles.centerState}>
            <Loader2 size={28} className="spin" />
            <span>Consultando certificado...</span>
          </div>
        )}

        {!isLoading && (error || !cert) && (
          <>
            <div className={`${styles.statusBox} ${styles.statusNotFound}`}>
              <SearchX size={22} />
              <div>
                <div>No encontramos este certificado</div>
                <div style={{ fontSize: '0.8125rem', fontWeight: 400 }}>
                  {error || 'Revisa el código e inténtalo nuevamente.'}
                </div>
              </div>
            </div>
            <div className={styles.footer}>
              <span className={styles.footnote}>Código consultado: {codigo || '—'}</span>
              <Link to="/login">
                <Button variant="outline" icon={<ArrowLeft size={16} />}>
                  Ir al inicio
                </Button>
              </Link>
            </div>
          </>
        )}

        {!isLoading && cert && (
          <>
            <div
              className={`${styles.statusBox} ${
                cert.estado === 'VIGENTE' ? styles.statusValid : styles.statusRevoked
              }`}
            >
              {cert.estado === 'VIGENTE' ? (
                <ShieldCheck size={22} />
              ) : (
                <ShieldAlert size={22} />
              )}
              <div>
                <div>
                  {cert.estado === 'VIGENTE'
                    ? 'Certificado válido y vigente'
                    : 'Este certificado ha sido anulado'}
                </div>
                {cert.estado === 'REVOCADO' && cert.motivo_revocacion && (
                  <div style={{ fontSize: '0.8125rem', fontWeight: 400 }}>
                    Motivo: {cert.motivo_revocacion}
                  </div>
                )}
              </div>
            </div>

            <div className={styles.detailsGrid}>
              <div className={`${styles.detailItem} ${styles.detailFull}`}>
                <div className={styles.detailLabel}>Titular</div>
                <div className={styles.detailValue}>{cert.titular}</div>
              </div>

              <div className={`${styles.detailItem} ${styles.detailFull}`}>
                <div className={styles.detailLabel}>Taller / Sesión</div>
                <div className={styles.detailValue}>{cert.sesion_titulo}</div>
              </div>

              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Código de verificación</div>
                <div className={`${styles.detailValue} ${styles.codeValue}`}>
                  {cert.codigo_verificacion}
                </div>
              </div>

              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Calificación obtenida</div>
                <div className={styles.detailValue}>
                  {cert.calificacion_final.toFixed(2)} / 20
                </div>
              </div>

              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Sede / Modalidad</div>
                <div className={styles.detailValue}>{cert.organizacion_nombre}</div>
              </div>

              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Fecha del taller</div>
                <div className={styles.detailValue}>{formatDate(cert.fecha_inicio)}</div>
              </div>

              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Duración</div>
                <div className={styles.detailValue}>{cert.duracion_minutos} minutos</div>
              </div>

              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>Fecha de emisión</div>
                <div className={styles.detailValue}>{formatDate(cert.emitido_en)}</div>
              </div>
            </div>

            <div className={styles.footer}>
              <span className={styles.footnote}>
                Emitido por el Programa Municipal EDUCCA Cusco
              </span>
              <Link to="/login">
                <Button variant="outline" icon={<ArrowLeft size={16} />}>
                  Ir al inicio
                </Button>
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
