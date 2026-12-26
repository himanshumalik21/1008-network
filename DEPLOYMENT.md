# Deployment Guide: 1008 (1008.network)

This repository is configured to be deployed directly to GitHub and Vercel with zero configuration required.

## 1. Push to GitHub

```bash
cd /Users/hm/Documents/GitHub/1008-network
git init
git add .
git commit -m "feat: complete production-ready 1008 venture platform"
git branch -M main
git remote add origin https://github.com/YOUR_ORGANIZATION/1008-network.git
git push -u origin main
```

## 2. Deploy to Vercel (Recommended)

1. Navigate to [vercel.com/new](https://vercel.com/new) and select the `1008-network` repository.
2. Vercel will automatically detect Next.js 15.
3. Add Custom Domain: `1008.network` and `www.1008.network`.
4. Click **Deploy**.

## 3. Environment Variables (Optional for PostgreSQL)

The platform works out of the box with resilient in-memory and static data. To connect a live PostgreSQL database:

```env
DATABASE_URL="postgresql://username:password@host:5432/1008_db?schema=public"
```

Run migrations:
```bash
npx prisma db push
```

## Community local review

The board is available at `/community`. Reading, creating, and interacting with posts and comments require an email-verified account with a completed profile. A member’s community username appears with their posts and comments.

1. Start an isolated local PostgreSQL database. For example, with Docker running:

   ```bash
   docker run --rm --name 1008-community-db -e POSTGRES_PASSWORD=local-community-only -p 127.0.0.1:55432:5432 -v 1008-community-data:/var/lib/postgresql/data postgres:17
   ```

2. In a second terminal, use local-only configuration from the repository root:

   ```bash
   export DATABASE_URL='postgresql://postgres:local-community-only@127.0.0.1:55432/postgres'
   export COMMUNITY_ORIGIN='http://localhost:3000'
   export COMMUNITY_SECRET="$(openssl rand -hex 32)"
   export COMMUNITY_MODERATORS='moderator@example.com'
   export COMMUNITY_LOCAL_OTP=1
   npm ci
   npm run db:community
   npm run db:community-password
   npm run dev
   ```

   Retain the same `COMMUNITY_SECRET` across runs with the same database, for example in the ignored `.env.local` file. Changing the key makes existing encrypted records unreadable. Use the exact origin configured above when opening the local site. The local OTP appears only in the server terminal and only under `npm run dev` with the local switch enabled and a loopback origin. To test actual delivery, disable the switch and use Resend or authenticated SMTP with a verified sender.

3. Visit [the local community](http://localhost:3000/community). Use two different email addresses and separate browser sessions to verify email-confirmed signup, return sign-in, password reset, session revocation, all four pillars, post ordering, commenting, reactions, and sign-out. Sign in with the configured moderator address and choose **Add website starter posts** in the moderation queue to populate the four pillars. Report a post as another member, then review and hide it as a moderator. Try duplicate text, external links, and expired or used codes. For moderation testing, use only test accounts and posts.

### Production configuration after review

For a fresh database, apply `npm run db:community` before enabling the web routes. For both fresh and existing community databases, apply `npm run db:community-password` before deploying password sign-in. The latter adds a nullable password hash column and can be rerun safely. Existing OTP-only members can use **Reset password** to set their first password and retain their profile. In-progress OTP-only sign-ins need a fresh code from the updated screen. Prisma Client is generated at install time. Set the exact HTTPS origin, a dedicated key, configured moderator addresses, and a verified Resend or SMTP sender. Use a TLS PostgreSQL connection and encrypted database storage and backups.

Email addresses, names, usernames, and post and comment text are encrypted by the application before they reach PostgreSQL. Identifiers, timestamps, pillar, reaction type, and report category are stored as operational metadata. OTP and session secrets are stored as keyed digests. Passwords use salted, keyed scrypt hashes. Signup and reset codes expire after ten minutes, are limited to their original purpose, and can be used once. A password reset revokes all sessions for that member and requires a fresh sign-in. Keep the encryption key outside the database and its backups. A moderator can review contextual reports for off-topic posts, hide content, and suspend accounts. The automated checks cover submission rates, duplicate text, links, and common spam or scam patterns.

Periodically delete expired `CommunitySession`, `CommunityOtp`, and `CommunityRate` rows where `expiresAt` is in the past. These tables have expiry indexes.
