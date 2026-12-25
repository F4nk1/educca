#!/usr/bin/env node
/**
 * Smoke test de la API EDUCCA usando el fetch nativo de Node (sin dependencias).
 *
 * Uso:
 *   npm run test:api
 *   API_BASE_URL=http://localhost:8080/api/v1 npm run test:api
 *
 * Requiere el backend levantado (make run_b) y la BD semilla con el admin.
 */

import assert from 'node:assert/strict';

const API = process.env.API_BASE_URL ?? 'http://localhost:8080/api/v1';
const ORIGIN = API.replace(/\/api\/v1\/?$/, '');

let passed = 0;

async function call(method, path, { body, token, status = 200, base = API } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new Error(`No se pudo conectar con ${base}${path}: ${error.message}`);
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (response.status !== status) {
    throw new Error(
      `${method} ${path} -> ${response.status} (esperado ${status}): ${JSON.stringify(data)}`,
    );
  }

  passed += 1;
  console.log(`✓ ${method} ${path} -> ${response.status}`);
  return data;
}

async function main() {
  console.log(`API: ${API}\n`);

  const health = await call('GET', '/health', { base: ORIGIN });
  assert.equal(health.status, 'ok');
  assert.equal(health.database, 'connected');

  // Negativos basicos de autenticacion
  await call('POST', '/login', {
    body: { identificador: 'admin@educca.gob.pe', password: 'incorrecta' },
    status: 401,
  });
  await call('GET', '/me', { status: 401 });

  const admin = await call('POST', '/login', {
    body: { identificador: 'admin@educca.gob.pe', password: 'password123' },
  });
  assert.ok(admin.access_token, 'falta access_token del admin');

  const me = await call('GET', '/me', { token: admin.access_token });
  assert.ok(me.roles.includes('admin'), 'el usuario semilla no tiene el rol admin');

  // Sufijo para que la meta no choque con el UNIQUE (anio, actividad_minam, indicador)
  const suffix = String(Date.now()).slice(-8);

  // Datos de prueba: sede georreferenciada, meta y sesion presencial
  const org = await call('POST', '/organizaciones', {
    token: admin.access_token,
    status: 201,
    body: {
      nombre: 'Mercado smoke test',
      tipo: 'MERCADO',
      sector_ubicacion: 'Cusco',
      latitud: -13.5168,
      longitud: -71.9788,
      radio_metros: 80,
    },
  });

  const meta = await call('POST', '/metas-anuales', {
    token: admin.access_token,
    status: 201,
    body: {
      anio: 2026,
      actividad_minam: 'PAE',
      indicador: `Personas capacitadas ${suffix}`,
      meta_programada: 100,
      presupuesto: 5000,
    },
  });

  // Se varian las horas para no chocar con el control de solapamiento horario
  const offsetMinutos = Number(suffix) % 10000;
  const fechaInicio = new Date(
    Date.now() + 2 * 24 * 60 * 60 * 1000 + offsetMinutos * 60 * 1000,
  )
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z');
  const sesion = await call('POST', '/sesiones', {
    token: admin.access_token,
    status: 201,
    body: {
      meta_anual_id: meta.id,
      organizacion_id: org.id,
      responsable_id: 1,
      titulo: 'Taller smoke test',
      modalidad: 'PRESENCIAL',
      eje_tematico: 'SEGREGACION_RECICLA',
      fecha_inicio: fechaInicio,
      duracion_minutos: 120,
      cupo_maximo: 20,
    },
  });
  const sid = sesion.id;

  // Capacitando registrado con consentimiento LPDP
  const registro = await call('POST', '/register', {
    status: 201,
    body: {
      dni: suffix,
      nombres: 'Ana',
      apellidos: 'Smoke',
      sexo: 'F',
      fecha_nacimiento: '1995-05-10',
      email: `ana${suffix}@test.com`,
      password: 'password123',
      categoria: 'COMERCIANTE',
      consentimiento_aceptado: true,
      consentimiento_version: 'v1.0-2026',
    },
  });
  const alumno = registro.access_token;
  assert.equal(registro.rol, 'capacitando');

  await call('POST', `/sesiones/${sid}/inscripciones`, {
    token: alumno,
    status: 201,
    body: {},
  });

  const qr = await call('POST', `/sesiones/${sid}/qr`, {
    token: admin.access_token,
    body: { ttl_seconds: 300 },
  });
  assert.ok(qr.qr_token, 'el QR no trae token');
  await call('GET', `/sesiones/${sid}/qr`, { token: admin.access_token });

  const dentro = await call('POST', '/asistencias/check-in-qr', {
    token: alumno,
    status: 201,
    body: { qr_token: qr.qr_token, latitud: -13.5168, longitud: -71.9788 },
  });
  assert.equal(dentro.metodo_registro, 'QR_GPS');
  assert.equal(dentro.distancia_metros, 0);

  const fuera = await call('POST', '/asistencias/check-in-qr', {
    token: alumno,
    status: 422,
    body: { qr_token: qr.qr_token, latitud: -13.535, longitud: -71.95 },
  });
  assert.equal(fuera.errorCode, 1006);

  const monitoreo = await call('GET', `/sesiones/${sid}/monitoreo`, {
    token: admin.access_token,
  });
  assert.ok(monitoreo.total_asistentes >= 1, 'el check-in no aparece en monitoreo');

  const misAsistencias = await call('GET', '/mi/asistencias', { token: alumno });
  assert.ok(misAsistencias.length >= 1, 'no aparece el historial del capacitando');

  await call('GET', '/reportes/metas?anio=2026', { token: admin.access_token });

  // Un QR revocado deja de ser valido
  await call('DELETE', `/sesiones/${sid}/qr`, { token: admin.access_token });
  await call('POST', '/asistencias/check-in-qr', {
    token: alumno,
    status: 422,
    body: { qr_token: qr.qr_token, latitud: -13.5168, longitud: -71.9788 },
  });

  console.log(`\n✓ ${passed} verificaciones correctas`);
}

main().catch((error) => {
  console.error(`\n✗ Falló: ${error.message}`);
  console.error(`  ${passed} verificaciones correctas antes del fallo`);
  process.exitCode = 1;
});
