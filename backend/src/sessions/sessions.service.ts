import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Session, SessionStatus } from './entities/session.entity';
import { Sheet } from '../sheets/entities/sheet.entity';
import { CreateSessionDto } from './dto/create-session.dto';

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,
    @InjectRepository(Sheet)
    private sheetRepository: Repository<Sheet>,
  ) {}

  private calculateStatus(opensAt: Date, closesAt: Date): SessionStatus {
    const now = new Date();
    if (now < opensAt) {
      return SessionStatus.UPCOMING;
    } else if (now >= opensAt && now <= closesAt) {
      return SessionStatus.ACTIVE;
    } else {
      return SessionStatus.CLOSED;
    }
  }

  async create(createSessionDto: CreateSessionDto): Promise<Session> {
    const opensAt = new Date(createSessionDto.opensAt);
    const closesAt = new Date(createSessionDto.closesAt);

    // Validate sheets exist
    if (createSessionDto.sheetIds.length > 0) {
      const sheets = await this.sheetRepository.find({
        where: { id: In(createSessionDto.sheetIds) },
      });

      if (sheets.length !== createSessionDto.sheetIds.length) {
        throw new NotFoundException('One or more sheets not found');
      }
    }

    const status = this.calculateStatus(opensAt, closesAt);

    // Auto-generate OTP/passcode if not provided (6-digit code)
    let passcode = createSessionDto.passcode;
    if (!passcode) {
      passcode = Math.floor(100000 + Math.random() * 900000).toString();
    }

    const session = this.sessionRepository.create({
      title: createSessionDto.title,
      description: createSessionDto.description,
      courseId: createSessionDto.courseId,
      opensAt,
      closesAt,
      timeLimitMinutes: createSessionDto.timeLimitMinutes,
      maxAttempts: createSessionDto.maxAttempts,
      maxParticipants: createSessionDto.maxParticipants,
      passcode,
      xpReward: createSessionDto.xpReward || 0,
      rules: createSessionDto.rules,
      status,
    });

    const savedSession = await this.sessionRepository.save(session);

    // Link sheets to session
    if (createSessionDto.sheetIds.length > 0) {
      const sheets = await this.sheetRepository.find({
        where: { id: In(createSessionDto.sheetIds) },
      });
      savedSession.sheets = sheets;
      await this.sessionRepository.save(savedSession);
    }

    return this.findOne(savedSession.id);
  }

  async findAll(courseId?: string): Promise<Session[]> {
    const query = this.sessionRepository.createQueryBuilder('session')
      .leftJoinAndSelect('session.sheets', 'sheet')
      .leftJoinAndSelect('sheet.questions', 'question')
      .leftJoinAndSelect('session.course', 'course');

    if (courseId) {
      query.where('session.courseId = :courseId', { courseId });
    }

    return query.getMany();
  }

  async findOne(id: string): Promise<Session> {
    const session = await this.sessionRepository.findOne({
      where: { id },
      relations: ['course', 'sheets', 'sheets.questions'],
    });

    if (!session) {
      throw new NotFoundException(`Session with ID ${id} not found`);
    }

    // Update status based on current time
    const status = this.calculateStatus(session.opensAt, session.closesAt);
    if (status !== session.status && session.status !== SessionStatus.DRAFT) {
      session.status = status;
      await this.sessionRepository.save(session);
    }

    return session;
  }

  async update(id: string, updateDto: Partial<CreateSessionDto>): Promise<Session> {
    const session = await this.sessionRepository.findOne({ where: { id } });

    if (!session) {
      throw new NotFoundException(`Session with ID ${id} not found`);
    }

    if (updateDto.opensAt || updateDto.closesAt) {
      const opensAt = updateDto.opensAt
        ? new Date(updateDto.opensAt)
        : session.opensAt;
      const closesAt = updateDto.closesAt
        ? new Date(updateDto.closesAt)
        : session.closesAt;

      const status = this.calculateStatus(opensAt, closesAt);
      Object.assign(session, { ...updateDto, opensAt, closesAt, status });
    } else {
      Object.assign(session, updateDto);
    }

    // Update sheets if provided
    if (updateDto.sheetIds) {
      const sheets = await this.sheetRepository.find({
        where: { id: In(updateDto.sheetIds) },
      });
      session.sheets = sheets;
    }

    await this.sessionRepository.save(session);
    
    // Return the updated session with all relations
    return this.findOne(id);
  }

  async publish(id: string): Promise<Session> {
    const session = await this.findOne(id);

    const status = this.calculateStatus(session.opensAt, session.closesAt);
    session.status = status;

    return this.sessionRepository.save(session);
  }

  async joinSession(id: string, passcode: string): Promise<Session> {
    const session = await this.findOne(id);

    if (!session.passcode) {
      throw new ForbiddenException('Session does not require a passcode');
    }

    if (session.passcode !== passcode) {
      throw new ForbiddenException('Invalid passcode');
    }

    // Check if session is active or upcoming
    const status = this.calculateStatus(session.opensAt, session.closesAt);
    if (status === SessionStatus.CLOSED) {
      throw new ForbiddenException('Session is closed');
    }

    return session;
  }
}

