import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { demandCategories, demandSchema } from '@/lib/demand';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim();
  const category = request.nextUrl.searchParams.get('category')?.trim();
  const validCategory = demandCategories.find((item) => item === category);

  try {
    const demands = await prisma.demand.findMany({
      where: {
        status: 'OPEN',
        ...(validCategory ? { category: validCategory } : {}),
        ...(q ? { OR: [{ title: { contains: q } }, { description: { contains: q } }] } : {})
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });
    return NextResponse.json({ demands });
  } catch {
    return NextResponse.json({ error: 'Impossibile recuperare le richieste in questo momento.' }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Corpo JSON non valido.' }, { status: 400 });
  }

  const parsed = demandSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Controlla i campi inseriti.', details: parsed.error.flatten() }, { status: 422 });
  }

  try {
    const demand = await prisma.demand.create({
      data: { ...parsed.data, country: parsed.data.country.toUpperCase() }
    });
    return NextResponse.json({ demand }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Non è stato possibile pubblicare la richiesta. Riprova.' }, { status: 503 });
  }
}
