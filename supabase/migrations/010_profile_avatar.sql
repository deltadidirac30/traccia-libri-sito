-- -----------------------------------------------------------------------
-- 010 — Immagine del profilo (pupazzetto)
-- Si salva solo il nome del pupazzetto (es. 'volpe'); i disegni stanno
-- in avatars.js. NULL = nessun pupazzetto, si vede l'iniziale.
-- -----------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar TEXT;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_avatar_format;
ALTER TABLE public.profiles ADD  CONSTRAINT profiles_avatar_format
    CHECK (avatar IS NULL OR avatar ~ '^[a-z]{2,20}$');

-- Come il nickname: leggibile dai compagni di gruppo, modificabile solo dal proprietario (RLS già presente)
GRANT SELECT (avatar) ON public.profiles TO authenticated;
GRANT UPDATE (avatar) ON public.profiles TO authenticated;
