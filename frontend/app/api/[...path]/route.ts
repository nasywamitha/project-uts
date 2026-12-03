import { NextRequest, NextResponse } from 'next/server';
import { getBackendOrigin } from '@/lib/api';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const FORWARDED_REQUEST_HEADERS = [
  'authorization',
  'content-type',
  'accept',
  'accept-language',
];

const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'content-disposition',
  'cache-control',
];

async function proxyRequest(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const backendOrigin = getBackendOrigin();
  const targetPath = path.map((seg) => encodeURIComponent(seg)).join('/');
  const search = request.nextUrl.search || '';
  const targetUrl = `${backendOrigin}/api/${targetPath}${search}`;

  const headers = new Headers();
  for (const key of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(key);
    if (value) {
      headers.set(key, value);
    }
  }

  const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(
    request.method.toUpperCase()
  );
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const backendRes = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: 'no-store',
      redirect: 'manual',
    });

    const responseHeaders = new Headers();
    for (const key of FORWARDED_RESPONSE_HEADERS) {
      const value = backendRes.headers.get(key);
      if (value) {
        responseHeaders.set(key, value);
      }
    }

    if (
      backendRes.status === 204 ||
      backendRes.status === 205 ||
      backendRes.status === 304
    ) {
      return new NextResponse(null, {
        status: backendRes.status,
        headers: responseHeaders,
      });
    }

    const resBuffer = await backendRes.arrayBuffer();
    return new NextResponse(resBuffer, {
      status: backendRes.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('Backend proxy error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Tidak dapat terhubung ke server backend.',
      },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
