import path from "node:path"
import * as schema from "@of-fandom/db"
/**
 * Testcontainers helper for DB integration tests.
 * Spins up a real Postgres instance per test suite — never mocks the DB.
 *
 * Usage:
 *   const { db, teardown } = await createTestDb()
 *   afterAll(teardown)
 */
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql"
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg"

export type TestDb = ReturnType<typeof drizzle<typeof schema>>

export async function createTestDb(): Promise<{
  db: TestDb
  container: StartedPostgreSqlContainer
  teardown: () => Promise<void>
}> {
  const container = await new PostgreSqlContainer("postgres:17-alpine")
    .withDatabase("offandom_test")
    .withUsername("test")
    .withPassword("test")
    .start()

  const pool = new Pool({ connectionString: container.getConnectionUri() })
  const db = drizzle(pool, { schema })

  // Run migrations against the test container
  await migrate(db, {
    migrationsFolder: path.resolve(__dirname, "../../../../packages/db/migrations"),
  })

  const teardown = async () => {
    await pool.end()
    await container.stop()
  }

  return { db, container, teardown }
}
