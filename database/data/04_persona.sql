-- ==============================================================================
-- Datos iniciales: persona
-- Contraseña por defecto para cuentas semilla: Educca2026*
-- Hash generado dinámicamente con pgcrypto (bcrypt cost 10, compatible con Go)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO persona (dni, nombres, apellidos, sexo, fecha_nacimiento, telefono, email, password_hash, categoria, activo) VALUES
    ('00000000', 'Admin',          'Principal',         'M', '1990-01-01', '+51999999999', 'admin@educca.gob.pe',          crypt('Educca2026*', gen_salt('bf', 10)), NULL,          TRUE),
    ('45892134', 'Juan Carlos',    'Quispe Huamán',     'M', '1988-05-14', '984123456',    'coordinador@educca.gob.pe',    crypt('Educca2026*', gen_salt('bf', 10)), NULL,          TRUE),
    ('41239876', 'Ana María',      'Flores Valenzuela', 'F', '1991-09-22', '984765432',    'capacitador@educca.gob.pe',    crypt('Educca2026*', gen_salt('bf', 10)), NULL,          TRUE),
    ('40982314', 'Carlos Alberto', 'Mendoza Roca',      'M', '1986-03-10', '984332211',    'carlos.mendoza@educca.gob.pe', crypt('Educca2026*', gen_salt('bf', 10)), NULL,          TRUE),
    ('43876521', 'Rosa Elena',     'Cusihuamán Ortiz',  'F', '1993-11-05', '984998877',    'rosa.cusi@educca.gob.pe',      crypt('Educca2026*', gen_salt('bf', 10)), NULL,          TRUE),
    ('72341908', 'Luis Alberto',   'Condori Puma',      'M', '2001-04-18', '958112233',    'luis.condori@gmail.com',       crypt('Educca2026*', gen_salt('bf', 10)), 'PAJ',         TRUE),
    ('23984512', 'María Elena',    'Mamani Choque',     'F', '1985-07-30', '974556677',    'maria.mamani@hotmail.com',     crypt('Educca2026*', gen_salt('bf', 10)), 'COMERCIANTE', TRUE),
    ('44781290', 'Pedro Pablo',    'Ttito Vargas',      'M', '1982-12-12', '984667788',    'pedro.ttito@gmail.com',        crypt('Educca2026*', gen_salt('bf', 10)), 'RECICLADOR',  TRUE),
    ('71238945', 'Lucía Beatriz',  'Quispe Ccori',      'F', '1997-02-20', '982334455',    'lucia.quispe@gmail.com',       crypt('Educca2026*', gen_salt('bf', 10)), 'PAC',         TRUE),
    ('73459812', 'Diego Armando',  'Puma Huaraca',      'M', '2003-08-09', '951223344',    'diego.puma@gmail.com',         crypt('Educca2026*', gen_salt('bf', 10)), 'PAJ',         TRUE),
    ('24567812', 'Carmen Rosa',    'Huanca Alarcón',    'F', '1979-06-25', '984110022',    'carmen.huanca@yahoo.com',      crypt('Educca2026*', gen_salt('bf', 10)), 'COMERCIANTE', TRUE)
ON CONFLICT (dni) DO UPDATE SET
    nombres   = EXCLUDED.nombres,
    apellidos = EXCLUDED.apellidos,
    telefono  = EXCLUDED.telefono,
    email     = EXCLUDED.email,
    categoria = EXCLUDED.categoria,
    activo    = EXCLUDED.activo;
