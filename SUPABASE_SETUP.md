# Supabase Setup Guide

To ensure your data saves correctly to the cloud, you need to create the following tables in your Supabase SQL Editor.

### 1. Create Tables

Copy and paste the following SQL into your Supabase SQL Editor and run it:

```sql
-- Merchants Table
CREATE TABLE IF NOT EXISTS merchants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  "pageName" TEXT NOT NULL,
  "pageLink" TEXT,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  "deliveryCharges" JSONB NOT NULL,
  "codCharges" JSONB NOT NULL,
  "weightCharges" JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Areas Table
CREATE TABLE IF NOT EXISTS areas (
  id TEXT PRIMARY KEY,
  "siteType" TEXT NOT NULL,
  district TEXT NOT NULL,
  area TEXT NOT NULL,
  "postCode" TEXT,
  "homeDelivery" BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Parcels Table
CREATE TABLE IF NOT EXISTS parcels (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  "merchantId" TEXT NOT NULL,
  "invoiceNumber" TEXT NOT NULL,
  "merchantInvoice" TEXT NOT NULL,
  "customerName" TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  "areaId" TEXT NOT NULL,
  weight NUMERIC NOT NULL,
  amount NUMERIC NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL,
  name TEXT NOT NULL,
  password TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 2. Disable RLS (For Testing)

By default, Supabase enables Row Level Security (RLS) which blocks all inserts. For this app to work without complex auth setup, you should disable RLS for these tables or add "Enable All" policies.

Run this to disable RLS for all tables:

```sql
ALTER TABLE merchants DISABLE ROW LEVEL SECURITY;
ALTER TABLE areas DISABLE ROW LEVEL SECURITY;
ALTER TABLE parcels DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
```

### 3. Verify Environment Variables

Make sure you have set the following in your project settings:
- `VITE_SUPABASE_URL`: Your Supabase Project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase Anon Key
