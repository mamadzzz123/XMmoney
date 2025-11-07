-- Add DELETE policy for user_stocks so users can delete their own stock holdings
CREATE POLICY "Users can delete their own stocks"
ON public.user_stocks
FOR DELETE
USING (auth.uid() = user_id);

-- Enable required extensions for cron jobs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;