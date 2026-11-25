-- ---------------------------------------------------------------------------
-- Row Level Security for the Danphe Health admin backend (Supabase Postgres).
--
-- Every table gets RLS enabled with NO policies, so the anon/publishable key
-- can never read or write data. The application server connects through
-- Prisma with the pooled Postgres connection (table owner) and is therefore
-- exempt from RLS - which is the only path to the data.
--
-- Run once after `prisma migrate deploy`:
--   psql "$DIRECT_URL" -f prisma/supabase/rls.sql
-- or paste into: Supabase Dashboard -> SQL Editor -> Run.
-- ---------------------------------------------------------------------------

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LoginAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PasswordResetToken" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Module" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Client" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Testimonial" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Faq" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "HomeSection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GlobeMarker" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PricingPlan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Download" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DownloadVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MediaAsset" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DemoRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ContactMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterSubscriber" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LeadNote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SiteSetting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RateLimitEvent" ENABLE ROW LEVEL SECURITY;

-- No policies are created on purpose: anon + authenticated roles stay locked out.
