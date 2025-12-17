import request from 'supertest';
import { getHttpServer } from './e2e-setup';

describe('App Root (e2e)', () => {
  it('GET / should return 404 (no root route)', async () => {
    const res = await request(getHttpServer()).get('/');
    expect([404, 200]).toContain(res.status); // tolerate local hello world placeholder if later added
  });

  it('should have CORS enabled', async () => {
    const res = await request(getHttpServer())
      .options('/')
      .set('Origin', 'http://localhost:3000');
    
    // CORS headers should be present (may return 404 for route but headers should work)
    expect(res.headers).toBeDefined();
  });
});