import { Controller, Get, NotFoundException } from '@nestjs/common'
import { getConfig } from '../config'

const bearer = [{ bearerAuth: [] }]

const OPENAPI_DOCUMENT = {
  openapi: '3.0.3',
  info: {
    title: 'PrepKit API',
    description:
      'PrepKit core-loop API: auth, profile, offline attempt sync, diagnostics/mocks, daily challenge, review/SRS, gems and progress. Free tier: English full access; other subjects preview-only.',
    version: '0.1.0',
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'Supabase JWT' },
    },
  },
  paths: {
    '/v1/health': {
      get: { tags: ['health'], summary: 'Liveness check', responses: { '200': { description: 'Service is alive' } } },
    },
    '/v1/health/ready': {
      get: {
        tags: ['health'],
        summary: 'Readiness check (Supabase + seeded content)',
        responses: { '200': { description: 'Ready' }, '503': { description: 'Database unavailable or content not seeded' } },
      },
    },
    '/v1/me': {
      get: {
        tags: ['me'],
        summary: 'Current profile, economy, level, readiness, entitlement',
        security: bearer,
        responses: { '200': { description: 'Profile summary' }, '401': { description: 'Unauthorized' } },
      },
      patch: {
        tags: ['me'],
        summary: 'Update onboarding/profile fields and complete setup',
        security: bearer,
        responses: { '200': { description: 'Updated profile summary' }, '400': { description: 'Validation error' } },
      },
    },
    '/v1/attempts/sync': {
      post: {
        tags: ['attempts'],
        summary: 'Sync a batch of offline/online attempts (idempotent by clientId)',
        security: bearer,
        responses: { '201': { description: 'Sync result + rewards + profile' }, '400': { description: 'Invalid batch' } },
      },
    },
    '/v1/sessions': {
      get: { tags: ['sessions'], summary: 'Session history', security: bearer, responses: { '200': { description: 'Session summaries' } } },
      post: {
        tags: ['sessions'],
        summary: 'Start diagnostic or mock session (free non-English diagnostic is a 5-question preview)',
        security: bearer,
        responses: { '201': { description: 'Session + sanitized questions' }, '402': { description: 'Premium required for non-English mock' } },
      },
    },
    '/v1/sessions/{id}': {
      get: { tags: ['sessions'], summary: 'Get active session questions or submitted result', security: bearer, responses: { '200': { description: 'Session' }, '404': { description: 'Not found' } } },
    },
    '/v1/sessions/{id}/submit': {
      post: {
        tags: ['sessions'],
        summary: 'Submit answers, grade, sync attempts, return review and predicted score',
        security: bearer,
        responses: { '201': { description: 'Session result' }, '409': { description: 'Already submitted' } },
      },
    },
    '/v1/daily': {
      get: {
        tags: ['daily'],
        summary: 'Today’s daily challenge (English for free tier, enrolled subjects for premium)',
        security: bearer,
        responses: { '200': { description: 'Daily challenge with sanitized questions' } },
      },
    },
    '/v1/review': {
      get: {
        tags: ['review'],
        summary: 'Weak review queue + due SRS cards (free tier limited to English)',
        security: bearer,
        responses: { '200': { description: 'Review queue and SRS due cards' } },
      },
    },
    '/v1/gems/spend': {
      post: {
        tags: ['gems'],
        summary: 'Spend gems on hint (5), reveal (15), or streak freeze (20)',
        security: bearer,
        responses: { '201': { description: 'Updated gems/freezes' }, '402': { description: 'Insufficient gems' } },
      },
    },
    '/v1/progress': {
      get: {
        tags: ['progress'],
        summary: 'Readiness, mastery, weak topics, score trend, daily activity',
        security: bearer,
        responses: { '200': { description: 'Progress snapshot' } },
      },
    },
  },
} as const

const DOCS_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PrepKit API Docs</title>
<link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"></head>
<body><div id="swagger-ui"></div>
<script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
<script>window.ui = SwaggerUIBundle({ url: '/v1/openapi.json', dom_id: '#swagger-ui' });</script>
</body></html>`

@Controller()
export class DocsController {
  @Get('openapi.json')
  openapi() {
    if (!getConfig().docsEnabled) throw new NotFoundException()
    return OPENAPI_DOCUMENT
  }

  @Get('docs')
  docs() {
    if (!getConfig().docsEnabled) throw new NotFoundException()
    return DOCS_HTML
  }
}
