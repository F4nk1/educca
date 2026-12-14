import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn, AlertCircle, ShieldAlert, Database, Server } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import paisajeSvg from '../../assets/paisaje_andino.svg';
import styles from './Login.module.css';

/** Brotes vegetales en capas superpuestas para los bordes del panel claro */
const TopLeftSprouts: React.FC = () => (
  <svg viewBox="0 0 260 220" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
    {/* Capa trasera — verde profundo */}
    <path
      d="M-12 -10 C 42 4, 86 34, 118 86 C 68 88, 22 60, -12 18 Z"
      fill="#0F2D24"
    />
    <path
      d="M36 -12 C 98 -4, 152 16, 198 52 C 148 64, 92 46, 46 8 Z"
      fill="#153B2F"
    />
    {/* Capa intermedia — verde bosque superpuesto */}
    <path
      d="M-10 24 C 34 30, 74 62, 86 116 C 42 114, 6 88, -10 46 Z"
      fill="#176B53"
    />
    <path
      d="M12 -8 C 66 12, 112 48, 140 102 C 96 96, 52 66, 20 18 Z"
      fill="#1F7A5C"
    />
    {/* Tallo fino con brotes nuevos */}
    <path
      d="M-4 6 C 48 34, 96 68, 146 116"
      stroke="#0F2D24"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M-6 52 C 26 76, 52 112, 68 156"
      stroke="#153B2F"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    {/* Capa delantera — brotes frescos resaltados */}
    <path
      d="M96 68 C 122 50, 156 50, 178 66 C 154 84, 120 84, 96 68 Z"
      fill="#2D8A68"
    />
    <path
      d="M126 98 C 146 82, 174 84, 188 102 C 166 116, 140 114, 126 98 Z"
      fill="#43A880"
    />
    <path
      d="M44 108 C 64 116, 80 136, 80 160 C 58 152, 42 132, 44 108 Z"
      fill="#2D8A68"
    />
    {/* Nervaduras sutiles */}
    <path
      d="M100 68 C 126 65, 150 64, 172 66"
      stroke="#A7F3D0"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M130 98 C 148 97, 166 98, 182 101"
      stroke="#D1FAE5"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    {/* Pequeños brotes / yemas en tono dorado andino */}
    <circle cx="152" cy="122" r="4.5" fill="#C9A45C" />
    <circle cx="72" cy="164" r="3.5" fill="#C9A45C" />
  </svg>
);

const BottomLeftSprouts: React.FC = () => (
  <svg viewBox="0 0 300 240" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
    {/* Capa trasera — hojas base oscuras */}
    <path
      d="M-16 250 C 10 184, 56 134, 124 108 C 118 168, 76 220, 14 252 Z"
      fill="#0F2D24"
    />
    <path
      d="M34 252 C 88 206, 154 182, 224 188 C 186 230, 126 254, 52 254 Z"
      fill="#153B2F"
    />
    {/* Capa intermedia — brotes ascendentes superpuestos */}
    <path
      d="M-10 212 C 8 154, 40 108, 86 78 C 86 132, 54 184, 6 222 Z"
      fill="#176B53"
    />
    <path
      d="M28 248 C 68 190, 122 152, 186 138 C 166 190, 114 234, 48 250 Z"
      fill="#1F7A5C"
    />
    {/* Tallos orgánicos */}
    <path
      d="M18 244 C 58 192, 108 148, 174 114"
      stroke="#0F2D24"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M4 236 C 22 178, 44 126, 78 68"
      stroke="#153B2F"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    {/* Capa delantera — brotes jóvenes vibrantes */}
    <path
      d="M66 96 C 72 68, 94 46, 120 42 C 114 70, 92 92, 66 96 Z"
      fill="#34A076"
    />
    <path
      d="M132 142 C 154 116, 188 106, 218 114 C 196 142, 162 152, 132 142 Z"
      fill="#2D8A68"
    />
    <path
      d="M168 198 C 194 176, 232 174, 260 190 C 232 214, 194 216, 168 198 Z"
      fill="#43A880"
    />
    {/* Nervaduras luminosas */}
    <path
      d="M70 92 C 86 74, 102 58, 116 46"
      stroke="#D1FAE5"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M138 140 C 164 128, 190 120, 212 116"
      stroke="#A7F3D0"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M174 198 C 202 192, 230 190, 254 191"
      stroke="#D1FAE5"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Acentos de brote dorado */}
    <circle cx="82" cy="58" r="4" fill="#C9A45C" />
    <circle cx="184" cy="108" r="4.5" fill="#C9A45C" />
    <circle cx="268" cy="190" r="3.5" fill="#D4A373" />
  </svg>
);

const BottomRightSprouts: React.FC = () => (
  <svg viewBox="0 0 180 160" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
    {/* Capa trasera */}
    <path
      d="M190 168 C 156 122, 112 96, 62 96 C 88 136, 132 164, 186 168 Z"
      fill="#153B2F"
    />
    {/* Capa intermedia */}
    <path
      d="M188 132 C 166 84, 134 50, 92 34 C 102 80, 134 118, 184 140 Z"
      fill="#1F7A5C"
    />
    {/* Tallo */}
    <path
      d="M176 156 C 148 118, 118 88, 82 64"
      stroke="#0F2D24"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    {/* Brote frontal */}
    <path
      d="M112 88 C 88 76, 62 78, 44 92 C 66 108, 92 106, 112 88 Z"
      fill="#34A076"
    />
    <path
      d="M108 88 C 88 87, 68 89, 50 92"
      stroke="#D1FAE5"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <circle cx="74" cy="58" r="3.8" fill="#C9A45C" />
  </svg>
);

const TopRightSprouts: React.FC = () => (
  <svg viewBox="0 0 170 150" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
    {/* Capa trasera */}
    <path
      d="M178 -8 C 138 4, 102 28, 82 68 C 118 68, 154 44, 178 12 Z"
      fill="#153B2F"
    />
    {/* Capa intermedia */}
    <path
      d="M176 22 C 146 30, 120 56, 114 96 C 144 90, 168 68, 176 38 Z"
      fill="#1F7A5C"
    />
    {/* Tallo fino */}
    <path
      d="M172 6 C 136 30, 102 58, 68 92"
      stroke="#0F2D24"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Brote frontal */}
    <path
      d="M104 56 C 80 46, 56 50, 42 66 C 64 78, 88 74, 104 56 Z"
      fill="#34A076"
    />
    <path
      d="M100 57 C 82 57, 64 59, 48 65"
      stroke="#D1FAE5"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <circle cx="62" cy="96" r="3.4" fill="#C9A45C" />
  </svg>
);

export const Login: React.FC = () => {
  const { login, isDemoMode, toggleDemoMode } = useAuth();
  const navigate = useNavigate();

  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Institutional password reset instructions modal
  const [forgotModalOpen, setForgotModalOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!identificador.trim()) {
      setError('Por favor ingrese su identificador (correo institucional o DNI)');
      return;
    }
    if (!password) {
      setError('Por favor ingrese su contraseña');
      return;
    }

    setIsSubmitting(true);
    try {
      const loggedUser = await login(identificador.trim(), password);
      const isCoord =
        loggedUser.rol === 'admin' ||
        loggedUser.rol === 'coordinador' ||
        loggedUser.rol === 'consulta' ||
        loggedUser.roles?.includes('admin') ||
        loggedUser.roles?.includes('coordinador') ||
        loggedUser.roles?.includes('consulta');

      navigate(isCoord ? '/coordinator' : '/trainer/qr', { replace: true });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Error al iniciar sesión. Verifique sus credenciales.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.loginLayout}>
      {/* LEFT COLUMN: Clean Minimalist Login Form */}
      <div className={styles.formSection}>
        <div className={styles.sproutTopLeft} aria-hidden="true">
          <TopLeftSprouts />
        </div>
        <div className={styles.sproutTopRight} aria-hidden="true">
          <TopRightSprouts />
        </div>
        <div className={styles.sproutBottomLeft} aria-hidden="true">
          <BottomLeftSprouts />
        </div>
        <div className={styles.sproutBottomRight} aria-hidden="true">
          <BottomRightSprouts />
        </div>
        <div className={styles.formContainer}>
          <div className={styles.brandHeader}>
            <div className={styles.brandBadge}>MUNICIPALIDAD PROVINCIAL DEL CUSCO</div>
            <h1 className={styles.title}>Iniciar Sesión</h1>
            <p className={styles.subtitle}>
              Ingresa tus credenciales institucionales para acceder al sistema EDUCCA
            </p>
          </div>

          {error && (
            <div className={styles.errorAlert} role="alert">
              <AlertCircle size={18} className={styles.errorIcon} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.loginForm}>
            <div className={styles.fieldGroup}>
              <Input
                label="Identificador (Correo institucional o DNI)"
                type="text"
                value={identificador}
                onChange={e => setIdentificador(e.target.value)}
                placeholder="ej. admin@educca.gob.pe o 00000000"
                icon={<Mail size={18} />}
                required
                autoComplete="username"
              />
            </div>

            <div className={styles.fieldGroup}>
              <Input
                label="Contraseña"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                icon={<Lock size={18} />}
                required
                autoComplete="current-password"
              />
            </div>

            <div className={styles.formActionsRow} style={{ justifyContent: 'space-between' }}>
              {import.meta.env.DEV && (
                <button
                  type="button"
                  className={styles.forgotLink}
                  onClick={() => {
                    setIdentificador('admin@educca.gob.pe');
                    setPassword('password123');
                  }}
                >
                  Autocompletar semilla (Dev)
                </button>
              )}
              <button
                type="button"
                className={styles.forgotLink}
                onClick={() => setForgotModalOpen(true)}
                style={{ marginLeft: 'auto' }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={isSubmitting}
              icon={<LogIn size={18} />}
            >
              {isSubmitting ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            </Button>

            {import.meta.env.DEV && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '8px',
                  fontSize: '12px',
                  color: '#64748B',
                }}
              >
                <span>Modo de desarrollo:</span>
                <button
                  type="button"
                  onClick={() => toggleDemoMode(!isDemoMode)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '3px 10px',
                    fontSize: '11px',
                    fontWeight: 600,
                    borderRadius: '9999px',
                    backgroundColor: isDemoMode ? '#FEF3C7' : '#DCFCE7',
                    color: isDemoMode ? '#92400E' : '#166534',
                    border: `1px solid ${isDemoMode ? '#FDE68A' : '#BBF7D0'}`,
                    cursor: 'pointer',
                  }}
                >
                  {isDemoMode ? <Database size={12} /> : <Server size={12} />}
                  <span>{isDemoMode ? 'Modo Demo (Local)' : 'API Real (Go + PostgreSQL)'}</span>
                </button>
              </div>
            )}
          </form>

          <footer className={styles.formFooter}>
            <p>Programa Municipal de Educación, Cultura y Ciudadanía Ambiental</p>
            <p className={styles.copyright}>
              © Municipalidad Provincial del Cusco — Gerencia de Medio Ambiente
            </p>
          </footer>
        </div>
      </div>

      {/* RIGHT COLUMN: Full-Height Environmental Illustration Panel */}
      <div className={styles.illustrationSection}>
        <div className={styles.illustrationBackground}>
          <img
            src={paisajeSvg}
            alt="Paisaje Andino Cusco"
            className={styles.illustrationImage}
          />
        </div>
        <div className={styles.illustrationContent}>
          <div className={styles.illustrationTag}>SISTEMA DE GESTIÓN AMBIENTAL</div>
          <h2 className={styles.illustrationTitle}>EDUCCA Cusco</h2>
          <p className={styles.illustrationText}>
            Fortaleciendo la cultura ambiental y el desarrollo sostenible en la Ciudad Imperial del
            Cusco a través de capacitaciones y participación ciudadana.
          </p>
          <div className={styles.illustrationFooterBadge}>
            Gestión Operativa • Sedes • Talleres • Asistencias
          </div>
        </div>
      </div>

      {/* Institutional Password Reset Instructions Modal */}
      <Modal
        isOpen={forgotModalOpen}
        onClose={() => setForgotModalOpen(false)}
        title="Restablecimiento de Contraseña Institucional"
        footer={<Button onClick={() => setForgotModalOpen(false)}>Entendido</Button>}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '12px',
              backgroundColor: '#F0F7F4',
              border: '1px solid #C3DFD3',
              borderRadius: '8px',
              color: '#153B2F',
              fontSize: '13px',
            }}
          >
            <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Política de Seguridad Municipal (LPDP)</strong>
              <p style={{ marginTop: '4px', color: '#334155' }}>
                Por razones de seguridad y control de acceso basado en roles (RBAC), el cambio o
                restablecimiento de credenciales de Coordinadores y Capacitadores es realizado por
                un <strong>Administrador del Sistema EDUCCA</strong> desde el módulo de{' '}
                <em>Directorio de Usuarios</em>.
              </p>
            </div>
          </div>
          <p style={{ color: '#64748B', fontSize: '12px' }}>
            Comuníquese con la Gerencia de Medio Ambiente de la Municipalidad Provincial del Cusco
            indicando su número de DNI o correo institucional para la asignación de una nueva
            contraseña temporal.
          </p>
        </div>
      </Modal>
    </div>
  );
};
