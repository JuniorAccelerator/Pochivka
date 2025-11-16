-- Add stored probability to problems for AI risk widget
ALTER TABLE public.problems
ADD COLUMN IF NOT EXISTS problem_percent INTEGER CHECK (problem_percent BETWEEN 0 AND 100);
