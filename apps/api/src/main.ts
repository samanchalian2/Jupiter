import 'reflect-metadata';
import { createHash, randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { routeTemplate } from '@observability/core';
import { startIncidentHttps } from './platform-integration/incident-https.js';
import { InvestigationService } from './platform-integration/investigation.service.js';
import { IncidentInbox } from './platform-integration/incident-inbox.service.js';
import { PlatformPairingService } from './platform-integration/pairing.service.js';
import { AppModule } from './app.module.js';
import { applySecurityHeaders, FixedWindowRateLimiter } from './observability/request-guard.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser('json',{limit:'512kb'});
  app.setGlobalPrefix('api/v1');
  const webOrigins=process.env.WEB_ORIGIN?.split(',').map(origin=>origin.trim())??['http://localhost:5173','http://127.0.0.1:5173'];
  app.enableCors((request,callback)=>{
    const path=request.url??'';
    if(path.startsWith('/api/v1/observability/')&&!path.startsWith('/api/v1/observability/jupiter/'))callback(null,{origin:false,preflightContinue:true});
    else callback(null,{origin:webOrigins,methods:['GET','HEAD','POST','PUT','OPTIONS'],allowedHeaders:['content-type','authorization','x-organization-id','x-request-id','traceparent','idempotency-key'],exposedHeaders:['Retry-After'],credentials:true});
  });
  const limiter = new FixedWindowRateLimiter(Number(process.env.RATE_LIMIT_PER_MINUTE ?? 120));
  const loginLimiter = new FixedWindowRateLimiter(Number(process.env.AUTH_RATE_LIMIT_PER_MINUTE ?? 10));
  // Smart intake polls a protected status resource for as long as 90 seconds.
  // Its finite budget must not be consumed by unrelated page requests.
  const intakePollLimiter = new FixedWindowRateLimiter(Number(process.env.INTAKE_POLL_RATE_LIMIT_PER_MINUTE ?? 240));
  app.use((request: { ip?: string; method: string; originalUrl?: string; headers: Record<string, string | undefined> }, response: { statusCode: number; status(code: number): { json(value: object): void }; setHeader(name: string, value: string): void; on(event: string, listener: () => void): void }, next: () => void) => {
    const claim=request.headers['x-request-id'];const requestId=claim&&/^[A-Za-z0-9_.:-]{1,100}$/.test(claim)?claim:randomUUID();
    request.headers['x-request-id']=requestId;
    response.setHeader('X-Request-Id', requestId);
    applySecurityHeaders(response);
    const startedAt = performance.now();
    response.on('finish', () => console.info(JSON.stringify({ event: 'http.request', requestId, method: request.method, path: routeTemplate(request.originalUrl??'/'), statusCode: response.statusCode, durationMs: Math.round(performance.now() - startedAt) })));
    const client = request.ip ?? 'unknown';
    const loginRequest = request.method === 'POST' && request.originalUrl?.split('?')[0] === '/api/v1/auth/login';
    const intakePoll = request.method === 'GET' && /^\/api\/v1\/ticket-intakes\/[^/?]+$/.test(request.originalUrl?.split('?')[0] ?? '');
    // Keep anonymous requests IP-limited, but do not let authenticated users
    // behind the same NAT consume one another's allowance. Never retain or log
    // a bearer token itself.
    const bearer = request.headers.authorization;
    const clientKey = bearer ? createHash('sha256').update(bearer).digest('hex') : client;
    const activeLimiter = loginRequest ? loginLimiter : intakePoll ? intakePollLimiter : limiter;
    if (!activeLimiter.allow(loginRequest ? client : clientKey)) {
      return response.status(429).json({ message: loginRequest ? 'Too many login attempts' : 'Too many requests' });
    }
    next();
  });
  // The API is normally published through the web reverse proxy.  Binding to
  // loopback by default keeps a deployment from accidentally exposing its
  // application port when only the proxy should be reachable.
  await startIncidentHttps(app.get(IncidentInbox),app.get(InvestigationService),app.get(PlatformPairingService));
  await app.listen(Number(process.env.API_PORT ?? 3000), process.env.API_HOST ?? '127.0.0.1');
}

void bootstrap();
