-- Grant SELECT permission on auth.users to authenticated role
-- This is needed for RLS policies that query auth.users to get email
GRANT SELECT ON auth.users TO authenticated;
