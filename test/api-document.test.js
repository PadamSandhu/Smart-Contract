'use strict';

const assert = require('assert');
const request = require('supertest');
const { createApp } = require('../backend/src/app');

function buildApiPayload(overrides) {
  return Object.assign(
    {
      jurisdiction: 'ON',
      landlords: [
        { fullName: 'Claire Bennett', email: 'claire@example.com', phone: '416-555-0133' }
      ],
      tenants: [
        { fullName: 'Devon Brooks', email: 'devon@example.com', phone: '416-555-0177' }
      ],
      property: {
        streetAddress: '55 Bloor Street East',
        unit: '1104',
        city: 'Toronto',
        region: 'Ontario',
        postalCode: 'M4W 1A9',
        permittedUse: 'residential',
        furnished: false,
        condoRulesApply: false,
        parkingSpaces: 1,
        keySets: 2
      },
      term: {
        type: 'fixed',
        startDate: '2019-09-01',
        endDate: '2020-08-31',
        signingDate: '2019-07-21'
      },
      financials: {
        monthlyRent: 2100,
        paymentDueDay: 1,
        paymentMethod: 'e-transfer',
        securityDeposit: 2100,
        keyDeposit: 80,
        petDeposit: 0
      },
      clauses: {
        noticePeriodDays: 60,
        entryNoticeHours: 24,
        petsPolicy: 'permitted',
        petsDetails: 'Cats permitted.',
        smokingPolicy: 'prohibited',
        subletPolicy: 'written-consent',
        utilities: [
          { name: 'Electricity', responsibleParty: 'tenant', tenantSharePercent: 100 },
          { name: 'Heat', responsibleParty: 'landlord', tenantSharePercent: 0 }
        ],
        additionalTerms: []
      }
    },
    overrides || {}
  );
}

describe('Express REST Endpoints & XSS-Safe EJS Document Renderer', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  it('returns health and supported statutory jurisdiction profiles', async () => {
    const healthRes = await request(app).get('/api/health').expect(200);
    assert.strictEqual(healthRes.body.status, 'ok');
    assert.strictEqual(healthRes.body.agreementsStored, 0);

    const jurRes = await request(app).get('/api/jurisdictions').expect(200);
    assert.strictEqual(jurRes.body.defaultJurisdiction, 'ON');
    assert.strictEqual(jurRes.body.jurisdictions.length, 5);
  });

  it('validates draft agreements via POST /api/agreements/validate without persisting them', async () => {
    const validRes = await request(app)
      .post('/api/agreements/validate')
      .send(buildApiPayload())
      .expect(200);

    assert.strictEqual(validRes.body.valid, true);
    assert.ok(/^[a-f0-9]{64}$/.test(validRes.body.digest.agreementHash));

    const healthAfter = await request(app).get('/api/health').expect(200);
    assert.strictEqual(healthAfter.body.agreementsStored, 0);

    const invalidRes = await request(app)
      .post('/api/agreements/validate')
      .send(
        buildApiPayload({
          term: { type: 'fixed', startDate: '2020-05-01', endDate: '2020-04-01' }
        })
      )
      .expect(200);

    assert.strictEqual(invalidRes.body.valid, false);
    assert.ok(invalidRes.body.errors.some((e) => e.code === 'END_DATE_BEFORE_START'));
  });

  it('rejects malformed JSON and non-object JSON arrays cleanly with HTTP 400', async () => {
    const malformed = await request(app)
      .post('/api/agreements/validate')
      .set('Content-Type', 'application/json')
      .send('{"broken": ')
      .expect(400);

    assert.strictEqual(malformed.body.error, 'Malformed JSON request body');

    const arrayBody = await request(app)
      .post('/api/agreements')
      .send(['not-an-object'])
      .expect(400);

    assert.strictEqual(arrayBody.body.valid, false);
  });

  it('creates finalized agreements, retrieves them with verified audit chains, and rejects invalid drafts with 422', async () => {
    await request(app)
      .post('/api/agreements')
      .send(
        buildApiPayload({
          financials: {
            monthlyRent: 2000,
            paymentDueDay: 1,
            paymentMethod: 'e-transfer',
            securityDeposit: 5000,
            keyDeposit: 50,
            petDeposit: 0
          }
        })
      )
      .expect(422);

    const createRes = await request(app)
      .post('/api/agreements')
      .send(buildApiPayload())
      .expect(201);

    const id = createRes.body.id;
    assert.ok(id.startsWith('agr_'));
    assert.strictEqual(createRes.headers.location, '/api/agreements/' + id);
    assert.strictEqual(createRes.body.integrity.verified, true);
    assert.strictEqual(createRes.body.auditTrail.length, 1);

    const getRes = await request(app).get('/api/agreements/' + id).expect(200);
    assert.strictEqual(getRes.body.digest.agreementHash, createRes.body.digest.agreementHash);
    assert.strictEqual(getRes.body.integrity.verified, true);

    await request(app).get('/api/agreements/agr_nonexistent123').expect(404);
  });

  it('renders printable lease HTML with strict CSP headers, audit logging, and full XSS escaping', async () => {
    const xssPayload = buildApiPayload({
      landlords: [
        {
          fullName: 'Claire <script>alert("xss")</script> Bennett',
          email: 'claire@example.com',
          phone: '416-555-0133'
        }
      ],
      property: {
        streetAddress: '55 Bloor " onload="evil()" <img src=x onerror=alert(1)>',
        unit: '<b>1104</b>',
        city: 'Toronto',
        region: 'Ontario',
        postalCode: 'M4W 1A9',
        permittedUse: 'residential',
        furnished: false,
        condoRulesApply: false,
        parkingSpaces: 1,
        keySets: 2
      },
      clauses: {
        noticePeriodDays: 60,
        entryNoticeHours: 24,
        petsPolicy: 'prohibited',
        petsDetails: '<svg onload=alert(2)>',
        smokingPolicy: 'prohibited',
        subletPolicy: 'written-consent',
        utilities: [
          { name: 'Electricity & <Gas>', responsibleParty: 'tenant', tenantSharePercent: 100 }
        ],
        additionalTerms: [
          'Custom rider with <iframe src="javascript:alert(3)"></iframe> tag'
        ]
      }
    });

    const created = await request(app)
      .post('/api/agreements')
      .send(xssPayload)
      .expect(201);

    const docRes = await request(app)
      .get('/api/agreements/' + created.body.id + '/document')
      .expect(200);

    assert.ok(/text\/html/.test(docRes.headers['content-type']));
    assert.ok(docRes.headers['content-security-policy'].includes("default-src 'none'"));
    assert.strictEqual(docRes.headers['x-content-type-options'], 'nosniff');
    assert.strictEqual(docRes.headers['x-frame-options'], 'DENY');

    const html = docRes.text;
    assert.strictEqual(html.includes('<script>'), false);
    assert.strictEqual(html.includes('<img src=x'), false);
    assert.strictEqual(html.includes('<svg onload'), false);
    assert.strictEqual(html.includes('<iframe'), false);
    assert.ok(html.includes('&lt;script&gt;alert('));
    assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
    assert.ok(html.includes('&lt;iframe src='));
    assert.ok(html.includes(created.body.digest.agreementHash));

    const afterRender = await request(app)
      .get('/api/agreements/' + created.body.id)
      .expect(200);

    assert.strictEqual(afterRender.body.auditTrail.length, 2);
    assert.strictEqual(afterRender.body.auditTrail[1].action, 'DOCUMENT_RENDERED');
    assert.strictEqual(afterRender.body.integrity.verified, true);
  });

  it('rejects malformed agreement IDs and unknown API routes with HTTP 404', async () => {
    await request(app).get('/api/agreements/bad$id!').expect(404);
    await request(app).get('/api/agreements/bad$id!/document').expect(404);
    const unknownApi = await request(app).get('/api/does-not-exist').expect(404);
    assert.strictEqual(unknownApi.body.error, 'API endpoint not found');
  });
});
