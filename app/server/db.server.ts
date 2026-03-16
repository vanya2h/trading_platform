import path from 'node:path'
import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { PrismaPGlite } from 'pglite-prisma-adapter'
import { PrismaClient } from '@prisma/client'

// Migration files from prisma/migrations/, sorted by name
const MIGRATIONS_DIR = path.resolve('./prisma/migrations')

async function runMigrations(pglite: PGlite) {
  await pglite.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      run_at TIMESTAMP DEFAULT NOW()
    );
  `)

  const dirs = fs
    .readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

  for (const name of dirs) {
    const sqlPath = path.join(MIGRATIONS_DIR, name, 'migration.sql')
    if (!fs.existsSync(sqlPath)) continue

    const existing = await pglite.query<{ name: string }>(
      'SELECT name FROM _migrations WHERE name = $1',
      [name],
    )
    if (existing.rows.length > 0) continue

    const sql = fs.readFileSync(sqlPath, 'utf-8')
    await pglite.exec(sql)
    await pglite.query('INSERT INTO _migrations (name) VALUES ($1)', [name])
  }
}

let _prisma: PrismaClient | null = null

export async function getPrisma(): Promise<PrismaClient> {
  if (_prisma) return _prisma

  const dataDir = path.resolve('./data/trading-journal')
  fs.mkdirSync(dataDir, { recursive: true })

  const pglite = new PGlite(dataDir)
  await runMigrations(pglite)

  const adapter = new PrismaPGlite(pglite)
  _prisma = new PrismaClient({ adapter } as never)

  return _prisma
}
