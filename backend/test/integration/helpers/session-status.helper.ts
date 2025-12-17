import {
  Session,
  SessionStatus,
} from '../../../src/sessions/entities/session.entity';
import { EntityManager } from 'typeorm';

/**
 * Helper for creating sessions with specific statuses
 */
export class SessionStatusHelper {
  constructor(private entityManager: EntityManager) {}

  /**
   * Create a session with DRAFT status
   */
  async createDraftSession(
    courseId: string,
    overrides: Partial<Session> = {},
  ): Promise<Session> {
    const sessionRepo = this.entityManager.getRepository(Session);
    const session = sessionRepo.create({
      title: `Draft Session ${Date.now()}`,
      courseId,
      status: SessionStatus.DRAFT,
      opensAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // Tomorrow
      closesAt: new Date(Date.now() + 1000 * 60 * 60 * 48), // Day after tomorrow
      ...overrides,
    });
    return sessionRepo.save(session);
  }

  /**
   * Create a session with UPCOMING status
   */
  async createUpcomingSession(
    courseId: string,
    overrides: Partial<Session> = {},
  ): Promise<Session> {
    const sessionRepo = this.entityManager.getRepository(Session);
    const now = new Date();
    const session = sessionRepo.create({
      title: `Upcoming Session ${Date.now()}`,
      courseId,
      status: SessionStatus.UPCOMING,
      opensAt: new Date(now.getTime() + 1000 * 60 * 60), // 1 hour from now
      closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3), // 3 hours from now
      ...overrides,
    });
    return sessionRepo.save(session);
  }

  /**
   * Create a session with ACTIVE status
   */
  async createActiveSession(
    courseId: string,
    overrides: Partial<Session> = {},
  ): Promise<Session> {
    const sessionRepo = this.entityManager.getRepository(Session);
    const now = new Date();
    const session = sessionRepo.create({
      title: `Active Session ${Date.now()}`,
      courseId,
      status: SessionStatus.ACTIVE,
      opensAt: new Date(now.getTime() - 1000 * 60 * 60), // 1 hour ago
      closesAt: new Date(now.getTime() + 1000 * 60 * 60), // 1 hour from now
      ...overrides,
    });
    return sessionRepo.save(session);
  }

  /**
   * Create a session with CLOSED status
   */
  async createClosedSession(
    courseId: string,
    overrides: Partial<Session> = {},
  ): Promise<Session> {
    const sessionRepo = this.entityManager.getRepository(Session);
    const now = new Date();
    const session = sessionRepo.create({
      title: `Closed Session ${Date.now()}`,
      courseId,
      status: SessionStatus.CLOSED,
      opensAt: new Date(now.getTime() - 1000 * 60 * 60 * 24), // Yesterday
      closesAt: new Date(now.getTime() - 1000 * 60 * 60), // 1 hour ago
      ...overrides,
    });
    return sessionRepo.save(session);
  }
}

/**
 * Create SessionStatusHelper instance
 */
export function createSessionStatusHelper(
  entityManager: EntityManager,
): SessionStatusHelper {
  return new SessionStatusHelper(entityManager);
}
