import request, { Response } from 'supertest';
import { getHttpServer } from '../e2e-setup';

/**
 * HTTP Request Helper for E2E Tests
 * Provides a fluent interface for making HTTP requests with supertest
 */
export class HttpRequestHelper {
  private token: string | null = null;

  /**
   * Set the authorization token for subsequent requests
   */
  setToken(token: string): this {
    this.token = token;
    return this;
  }

  /**
   * Clear the authorization token
   */
  clearToken(): this {
    this.token = null;
    return this;
  }

  /**
   * Get the current token
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * Make a GET request
   */
  get(url: string): request.Test {
    const req = request(getHttpServer()).get(url);
    if (this.token) {
      req.set('Authorization', `Bearer ${this.token}`);
    }
    return req;
  }

  /**
   * Make a POST request
   */
  post(url: string, body?: object): request.Test {
    const req = request(getHttpServer()).post(url);
    if (this.token) {
      req.set('Authorization', `Bearer ${this.token}`);
    }
    if (body) {
      req.send(body);
    }
    return req;
  }

  /**
   * Make a PUT request
   */
  put(url: string, body?: object): request.Test {
    const req = request(getHttpServer()).put(url);
    if (this.token) {
      req.set('Authorization', `Bearer ${this.token}`);
    }
    if (body) {
      req.send(body);
    }
    return req;
  }

  /**
   * Make a PATCH request
   */
  patch(url: string, body?: object): request.Test {
    const req = request(getHttpServer()).patch(url);
    if (this.token) {
      req.set('Authorization', `Bearer ${this.token}`);
    }
    if (body) {
      req.send(body);
    }
    return req;
  }

  /**
   * Make a DELETE request
   */
  delete(url: string): request.Test {
    const req = request(getHttpServer()).delete(url);
    if (this.token) {
      req.set('Authorization', `Bearer ${this.token}`);
    }
    return req;
  }

  /**
   * Make an unauthenticated GET request
   */
  publicGet(url: string): request.Test {
    return request(getHttpServer()).get(url);
  }

  /**
   * Make an unauthenticated POST request
   */
  publicPost(url: string, body?: object): request.Test {
    const req = request(getHttpServer()).post(url);
    if (body) {
      req.send(body);
    }
    return req;
  }
}

/**
 * Response assertion helpers
 */
export function expectSuccess(response: Response, statusCode = 200): void {
  expect(response.status).toBe(statusCode);
}

export function expectCreated(response: Response): void {
  expect(response.status).toBe(201);
}

export function expectBadRequest(response: Response): void {
  expect(response.status).toBe(400);
}

export function expectUnauthorized(response: Response): void {
  expect(response.status).toBe(401);
}

export function expectForbidden(response: Response): void {
  expect(response.status).toBe(403);
}

export function expectNotFound(response: Response): void {
  expect(response.status).toBe(404);
}

export function expectValidationError(response: Response): void {
  expect(response.status).toBe(400);
  expect(response.body).toHaveProperty('message');
}

/**
 * Create a new HttpRequestHelper instance
 */
export function createHttpHelper(): HttpRequestHelper {
  return new HttpRequestHelper();
}

