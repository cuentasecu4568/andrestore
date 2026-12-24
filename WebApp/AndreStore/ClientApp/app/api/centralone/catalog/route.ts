import { CentralOneApiError, getCatalog } from '@/app/lib/centralone';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { error: { code: 'not_found', message: 'No se encontró el recurso.' } },
      { status: 404 },
    );
  }

  try {
    const catalog = await getCatalog();

    return NextResponse.json({
      items: catalog.items.map((product) => ({
        product_id: product.product_id,
        display_name: product.display_name,
        category: product.category,
        product_type: product.product_type,
        region: product.region,
        currency: product.currency,
        requires_target: product.requires_target,
        target_schema: product.target_schema,
        in_stock: product.in_stock,
        available_stock: product.available_stock,
      })),
    });
  } catch (error) {
    if (error instanceof CentralOneApiError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message, request_id: error.requestId } },
        { status: error.status },
      );
    }

    console.error('Central One catalog request failed.', error);
    return NextResponse.json(
      { error: { code: 'centralone_unavailable', message: 'No se pudo consultar el catálogo.' } },
      { status: 502 },
    );
  }
}
