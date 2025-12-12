/**
 * Database configuration helper for integration tests
 * Handles password correctly for trust authentication
 */

export function getDbConfig() {
  const dbPassword = process.env.DB_PASSWORD;
  // If password is empty/undefined, use undefined (for trust authentication)
  // Otherwise use the provided password
  const password = !dbPassword || dbPassword === '' ? undefined : dbPassword;

  return {
    type: 'postgres' as const,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: password,
    database: process.env.DB_DATABASE || 'bytebattle_test',
    entities: ['src/**/*.entity.ts'],
    synchronize: true,
    logging: process.env.DB_LOGGING === 'true',
  };
}
