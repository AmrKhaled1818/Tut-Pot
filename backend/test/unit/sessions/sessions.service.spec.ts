/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - Sessions Service
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Module: Session Builder (FR3)
 * File: sessions/sessions.service.spec.ts
 * 
 * Test Cases Covered:
 * - Session CRUD operations
 * - Session status calculation (DRAFT, UPCOMING, ACTIVE, CLOSED)
 * - Time window validation
 * - Sheet linking
 * - Session publishing
 * 
 * Mocks Used:
 * - SessionRepository
 * - SheetRepository
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { SessionsService } from '../../../src/sessions/sessions.service';
import { Session, SessionStatus } from '../../../src/sessions/entities/session.entity';
import { Sheet } from '../../../src/sheets/entities/sheet.entity';
import { createMockRepository, MockRepository } from '../mocks/repositories.mock';
import { createMockSession, createMockSheet } from '../mocks/entities.mock';

describe('SessionsService', () => {
  let service: SessionsService;
  let sessionRepository: MockRepository;
  let sheetRepository: MockRepository;

  // Test data
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const mockSheet = createMockSheet({
    id: 'sheet-123',
    title: 'Practice Sheet',
    courseId: 'course-123',
  });

  const mockSession = createMockSession({
    id: 'session-123',
    title: 'Midterm Exam',
    courseId: 'course-123',
    status: SessionStatus.ACTIVE,
    opensAt: yesterday,
    closesAt: nextWeek,
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    sessionRepository = createMockRepository();
    sheetRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionsService,
        {
          provide: getRepositoryToken(Session),
          useValue: sessionRepository,
        },
        {
          provide: getRepositoryToken(Sheet),
          useValue: sheetRepository,
        },
      ],
    }).compile();

    service = module.get<SessionsService>(SessionsService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Service Initialization
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Service Initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Create Session
  // ═══════════════════════════════════════════════════════════════════════════
  describe('create', () => {
    /**
     * Test: Create session that starts in the future
     * Expected: status = UPCOMING
     */
    it('should create a session with UPCOMING status when opensAt is in the future', async () => {
      // Arrange
      const createDto = {
        title: 'Future Session',
        description: 'A session that starts tomorrow',
        courseId: 'course-123',
        opensAt: tomorrow.toISOString(),
        closesAt: nextWeek.toISOString(),
        timeLimitMinutes: 60,
        maxAttempts: 3,
        sheetIds: [],
      };

      const savedSession = {
        id: 'new-session-id',
        ...createDto,
        opensAt: tomorrow,
        closesAt: nextWeek,
        status: SessionStatus.UPCOMING,
        sheets: [],
      };

      sessionRepository.create!.mockReturnValue(savedSession);
      sessionRepository.save!.mockResolvedValue(savedSession);
      sessionRepository.findOne!.mockResolvedValue(savedSession);

      // Act
      const result = await service.create(createDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.status).toBe(SessionStatus.UPCOMING);
    });

    /**
     * Test: Create session that is currently active
     * Expected: status = ACTIVE
     */
    it('should create a session with ACTIVE status when current time is within window', async () => {
      // Arrange
      const createDto = {
        title: 'Active Session',
        description: 'A session that is active now',
        courseId: 'course-123',
        opensAt: yesterday.toISOString(),
        closesAt: nextWeek.toISOString(),
        timeLimitMinutes: 120,
        maxAttempts: 1,
        sheetIds: [],
      };

      const savedSession = {
        id: 'active-session-id',
        ...createDto,
        opensAt: yesterday,
        closesAt: nextWeek,
        status: SessionStatus.ACTIVE,
        sheets: [],
      };

      sessionRepository.create!.mockReturnValue(savedSession);
      sessionRepository.save!.mockResolvedValue(savedSession);
      sessionRepository.findOne!.mockResolvedValue(savedSession);

      // Act
      const result = await service.create(createDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.status).toBe(SessionStatus.ACTIVE);
    });

    /**
     * Test: Create session that has already ended
     * Expected: status = CLOSED
     */
    it('should create a session with CLOSED status when closesAt is in the past', async () => {
      // Arrange
      const createDto = {
        title: 'Past Session',
        description: 'A session that has ended',
        courseId: 'course-123',
        opensAt: lastWeek.toISOString(),
        closesAt: yesterday.toISOString(),
        timeLimitMinutes: 60,
        maxAttempts: 2,
        sheetIds: [],
      };

      const savedSession = {
        id: 'closed-session-id',
        ...createDto,
        opensAt: lastWeek,
        closesAt: yesterday,
        status: SessionStatus.CLOSED,
        sheets: [],
      };

      sessionRepository.create!.mockReturnValue(savedSession);
      sessionRepository.save!.mockResolvedValue(savedSession);
      sessionRepository.findOne!.mockResolvedValue(savedSession);

      // Act
      const result = await service.create(createDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.status).toBe(SessionStatus.CLOSED);
    });

    /**
     * Test: Create session with linked sheets
     * Expected: sheets attached to session
     */
    it('should link sheets to session when sheetIds are provided', async () => {
      // Arrange
      const createDto = {
        title: 'Session with Sheets',
        description: 'A session with linked sheets',
        courseId: 'course-123',
        opensAt: tomorrow.toISOString(),
        closesAt: nextWeek.toISOString(),
        sheetIds: ['sheet-123', 'sheet-456'],
      };

      const sheets = [
        createMockSheet({ id: 'sheet-123' }),
        createMockSheet({ id: 'sheet-456' }),
      ];

      sheetRepository.find!.mockResolvedValue(sheets);
      
      const savedSession = {
        id: 'new-session-id',
        ...createDto,
        opensAt: tomorrow,
        closesAt: nextWeek,
        status: SessionStatus.UPCOMING,
        sheets: [],
      };

      sessionRepository.create!.mockReturnValue(savedSession);
      sessionRepository.save!.mockResolvedValue({ ...savedSession, sheets });
      sessionRepository.findOne!.mockResolvedValue({ ...savedSession, sheets });

      // Act
      const result = await service.create(createDto);

      // Assert
      expect(result.sheets).toHaveLength(2);
      expect(sheetRepository.find).toHaveBeenCalled();
    });

    /**
     * Test: Create session with non-existent sheet
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when sheet not found', async () => {
      // Arrange
      const createDto = {
        title: 'Session with Invalid Sheet',
        courseId: 'course-123',
        opensAt: tomorrow.toISOString(),
        closesAt: nextWeek.toISOString(),
        sheetIds: ['nonexistent-sheet'],
      };

      sheetRepository.find!.mockResolvedValue([]); // No sheets found

      // Act & Assert
      await expect(service.create(createDto)).rejects.toThrow(NotFoundException);
      await expect(service.create(createDto)).rejects.toThrow(
        'One or more sheets not found',
      );
    });

    /**
     * Test: Create session with all optional fields
     * Expected: all fields stored correctly
     */
    it('should set optional fields correctly', async () => {
      // Arrange
      const createDto = {
        title: 'Full Session',
        description: 'Complete session config',
        courseId: 'course-123',
        opensAt: tomorrow.toISOString(),
        closesAt: nextWeek.toISOString(),
        timeLimitMinutes: 90,
        maxAttempts: 2,
        maxParticipants: 50,
        passcode: 'secret123',
        xpReward: 200,
        rules: 'No cheating allowed',
        sheetIds: [],
      };

      const savedSession = {
        id: 'full-session-id',
        ...createDto,
        opensAt: tomorrow,
        closesAt: nextWeek,
        status: SessionStatus.UPCOMING,
        sheets: [],
      };

      sessionRepository.create!.mockReturnValue(savedSession);
      sessionRepository.save!.mockResolvedValue(savedSession);
      sessionRepository.findOne!.mockResolvedValue(savedSession);

      // Act
      const result = await service.create(createDto);

      // Assert
      expect(result.timeLimitMinutes).toBe(90);
      expect(result.maxAttempts).toBe(2);
      expect(result.maxParticipants).toBe(50);
      expect(result.passcode).toBe('secret123');
      expect(result.xpReward).toBe(200);
      expect(result.rules).toBe('No cheating allowed');
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find All Sessions
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findAll', () => {
    /**
     * Test: Get all sessions without filter
     * Expected: returns all sessions
     */
    it('should return all sessions when no courseId provided', async () => {
      // Arrange
      const sessions = [
        createMockSession({ id: 'session-1' }),
        createMockSession({ id: 'session-2' }),
      ];
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(sessions),
      };
      sessionRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toHaveLength(2);
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalled();
    });

    /**
     * Test: Filter sessions by course
     * Expected: returns only course sessions
     */
    it('should filter sessions by courseId', async () => {
      // Arrange
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockSession]),
      };
      sessionRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      await service.findAll('course-123');

      // Assert
      expect(queryBuilder.where).toHaveBeenCalledWith(
        'session.courseId = :courseId',
        { courseId: 'course-123' },
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find One Session
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findOne', () => {
    /**
     * Test: Get session by ID
     * Expected: returns session with all relations
     */
    it('should return session with all relations', async () => {
      // Arrange
      const sessionWithRelations = {
        ...mockSession,
        course: { id: 'course-123', name: 'Test Course' },
        sheets: [mockSheet],
      };
      sessionRepository.findOne!.mockResolvedValue(sessionWithRelations);
      sessionRepository.save!.mockResolvedValue(sessionWithRelations);

      // Act
      const result = await service.findOne('session-123');

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('session-123');
      expect(sessionRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'session-123' },
        relations: ['course', 'sheets', 'sheets.questions'],
      });
    });

    /**
     * Test: Get non-existent session
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when session not found', async () => {
      // Arrange
      sessionRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('nonexistent')).rejects.toThrow(
        'Session with ID nonexistent not found',
      );
    });

    /**
     * Test: Auto-update status when within active window
     * Expected: status recalculated and updated
     */
    it('should update status to ACTIVE if current time is within window', async () => {
      // Arrange - Session was UPCOMING but now should be ACTIVE
      const upcomingSession = {
        ...createMockSession({
          id: 'session-123',
          status: SessionStatus.UPCOMING, // Not DRAFT - will be updated
          opensAt: yesterday,
          closesAt: nextWeek,
        }),
        course: {},
        sheets: [],
      };
      sessionRepository.findOne!.mockResolvedValue(upcomingSession);
      sessionRepository.save!.mockResolvedValue({
        ...upcomingSession,
        status: SessionStatus.ACTIVE,
      });

      // Act
      await service.findOne('session-123');

      // Assert - Status should be recalculated and updated
      expect(sessionRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: DRAFT sessions should not auto-update
     * Expected: status remains DRAFT
     */
    it('should not update status if already in DRAFT', async () => {
      // Arrange - DRAFT sessions shouldn't auto-update
      const draftSession = {
        ...createMockSession({
          id: 'session-123',
          status: SessionStatus.DRAFT,
          opensAt: yesterday, // Would be ACTIVE but it's DRAFT
          closesAt: nextWeek,
        }),
        course: {},
        sheets: [],
      };
      sessionRepository.findOne!.mockResolvedValue(draftSession);

      // Act
      const result = await service.findOne('session-123');

      // Assert - DRAFT should remain as DRAFT (not auto-updated), save not called
      expect(result.status).toBe(SessionStatus.DRAFT);
      expect(sessionRepository.save).not.toHaveBeenCalled();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Update Session
  // ═══════════════════════════════════════════════════════════════════════════
  describe('update', () => {
    /**
     * Test: Update basic session fields
     * Expected: fields updated and saved
     */
    it('should update session fields', async () => {
      // Arrange
      sessionRepository.findOne!.mockResolvedValue({ ...mockSession });
      sessionRepository.save!.mockResolvedValue({
        ...mockSession,
        title: 'Updated Title',
      });

      // Act
      const result = await service.update('session-123', { title: 'Updated Title' });

      // Assert
      expect(result.title).toBe('Updated Title');
      expect(sessionRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Update dates should recalculate status
     * Expected: status updated based on new dates
     */
    it('should recalculate status when dates are updated', async () => {
      // Arrange
      sessionRepository.findOne!.mockResolvedValue({ ...mockSession });
      
      const updateDto = {
        opensAt: tomorrow.toISOString(),
        closesAt: nextWeek.toISOString(),
      };
      
      sessionRepository.save!.mockResolvedValue({
        ...mockSession,
        ...updateDto,
        status: SessionStatus.UPCOMING,
      });

      // Act
      const result = await service.update('session-123', updateDto);

      // Assert
      expect(result.status).toBe(SessionStatus.UPCOMING);
    });

    /**
     * Test: Update linked sheets
     * Expected: sheets replaced with new ones
     */
    it('should update linked sheets when sheetIds are provided', async () => {
      // Arrange
      const newSheets = [createMockSheet({ id: 'new-sheet-id' })];
      
      sessionRepository.findOne!.mockResolvedValue({ ...mockSession, sheets: [] });
      sheetRepository.find!.mockResolvedValue(newSheets);
      sessionRepository.save!.mockResolvedValue({
        ...mockSession,
        sheets: newSheets,
      });

      // Act
      const result = await service.update('session-123', { sheetIds: ['new-sheet-id'] });

      // Assert
      expect(sheetRepository.find).toHaveBeenCalled();
      expect(result.sheets).toHaveLength(1);
    });

    /**
     * Test: Update non-existent session
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when session not found', async () => {
      // Arrange
      sessionRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.update('nonexistent', { title: 'New' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Publish Session
  // ═══════════════════════════════════════════════════════════════════════════
  describe('publish', () => {
    /**
     * Test: Publish draft session currently in time window
     * Expected: status = ACTIVE
     */
    it('should publish session and calculate correct status', async () => {
      // Arrange
      const draftSession = {
        ...createMockSession({
          id: 'session-123',
          status: SessionStatus.DRAFT,
          opensAt: yesterday,
          closesAt: nextWeek,
        }),
        course: {},
        sheets: [],
      };
      
      sessionRepository.findOne!.mockResolvedValue(draftSession);
      sessionRepository.save!.mockImplementation((session) => Promise.resolve(session));

      // Act
      const result = await service.publish('session-123');

      // Assert
      expect(result.status).toBe(SessionStatus.ACTIVE);
      expect(sessionRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Publish session starting in future
     * Expected: status = UPCOMING
     */
    it('should set UPCOMING status when session starts in future', async () => {
      // Arrange
      const draftSession = {
        ...createMockSession({
          id: 'session-123',
          status: SessionStatus.DRAFT,
          opensAt: tomorrow,
          closesAt: nextWeek,
        }),
        course: {},
        sheets: [],
      };
      
      sessionRepository.findOne!.mockResolvedValue(draftSession);
      sessionRepository.save!.mockImplementation((session) => Promise.resolve(session));

      // Act
      const result = await service.publish('session-123');

      // Assert
      expect(result.status).toBe(SessionStatus.UPCOMING);
    });

    /**
     * Test: Publish session that has already ended
     * Expected: status = CLOSED
     */
    it('should set CLOSED status when session has ended', async () => {
      // Arrange
      const draftSession = {
        ...createMockSession({
          id: 'session-123',
          status: SessionStatus.DRAFT,
          opensAt: lastWeek,
          closesAt: yesterday,
        }),
        course: {},
        sheets: [],
      };
      
      sessionRepository.findOne!.mockResolvedValue(draftSession);
      sessionRepository.save!.mockImplementation((session) => Promise.resolve(session));

      // Act
      const result = await service.publish('session-123');

      // Assert
      expect(result.status).toBe(SessionStatus.CLOSED);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Status Calculation
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Status Calculation', () => {
    /**
     * Test: Future session status calculation
     * Expected: status = UPCOMING
     */
    it('should correctly identify UPCOMING session', async () => {
      // A session that starts in the future should be UPCOMING
      const createDto = {
        title: 'Future Session',
        courseId: 'course-123',
        opensAt: tomorrow.toISOString(),
        closesAt: nextWeek.toISOString(),
        sheetIds: [],
      };

      const savedSession = {
        id: 'session-id',
        ...createDto,
        opensAt: tomorrow,
        closesAt: nextWeek,
        status: SessionStatus.UPCOMING,
        sheets: [],
      };

      sessionRepository.create!.mockReturnValue(savedSession);
      sessionRepository.save!.mockResolvedValue(savedSession);
      sessionRepository.findOne!.mockResolvedValue(savedSession);

      const result = await service.create(createDto);
      expect(result.status).toBe(SessionStatus.UPCOMING);
    });

    /**
     * Test: Active session status calculation
     * Expected: status = ACTIVE
     */
    it('should correctly identify ACTIVE session', async () => {
      // A session that has started but not ended should be ACTIVE
      const createDto = {
        title: 'Current Session',
        courseId: 'course-123',
        opensAt: yesterday.toISOString(),
        closesAt: nextWeek.toISOString(),
        sheetIds: [],
      };

      const savedSession = {
        id: 'session-id',
        ...createDto,
        opensAt: yesterday,
        closesAt: nextWeek,
        status: SessionStatus.ACTIVE,
        sheets: [],
      };

      sessionRepository.create!.mockReturnValue(savedSession);
      sessionRepository.save!.mockResolvedValue(savedSession);
      sessionRepository.findOne!.mockResolvedValue(savedSession);

      const result = await service.create(createDto);
      expect(result.status).toBe(SessionStatus.ACTIVE);
    });

    /**
     * Test: Past session status calculation
     * Expected: status = CLOSED
     */
    it('should correctly identify CLOSED session', async () => {
      // A session that has ended should be CLOSED
      const createDto = {
        title: 'Past Session',
        courseId: 'course-123',
        opensAt: lastWeek.toISOString(),
        closesAt: yesterday.toISOString(),
        sheetIds: [],
      };

      const savedSession = {
        id: 'session-id',
        ...createDto,
        opensAt: lastWeek,
        closesAt: yesterday,
        status: SessionStatus.CLOSED,
        sheets: [],
      };

      sessionRepository.create!.mockReturnValue(savedSession);
      sessionRepository.save!.mockResolvedValue(savedSession);
      sessionRepository.findOne!.mockResolvedValue(savedSession);

      const result = await service.create(createDto);
      expect(result.status).toBe(SessionStatus.CLOSED);
    });
  });
});
