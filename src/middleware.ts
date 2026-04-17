import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { verifyCustomerToken, CUSTOMER_COOKIE } from '@/lib/customer-auth';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 담당자 포털 보호 (/manager/*)
  if (pathname.startsWith('/manager')) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.redirect(new URL('/auth/signin', req.url));
    }
    return NextResponse.next();
  }

  // 고객 서류 제출 화면 보호 (/case)
  if (pathname.startsWith('/case')) {
    const cookieVal = req.cookies.get(CUSTOMER_COOKIE)?.value;
    if (!cookieVal) {
      return NextResponse.redirect(new URL('/', req.url));
    }
    const session = await verifyCustomerToken(cookieVal);
    if (!session) {
      const res = NextResponse.redirect(new URL('/', req.url));
      res.cookies.delete(CUSTOMER_COOKIE);
      return res;
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/manager/:path*', '/case/:path*'],
};
