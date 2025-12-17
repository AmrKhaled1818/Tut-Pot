/**
 * Time manipulation helper for testing time-dependent functionality
 * Note: This is a utility for creating test dates, not for manipulating system time
 */
export class TimeManipulationHelper {
  /**
   * Get a date in the past
   */
  static past(hoursAgo: number): Date {
    return new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
  }

  /**
   * Get a date in the future
   */
  static future(hoursFromNow: number): Date {
    return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  }

  /**
   * Get current date
   */
  static now(): Date {
    return new Date();
  }

  /**
   * Get a date X days ago
   */
  static daysAgo(days: number): Date {
    return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  }

  /**
   * Get a date X days from now
   */
  static daysFromNow(days: number): Date {
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  /**
   * Create a date range for active session (opens in past, closes in future)
   */
  static activeSessionRange(hoursDuration: number = 2): {
    opensAt: Date;
    closesAt: Date;
  } {
    const now = new Date();
    return {
      opensAt: new Date(now.getTime() - 1000 * 60 * 60), // 1 hour ago
      closesAt: new Date(now.getTime() + hoursDuration * 60 * 60 * 1000), // X hours from now
    };
  }

  /**
   * Create a date range for upcoming session (both in future)
   */
  static upcomingSessionRange(hoursDuration: number = 2): {
    opensAt: Date;
    closesAt: Date;
  } {
    const now = new Date();
    return {
      opensAt: new Date(now.getTime() + 1000 * 60 * 60), // 1 hour from now
      closesAt: new Date(now.getTime() + (hoursDuration + 1) * 60 * 60 * 1000), // X+1 hours from now
    };
  }

  /**
   * Create a date range for closed session (both in past)
   */
  static closedSessionRange(hoursDuration: number = 2): {
    opensAt: Date;
    closesAt: Date;
  } {
    const now = new Date();
    return {
      opensAt: new Date(now.getTime() - (hoursDuration + 1) * 60 * 60 * 1000), // X+1 hours ago
      closesAt: new Date(now.getTime() - 1000 * 60 * 60), // 1 hour ago
    };
  }
}
