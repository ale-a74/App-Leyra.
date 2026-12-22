require('dotenv').config();

const { Pool } = require('pg');
const { ensureAccountSchema, hashPassword, isPasswordHash } = require('../server');

async function migratePasswords() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Definí DATABASE_URL en el entorno antes de migrar las contraseñas.');
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  let migrated = 0;

  try {
    await client.query('BEGIN');
    await ensureAccountSchema(client);
    const { rows: columnRows } = await client.query(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'usuarios'`
    );
    const columns = new Set(columnRows.map(row => row.column_name));

    if (!columns.has('password') && !columns.has('password_hash')) {
      throw new Error('La tabla public.usuarios no tiene una columna de contraseña reconocida.');
    }

    if (columns.has('password') && !columns.has('password_hash')) {
      await client.query('ALTER TABLE public.usuarios RENAME COLUMN password TO password_hash');
      columns.delete('password');
      columns.add('password_hash');
    }

    if (columns.has('password')) {
      const { rows } = await client.query(
        'SELECT id, password, password_hash FROM public.usuarios FOR UPDATE'
      );
      for (const row of rows) {
        const existingHash = isPasswordHash(row.password_hash) ? row.password_hash : null;
        const source = existingHash || row.password;
        if (typeof source !== 'string' || !source) {
          throw new Error('Hay una cuenta sin contraseña; corregila antes de continuar.');
        }
        const passwordHash = existingHash || await hashPassword(source);
        if (!isPasswordHash(passwordHash)) {
          throw new Error('No se pudo convertir una contraseña a un hash seguro.');
        }
        await client.query(
          'UPDATE public.usuarios SET password_hash = $1 WHERE id = $2',
          [passwordHash, row.id]
        );
        migrated += Number(!existingHash);
      }
      await client.query('ALTER TABLE public.usuarios DROP COLUMN password');
    } else {
      const { rows } = await client.query(
        'SELECT id, password_hash FROM public.usuarios FOR UPDATE'
      );
      for (const row of rows) {
        if (isPasswordHash(row.password_hash)) continue;
        if (typeof row.password_hash !== 'string' || !row.password_hash) {
          throw new Error('Hay una cuenta sin contraseña; corregila antes de continuar.');
        }
        await client.query(
          'UPDATE public.usuarios SET password_hash = $1 WHERE id = $2',
          [await hashPassword(row.password_hash), row.id]
        );
        migrated += 1;
      }
    }

    await client.query('ALTER TABLE public.usuarios ALTER COLUMN password_hash SET NOT NULL');
    await client.query('COMMIT');
    console.log(`Migración completada. Contraseñas convertidas: ${migrated}.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migratePasswords().catch(error => {
  console.error('No se pudo completar la migración de contraseñas:', error.message);
  process.exitCode = 1;
});
