import { SignJWT, jwtVerify } from 'jose';
import type { CustomerSession } from '@/types';

const SECRET = new TextEncoder().encode(
  process.env.CUSTOMER_JWT_SECRET ?? 'fallback-dev-secret-32-chars-min!!'
);
const EXPIRY = '7d';

export async function signCustomerToken(session: CustomerSession): Promise<string> {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(EXPIRY)
    .setIssuedAt()
    .sign(SECRET);
}

export async function verifyCustomerToken(token: string): Promise<CustomerSession | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as CustomerSession;
  } catch {
    return null;
  }
}

export const CUSTOMER_COOKIE = 'sentbiz_customer';
