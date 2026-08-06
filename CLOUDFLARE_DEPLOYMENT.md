# Cloudflare Pages Deployment Guide

## Method 1: Git Integration (Recommended)

### Step 1: Push to GitHub
```bash
cd "C:\Users\illi_\Downloads\theplug (3)"
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/PARAMONEY/THEPLUGWEP.git
git push -u origin main
```

### Step 2: Set up Cloudflare Pages
1. Go to Cloudflare Dashboard → **Pages** → **Create a project**
2. Choose **Connect to Git**
3. Select your repository: `PARAMONEY/THEPLUGWEP`
4. Configure build settings:
   - **Framework preset**: Next.js
   - **Build command**: `npm run build`
   - **Build output directory**: `.next`
   - **Node.js version**: 20

### Step 3: Configure Environment Variables
In Cloudflare Pages → Settings → Environment Variables, add your credentials from the .env.example file:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
- STRIPE_SECRET_KEY
- STRIPE_WEBHOOK_SECRET
- R2_ACCOUNT_ID
- R2_ACCESS_KEY_ID
- R2_SECRET_ACCESS_KEY
- R2_BUCKET
- NEXT_PUBLIC_SITE_URL
- NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL

### Step 4: Deploy
1. Click **Save and Deploy**
2. Cloudflare will build and deploy your site
3. Once deployed, you'll get a URL like `https://theplug.pages.dev`

### Step 5: Custom Domain
1. In Cloudflare Pages → Custom Domains
2. Add `the-plug.uk` and `www.the-plug.uk`
3. Update DNS records to point to Pages

## Important Notes

1. **Next.js 16 Compatibility**: Next.js 16 is very new, so Cloudflare Pages might have limited support. If the build fails, you may need to downgrade to Next.js 15.

2. **Server Components**: Cloudflare Pages has limited support for Next.js server components. You might need to switch to static generation where possible.

3. **API Routes**: API routes might not work perfectly on Cloudflare Pages. Consider using Cloudflare Workers for API endpoints.

4. **Environment Variables**: Make sure to add ALL environment variables to Cloudflare Pages settings.

## Troubleshooting

If the build fails:
1. Check the build logs in Cloudflare Pages
2. Try changing Node.js version to 18 or 20
3. Consider downgrading Next.js to 15.x if needed
4. Make sure all environment variables are set

## Alternative: Vercel Deployment

If Cloudflare Pages doesn't work well with Next.js 16, consider deploying to Vercel (which has better Next.js support):

1. Push to GitHub
2. Go to vercel.com → Import Project
3. Connect your GitHub repo
4. Add environment variables
5. Deploy

Vercel is built specifically for Next.js and will have the best compatibility.