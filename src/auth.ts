import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const GMAIL_METADATA_SCOPE = "https://www.googleapis.com/auth/gmail.metadata";

/*
 * Google sign-in with the gmail.metadata scope only.
 *
 * - Sessions are JWTs in an encrypted cookie. No auth database.
 * - The Google access token lives in the JWT and is only read on the server
 *   (see getGmailToken in src/lib/session.ts). It is never put in the session
 *   object, so it never reaches the browser.
 * - We don't refresh tokens. An access token lasts an hour, a scan takes under
 *   a minute, and if it has expired we just ask the user to sign in again.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      authorization: {
        params: {
          scope: `openid email profile ${GMAIL_METADATA_SCOPE}`,
          // Always show the consent screen so the Gmail checkbox is visible.
          prompt: "consent",
        },
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  callbacks: {
    jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
        token.accessTokenExpiresAt = account.expires_at;
        // Google lets people untick the Gmail permission. Track whether they granted it.
        token.hasGmail = (account.scope ?? "").split(" ").includes(GMAIL_METADATA_SCOPE);
      }
      return token;
    },
    session({ session, token }) {
      session.hasGmail = Boolean(token.hasGmail);
      return session;
    },
  },
});

declare module "next-auth" {
  interface Session {
    hasGmail: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    accessTokenExpiresAt?: number;
    hasGmail?: boolean;
  }
}
