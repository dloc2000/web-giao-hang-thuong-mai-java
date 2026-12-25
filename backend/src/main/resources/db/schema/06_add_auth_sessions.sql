CREATE TABLE IF NOT EXISTS public.auth_sessions (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    session_token_hash varchar(64) NOT NULL UNIQUE,
    csrf_token_hash varchar(64) NOT NULL,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_active
    ON public.auth_sessions (user_id, expires_at)
    WHERE revoked_at IS NULL;
