/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { DataSource, EntityManager, QueryRunner } from 'typeorm';
import { testDataSource } from '../setup';

/**
 * Database helper for integration tests
 * Provides transaction management and cleanup utilities
 */
export class DatabaseHelper {
  private queryRunner: QueryRunner | null = null;

  constructor(private dataSource: DataSource = testDataSource) {}

  /**
   * Start a transaction for test isolation
   */
  async startTransaction(): Promise<EntityManager> {
    // Create a new query runner if needed
    if (!this.queryRunner || this.queryRunner.isReleased) {
      this.queryRunner = this.dataSource.createQueryRunner();
    }

    await this.queryRunner.connect();
    await this.queryRunner.startTransaction();
    return this.queryRunner.manager;
  }

  /**
   * Rollback transaction after test
   */
  async rollbackTransaction(): Promise<void> {
    if (this.queryRunner && this.queryRunner.isTransactionActive) {
      await this.queryRunner.rollbackTransaction();
    }
    if (this.queryRunner && !this.queryRunner.isReleased) {
      await this.queryRunner.release();
    }
    this.queryRunner = null;
  }

  /**
   * Clean all tables (use with caution)
   */
  async cleanDatabase(): Promise<void> {
    const entities = this.dataSource.entityMetadatas;
    const tableNames = entities
      .map((entity) => `"${entity.tableName}"`)
      .join(', ');

    if (tableNames) {
      await this.dataSource.query(
        `TRUNCATE ${tableNames} RESTART IDENTITY CASCADE;`,
      );
    }
  }

  /**
   * Get the data source
   */
  getDataSource(): DataSource {
    return this.dataSource;
  }

  /**
   * Get entity manager
   */
  getEntityManager(): EntityManager {
    return this.dataSource.manager;
  }
}
