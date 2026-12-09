
-- BethlehemHub: additional user registration fields

ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS notification_preference TEXT
    NOT NULL DEFAULT 'Email';

-- Restrict notification preferences to supported options.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'users_notification_preference_check'
          AND conrelid = 'public.users'::regclass
    ) THEN
        ALTER TABLE public.users
        ADD CONSTRAINT users_notification_preference_check
        CHECK (
            notification_preference IN ('Phone', 'Email', 'Both')
        );
    END IF;
END $$;
