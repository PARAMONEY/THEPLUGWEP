# Setup Instructions

This project requires environment variables to function. Create a `.env` file in the project root with the following variables:

## Required Environment Variables

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Stripe Configuration
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# Cloudflare R2 Configuration
R2_ACCOUNT_ID=your_r2_account_id
R2_ACCESS_KEY_ID=your_r2_access_key_id
R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
R2_BUCKET=your_r2_bucket_name

# Discord Configuration
DISCORD_ANNOUNCE_WEBHOOK_URL=your_discord_webhook_url

# Site Configuration
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000/auth/callback
```

## Getting Started

1. Install dependencies (already done):
   ```bash
   npm install --legacy-peer-deps
   ```

2. Create your `.env` file with the variables above

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Services Needed

- **Supabase**: For database and authentication
- **Stripe**: For payment processing
- **Cloudflare R2**: For file storage
- **Discord**: For announcements (optional)

## Database Setup

Make sure your Supabase project has the required tables:
- `products`
- `pricing_tiers`
- `digital_categories`
- `license_keys`
- And any other required tables based on the lib/queries.ts file