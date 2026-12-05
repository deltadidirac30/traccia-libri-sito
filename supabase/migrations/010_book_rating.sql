-- =====================================================================
-- 010 — Voto da 0 a 5 sui libri
-- Una colonna in più sulla scheda: il voto di chi ha letto il libro.
-- Vuota = nessun voto (diverso da 0, che è un voto vero).
-- Non tocca i dati esistenti: tutte le schede di prima restano "senza voto".
-- Le regole di accesso (RLS) della tabella books valgono anche per il voto.
-- =====================================================================
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS rating SMALLINT;

ALTER TABLE public.books DROP CONSTRAINT IF EXISTS books_rating_range;
ALTER TABLE public.books ADD  CONSTRAINT books_rating_range
    CHECK (rating IS NULL OR rating BETWEEN 0 AND 5);
