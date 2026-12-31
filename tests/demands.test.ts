import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { demandSchema, MAX_BUDGET_CENTS } from '@/lib/demand';

const { findMany, create } = vi.hoisted(() => ({ findMany: vi.fn(), create: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { demand: { findMany, create } } }));

import { GET, POST } from '@/app/api/demands/route';

const validDemand = {
  title: 'Cuffie wireless',
  description: 'Cancellazione del rumore',
  category: 'Tecnologia',
  budgetMax: 15_000,
  quantity: 1,
  country: 'IT',
  urgency: 'Flexible'
};

function request(url: string, body?: unknown) {
  return new NextRequest(url, body === undefined ? undefined : {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
}

describe('Demand validation', () => {
  it('accepts valid requests and defaultable optional fields', () => {
    const parsed = demandSchema.parse({ title: 'Richiesta valida', category: 'Casa', budgetMax: 1500 });
    expect(parsed.description).toBe('');
    expect(demandSchema.parse({ title: 'Senza categoria', budgetMax: 1500 }).category).toBe('');
    expect(parsed.quantity).toBe(1);
    expect(parsed.country).toBe('IT');
  });

  it('accepts categories outside the starter set and rejects oversized category, budget, country and quantity', () => {
    expect(demandSchema.safeParse({ ...validDemand, category: 'Musica / strumenti artigianali' }).success).toBe(true);
    expect(demandSchema.safeParse({ ...validDemand, category: 'x'.repeat(101) }).success).toBe(false);
    expect(demandSchema.safeParse({ ...validDemand, budgetMax: MAX_BUDGET_CENTS + 1 }).success).toBe(false);
    expect(demandSchema.safeParse({ ...validDemand, country: 'ITA' }).success).toBe(false);
    expect(demandSchema.safeParse({ ...validDemand, quantity: 0 }).success).toBe(false);
  });
});

describe('/api/demands', () => {
  beforeEach(() => vi.resetAllMocks());

  it('creates a request and normalizes the country code', async () => {
    create.mockImplementation(async ({ data }) => ({ id: 'd-1', ...data }));
    const response = await POST(request('http://localhost/api/demands', { ...validDemand, country: 'it' }));
    const payload = await response.json();
    expect(response.status).toBe(201);
    expect(payload.demand.country).toBe('IT');
    expect(create).toHaveBeenCalledOnce();
  });

  it('rejects invalid requests without writing them', async () => {
    const response = await POST(request('http://localhost/api/demands', { ...validDemand, budgetMax: -50 }));
    expect(response.status).toBe(422);
    expect(create).not.toHaveBeenCalled();
  });

  it('returns 400 for malformed JSON', async () => {
    const malformed = new NextRequest('http://localhost/api/demands', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{broken'
    });
    const response = await POST(malformed);
    expect(response.status).toBe(400);
  });

  it('retrieves requests using text and category filters', async () => {
    findMany.mockResolvedValue([{ id: 'd-1', ...validDemand, category: 'Musica / strumenti' }]);
    const response = await GET(request('http://localhost/api/demands?q=cuffie&category=Musica%20%2F%20strumenti'));
    expect(response.status).toBe(200);
    expect((await response.json()).demands).toHaveLength(1);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        category: 'Musica / strumenti',
        OR: [{ title: { contains: 'cuffie' } }, { description: { contains: 'cuffie' } }]
      }),
      take: 100
    }));
  });

  it('retrieves all categories when no category filter is selected', async () => {
    findMany.mockResolvedValue([]);
    const response = await GET(request('http://localhost/api/demands?q=monitor'));
    expect(response.status).toBe(200);
    const { where } = findMany.mock.calls[0][0];
    expect(where).not.toHaveProperty('category');
    expect(where.OR[0].title.contains).toBe('monitor');
  });

  it('returns a safe error when database reads fail', async () => {
    findMany.mockRejectedValue(new Error('database secret detail'));
    const response = await GET(request('http://localhost/api/demands'));
    expect(response.status).toBe(503);
    expect(await response.json()).not.toHaveProperty('stack');
  });

  it('returns a safe error when database writes fail', async () => {
    create.mockRejectedValue(new Error('database secret detail'));
    const response = await POST(request('http://localhost/api/demands', validDemand));
    expect(response.status).toBe(503);
    expect(await response.json()).not.toHaveProperty('stack');
  });
});
