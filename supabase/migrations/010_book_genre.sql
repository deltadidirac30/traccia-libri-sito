-- Genere letterario del libro (scelto da una lista fissa nel sito, vedi GENRES in supabaseClient.js).
-- Colonna nuova e vuota: i libri già inseriti restano come sono, senza genere.
-- La lista dei generi vive nel sito, così si può cambiare senza toccare il database;
-- qui c'è solo un limite di lunghezza per sicurezza.
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS genre TEXT;

ALTER TABLE public.books DROP CONSTRAINT IF EXISTS books_genre_length;
ALTER TABLE public.books ADD CONSTRAINT books_genre_length
    CHECK (genre IS NULL OR char_length(genre) BETWEEN 1 AND 60);
