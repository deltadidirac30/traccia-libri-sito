-- -----------------------------------------------------------------------
-- MIGRATION 012 — Sezione film
--
-- Tabelle nuove per i film, i loro like e i loro commenti, con le stesse
-- regole dei libri (privati o condivisi nei gruppi, RLS su tutto).
-- Le tabelle dei libri non vengono toccate.
-- L'unica tabella esistente che cambia è notifications: book_id diventa
-- facoltativo e si aggiungono film_id e film_comment_id, così la campanella
-- avvisa anche per i film. Le notifiche già presenti restano identiche.
-- -----------------------------------------------------------------------

-- 1. Film -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.films (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id      UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    added_by      TEXT        NOT NULL,
    title         TEXT        NOT NULL,
    director      TEXT,
    release_year  INTEGER,
    duration_min  INTEGER,
    genre         TEXT,
    watched_on    DATE,
    watched_where TEXT,
    rating        SMALLINT,
    quote         TEXT,
    summary       TEXT,
    notes         TEXT,
    visibility    TEXT        NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'group')),
    group_ids     UUID[]      NOT NULL DEFAULT '{}',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT films_group_visibility_check CHECK (
        (visibility = 'private' AND array_length(group_ids, 1) IS NULL)
        OR (visibility = 'group' AND array_length(group_ids, 1) > 0)
    ),
    CONSTRAINT films_text_len CHECK (
        char_length(title) BETWEEN 1 AND 300
        AND char_length(coalesce(director, '')) <= 300
        AND char_length(added_by) <= 80
        AND char_length(coalesce(genre, '')) <= 60
        AND char_length(coalesce(quote, '')) <= 2000
        AND char_length(coalesce(summary, '')) <= 1000
        AND char_length(coalesce(notes, '')) <= 10000
        AND coalesce(array_length(group_ids, 1), 0) <= 50
    ),
    CONSTRAINT films_numbers CHECK (
        (release_year IS NULL OR release_year BETWEEN 1880 AND 2100)
        AND (duration_min IS NULL OR duration_min BETWEEN 1 AND 1500)
        AND (rating IS NULL OR rating BETWEEN 0 AND 5)
    ),
    CONSTRAINT films_watched_where CHECK (
        watched_where IS NULL OR watched_where IN ('cinema', 'streaming', 'tv', 'altro')
    )
);

CREATE INDEX IF NOT EXISTS films_owner_idx     ON public.films (owner_id);
CREATE INDEX IF NOT EXISTS films_group_ids_gin ON public.films USING gin (group_ids);
CREATE INDEX IF NOT EXISTS films_created_idx   ON public.films (created_at DESC);

ALTER TABLE public.films ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "films: lettura" ON public.films;
CREATE POLICY "films: lettura" ON public.films
    FOR SELECT TO authenticated
    USING (
        owner_id = (SELECT auth.uid())
        OR (visibility = 'group' AND EXISTS (
            SELECT 1 FROM public.group_members gm
            WHERE gm.group_id = ANY (films.group_ids) AND gm.user_id = (SELECT auth.uid())
        ))
    );

DROP POLICY IF EXISTS "films: inserimento" ON public.films;
CREATE POLICY "films: inserimento" ON public.films
    FOR INSERT TO authenticated
    WITH CHECK (
        owner_id = (SELECT auth.uid())
        AND group_ids <@ ARRAY(SELECT gm.group_id FROM public.group_members gm WHERE gm.user_id = (SELECT auth.uid()))
    );

DROP POLICY IF EXISTS "films: modifica" ON public.films;
CREATE POLICY "films: modifica" ON public.films
    FOR UPDATE TO authenticated
    USING (owner_id = (SELECT auth.uid()))
    WITH CHECK (
        owner_id = (SELECT auth.uid())
        AND group_ids <@ ARRAY(SELECT gm.group_id FROM public.group_members gm WHERE gm.user_id = (SELECT auth.uid()))
    );

-- Come per i libri: elimina il proprietario, oppure un admin di un gruppo del film
DROP POLICY IF EXISTS "films: eliminazione" ON public.films;
CREATE POLICY "films: eliminazione" ON public.films
    FOR DELETE TO authenticated
    USING (
        owner_id = (SELECT auth.uid())
        OR (visibility = 'group' AND EXISTS (
            SELECT 1 FROM public.group_members gm
            WHERE gm.group_id = ANY (films.group_ids) AND gm.user_id = (SELECT auth.uid()) AND gm.role = 'admin'
        ))
    );

REVOKE ALL ON public.films FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.films TO authenticated;

-- 2. Like ai film ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.film_likes (
    film_id    UUID        NOT NULL REFERENCES public.films(id)    ON DELETE CASCADE,
    user_id    UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (film_id, user_id)
);
CREATE INDEX IF NOT EXISTS film_likes_user_idx ON public.film_likes (user_id);
ALTER TABLE public.film_likes ENABLE ROW LEVEL SECURITY;

-- (la sottoquery su films passa dalla RLS di films: solo i film che puoi vedere)
DROP POLICY IF EXISTS "film_likes: lettura" ON public.film_likes;
CREATE POLICY "film_likes: lettura" ON public.film_likes
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.films f WHERE f.id = film_likes.film_id));

DROP POLICY IF EXISTS "film_likes: inserimento" ON public.film_likes;
CREATE POLICY "film_likes: inserimento" ON public.film_likes
    FOR INSERT TO authenticated
    WITH CHECK (user_id = (SELECT auth.uid())
                AND EXISTS (SELECT 1 FROM public.films f WHERE f.id = film_likes.film_id));

DROP POLICY IF EXISTS "film_likes: eliminazione" ON public.film_likes;
CREATE POLICY "film_likes: eliminazione" ON public.film_likes
    FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.film_likes FROM anon;
GRANT SELECT, INSERT, DELETE ON public.film_likes TO authenticated;

-- 3. Commenti ai film -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.film_comments (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    film_id    UUID        NOT NULL REFERENCES public.films(id)    ON DELETE CASCADE,
    user_id    UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content    TEXT        NOT NULL CHECK (char_length(content) BETWEEN 1 AND 1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS film_comments_film_idx ON public.film_comments (film_id, created_at);
CREATE INDEX IF NOT EXISTS film_comments_user_idx ON public.film_comments (user_id);
ALTER TABLE public.film_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "film_comments: lettura" ON public.film_comments;
CREATE POLICY "film_comments: lettura" ON public.film_comments
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.films f WHERE f.id = film_comments.film_id));

DROP POLICY IF EXISTS "film_comments: inserimento" ON public.film_comments;
CREATE POLICY "film_comments: inserimento" ON public.film_comments
    FOR INSERT TO authenticated
    WITH CHECK (user_id = (SELECT auth.uid())
                AND EXISTS (SELECT 1 FROM public.films f WHERE f.id = film_comments.film_id));

DROP POLICY IF EXISTS "film_comments: eliminazione" ON public.film_comments;
CREATE POLICY "film_comments: eliminazione" ON public.film_comments
    FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.film_comments FROM anon;
GRANT SELECT, INSERT, DELETE ON public.film_comments TO authenticated;

-- 4. Notifiche anche per i film ---------------------------------------------------
ALTER TABLE public.notifications ALTER COLUMN book_id DROP NOT NULL;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS film_id         UUID REFERENCES public.films(id)         ON DELETE CASCADE;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS film_comment_id UUID REFERENCES public.film_comments(id) ON DELETE CASCADE;

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD  CONSTRAINT notifications_type_check
    CHECK (type IN ('book', 'like', 'comment', 'film', 'film_like', 'film_comment'));

-- Ogni notifica riguarda esattamente un libro oppure un film
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_subject_check;
ALTER TABLE public.notifications ADD  CONSTRAINT notifications_subject_check CHECK (
    (type IN ('book', 'like', 'comment')               AND book_id IS NOT NULL AND film_id IS NULL)
    OR (type IN ('film', 'film_like', 'film_comment')  AND film_id IS NOT NULL AND book_id IS NULL)
);

CREATE INDEX IF NOT EXISTS notifications_film_idx         ON public.notifications (film_id);
CREATE INDEX IF NOT EXISTS notifications_film_comment_idx ON public.notifications (film_comment_id);
CREATE UNIQUE INDEX IF NOT EXISTS notifications_film_like_once
    ON public.notifications (user_id, actor_id, film_id) WHERE type = 'film_like';
CREATE UNIQUE INDEX IF NOT EXISTS notifications_film_once
    ON public.notifications (user_id, film_id) WHERE type = 'film';

-- Nuovo film condiviso (o film esistente condiviso con un gruppo nuovo)
CREATE OR REPLACE FUNCTION public.notify_film_shared()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_new_groups UUID[];
BEGIN
    IF NEW.visibility <> 'group' THEN RETURN NEW; END IF;

    IF TG_OP = 'INSERT' THEN
        v_new_groups := NEW.group_ids;
    ELSE
        SELECT COALESCE(array_agg(g), '{}') INTO v_new_groups
        FROM unnest(NEW.group_ids) AS g
        WHERE OLD.visibility <> 'group' OR NOT (g = ANY (OLD.group_ids));
    END IF;

    IF COALESCE(array_length(v_new_groups, 1), 0) = 0 THEN RETURN NEW; END IF;

    INSERT INTO public.notifications (user_id, actor_id, type, film_id, group_id)
    SELECT DISTINCT ON (gm.user_id) gm.user_id, NEW.owner_id, 'film', NEW.id, gm.group_id
    FROM public.group_members gm
    WHERE gm.group_id = ANY (v_new_groups)
      AND gm.user_id <> NEW.owner_id
    ORDER BY gm.user_id, gm.joined_at
    ON CONFLICT DO NOTHING;

    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'notify_film_shared: %', SQLERRM;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_film_shared ON public.films;
CREATE TRIGGER trg_notify_film_shared
    AFTER INSERT OR UPDATE OF visibility, group_ids ON public.films
    FOR EACH ROW EXECUTE FUNCTION public.notify_film_shared();

-- Like a un tuo film
CREATE OR REPLACE FUNCTION public.notify_film_liked()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.notifications (user_id, actor_id, type, film_id)
    SELECT f.owner_id, NEW.user_id, 'film_like', NEW.film_id
    FROM public.films f
    WHERE f.id = NEW.film_id AND f.owner_id <> NEW.user_id
    ON CONFLICT DO NOTHING;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'notify_film_liked: %', SQLERRM;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_film_liked ON public.film_likes;
CREATE TRIGGER trg_notify_film_liked
    AFTER INSERT ON public.film_likes
    FOR EACH ROW EXECUTE FUNCTION public.notify_film_liked();

-- Like tolto prima che fosse letto: l'avviso sparisce
CREATE OR REPLACE FUNCTION public.notify_film_unliked()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    DELETE FROM public.notifications
    WHERE type = 'film_like' AND actor_id = OLD.user_id AND film_id = OLD.film_id AND read_at IS NULL;
    RETURN OLD;
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'notify_film_unliked: %', SQLERRM;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_film_unliked ON public.film_likes;
CREATE TRIGGER trg_notify_film_unliked
    AFTER DELETE ON public.film_likes
    FOR EACH ROW EXECUTE FUNCTION public.notify_film_unliked();

-- Commento: avvisa il proprietario del film e chi ha già commentato quel film
CREATE OR REPLACE FUNCTION public.notify_film_commented()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.notifications (user_id, actor_id, type, film_id, film_comment_id)
    SELECT r.user_id, NEW.user_id, 'film_comment', NEW.film_id, NEW.id
    FROM (
        SELECT f.owner_id AS user_id FROM public.films f WHERE f.id = NEW.film_id
        UNION
        SELECT c.user_id FROM public.film_comments c WHERE c.film_id = NEW.film_id AND c.id <> NEW.id
    ) r
    WHERE r.user_id IS NOT NULL AND r.user_id <> NEW.user_id;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'notify_film_commented: %', SQLERRM;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_film_commented ON public.film_comments;
CREATE TRIGGER trg_notify_film_commented
    AFTER INSERT ON public.film_comments
    FOR EACH ROW EXECUTE FUNCTION public.notify_film_commented();

REVOKE ALL ON FUNCTION public.notify_film_shared()    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_film_liked()     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_film_unliked()   FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_film_commented() FROM PUBLIC, anon, authenticated;

-- 5. Eliminazione account: i film condivisi nei gruppi che spariscono -------------
--    (stessa logica dei libri: i gruppi di cui eri l'unico admin vengono eliminati,
--    e i film degli altri restano solo negli altri loro gruppi, o diventano privati)
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_group_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Accesso richiesto'; END IF;
    FOR v_group_id IN
        SELECT gm.group_id FROM public.group_members gm
        WHERE gm.user_id = auth.uid() AND gm.role = 'admin'
          AND NOT EXISTS (SELECT 1 FROM public.group_members gm2
              WHERE gm2.group_id = gm.group_id AND gm2.user_id != auth.uid() AND gm2.role = 'admin')
    LOOP
        UPDATE public.books SET group_ids = array_remove(group_ids, v_group_id)
        WHERE v_group_id = ANY(group_ids) AND owner_id != auth.uid();
        UPDATE public.books SET visibility = 'private'
        WHERE owner_id != auth.uid() AND visibility = 'group'
          AND (array_length(group_ids, 1) IS NULL OR array_length(group_ids, 1) = 0);
        UPDATE public.films SET group_ids = array_remove(group_ids, v_group_id)
        WHERE v_group_id = ANY(group_ids) AND owner_id != auth.uid();
        UPDATE public.films SET visibility = 'private'
        WHERE owner_id != auth.uid() AND visibility = 'group'
          AND (array_length(group_ids, 1) IS NULL OR array_length(group_ids, 1) = 0);
        DELETE FROM public.groups WHERE id = v_group_id;
    END LOOP;
    DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;
REVOKE EXECUTE ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
