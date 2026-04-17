import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { createServerClient } from '@/lib/supabase-server';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],

  callbacks: {
    async signIn({ profile }) {
      const allowedDomain = process.env.GOOGLE_ALLOWED_DOMAIN;
      if (!profile?.email) return false;
      if (allowedDomain && !profile.email.endsWith(`@${allowedDomain}`)) return false;

      const db = createServerClient();
      const { data: existing } = await db
        .from('users')
        .select('id')
        .eq('email', profile.email)
        .single();

      if (!existing) {
        await db.from('users').insert({
          email: profile.email,
          name: profile.name ?? null,
          image: (profile as { picture?: string }).picture ?? null,
          role: 'MANAGER',
        });
      }
      return true;
    },

    async session({ session }) {
      if (!session.user?.email) return session;
      const db = createServerClient();
      const { data: user } = await db
        .from('users')
        .select('id, role')
        .eq('email', session.user.email)
        .single();

      if (user) {
        (session.user as typeof session.user & { id: string; role: string }).id = user.id;
        (session.user as typeof session.user & { id: string; role: string }).role = user.role;
      }
      return session;
    },
  },

  pages: {
    signIn: '/auth/signin',
  },
};
