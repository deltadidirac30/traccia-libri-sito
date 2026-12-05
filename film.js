// =====================================================================
// film.js — cose in comune a tutte le pagine dei film
// Caricato dopo supabaseClient.js, prima dello script della pagina.
// =====================================================================

// Generi dei film: lista fissa, si sceglie da un menu (niente testo libero)
const FILM_GENRES = [
    'Animazione', 'Avventura', 'Azione', 'Biografico', 'Commedia', 'Documentario',
    'Drammatico', 'Fantascienza', 'Fantasy', 'Guerra', 'Horror', 'Musical',
    'Noir', 'Poliziesco', 'Romantico', 'Storico', 'Thriller', 'Western', 'Altro',
];

// Dove l'hai visto (i valori sono quelli salvati nel database)
const FILM_WHERE = { cinema: 'Al cinema', streaming: 'In streaming', tv: 'In TV', altro: 'Altrove' };

// Icona pellicola (stesso stile lucide delle altre)
ICONS.film = '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>';

// Riempie un <select> con una lista; la prima voce vuota vuol dire "nessuno"
function fillSelect(selectEl, items, selected = '', emptyLabel = '—') {
    if (!selectEl) return;
    const entries = Array.isArray(items) ? items.map(v => [v, v]) : Object.entries(items);
    selectEl.innerHTML = `<option value="">${sanitize(emptyLabel)}</option>` +
        entries.map(([v, label]) => `<option value="${sanitize(v)}"${v === selected ? ' selected' : ''}>${sanitize(label)}</option>`).join('');
}

// "1 h 45 min" a partire dai minuti
function formatDuration(min) {
    const m = Number(min);
    if (!m) return '';
    const h = Math.floor(m / 60), r = m % 60;
    return h ? `${h} h${r ? ` ${r} min` : ''}` : `${r} min`;
}

// Voto in stelline (sola lettura). Usa quella dei libri se c'è, così sono identiche.
function filmStars(value, size = 14) {
    if (value === null || value === undefined || value === '') return '';
    if (typeof window.ratingStars === 'function') return window.ratingStars(value, { size });
    const v = Math.max(0, Math.min(5, Number(value)));
    const star = (on) => `<svg class="star${on ? ' on' : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M11.5 2.6a.6.6 0 0 1 1 0l2.7 5.6 6.1.9a.6.6 0 0 1 .3 1l-4.4 4.3 1 6.1a.6.6 0 0 1-.8.6L12 18.2l-5.5 2.9a.6.6 0 0 1-.8-.6l1-6.1-4.4-4.3a.6.6 0 0 1 .3-1l6.1-.9z"/></svg>`;
    return `<span class="rating film-rating" role="img" aria-label="Voto ${v} su 5">${[1, 2, 3, 4, 5].map(i => star(i <= v)).join('')}</span>`;
}

// Riga sotto il titolo: "visto il 30 nov 2026 · in TV"
function watchedLine(film) {
    const parts = [];
    if (film?.watched_on) parts.push(`visto il ${formatDate(film.watched_on)}`);
    const where = { cinema: 'al cinema', streaming: 'in streaming', tv: 'in TV', altro: 'altrove' }[film?.watched_where];
    if (where) parts.push(where);
    return parts.join(' · ');
}

// Locandina tipografica: come la copertina dei libri, con i fori della pellicola
function filmPoster(film, size = 'md') {
    const title    = film?.title ?? '';
    const director = film?.director ?? '';
    const inner = size === 'lg'
        ? `<span class="cover-title">${sanitize(title)}</span>${director ? `<span class="cover-author">${sanitize(director)}</span>` : ''}`
        : size === 'md'
            ? `<span class="cover-initial">${sanitize(title.replace(/^(?:(?:il|lo|la|i|gli|le|un|uno|una|the|a)\s+|(?:l|un|dell)['’]\s*)/i, '').charAt(0).toUpperCase())}</span>`
            : '';
    return `<div class="cover cover-${size} cover-film" style="--cloth:${clothFor(title + director)}" aria-hidden="true">${inner}</div>`;
}

// Interruttore Libri / Film in cima alle pagine
function kindSwitchHtml(active, bookHref, filmHref) {
    return `
        <nav class="kind-switch" aria-label="Libri o film">
            <a href="${bookHref}" class="kind-switch-btn${active === 'book' ? ' active' : ''}"${active === 'book' ? ' aria-current="page"' : ''}>${icon('book', 15)}<span>Libri</span></a>
            <a href="${filmHref}" class="kind-switch-btn${active === 'film' ? ' active' : ''}"${active === 'film' ? ' aria-current="page"' : ''}>${icon('film', 15)}<span>Film</span></a>
        </nav>`;
}

// Scheda del film nelle liste (Tutti i film, I miei film, stanza del gruppo)
function filmCardHtml(film, { meta = '', footer = '' } = {}) {
    const line = watchedLine(film);
    const facts = [film.release_year, film.genre, formatDuration(film.duration_min)].filter(Boolean).join(' · ');
    return `
        <a href="scheda_film.html?id=${encodeURIComponent(film.id)}" class="book-card-main">
            ${filmPoster(film)}
            <div class="book-card-text">
                <div class="book-card-title">${sanitize(film.title)}</div>
                <div class="book-card-author">${sanitize(film.director || facts || '')}</div>
                ${film.director && facts ? `<div class="film-card-facts">${sanitize(facts)}</div>` : ''}
                ${filmStars(film.rating)}
                <div class="book-card-meta">
                    ${meta}
                    ${line ? `<span class="period">${sanitize(line)}</span>` : ''}
                </div>
            </div>
        </a>
        ${footer}`;
}

// Like e commenti di tutti i film visibili (la RLS li limita a quelli che puoi vedere)
async function fetchFilmSocial(uid) {
    const [{ data: likeRows }, { data: commentRows }] = await Promise.all([
        db.from('film_likes').select('film_id, user_id'),
        db.from('film_comments').select('film_id'),
    ]);
    const likes = {}, comments = {}, mine = new Set();
    for (const l of likeRows ?? []) {
        likes[l.film_id] = (likes[l.film_id] ?? 0) + 1;
        if (l.user_id === uid) mine.add(l.film_id);
    }
    for (const c of commentRows ?? []) comments[c.film_id] = (comments[c.film_id] ?? 0) + 1;
    return { likes, comments, mine };
}

function filmSocialBar(film, social) {
    const liked = social.mine.has(film.id);
    return `
        <div class="social-bar">
            <button class="like-btn ${liked ? 'liked' : ''}" data-film-id="${film.id}" aria-pressed="${liked}">
                ${likeInner(liked, social.likes[film.id] ?? 0)}
            </button>
            <a href="scheda_film.html?id=${film.id}#commenti" class="comment-toggle-btn" aria-label="Commenti">
                ${icon('message')}<span>${social.comments[film.id] ?? 0}</span>
            </a>
        </div>`;
}

// Like/unlike su un pulsante .like-btn[data-film-id]
async function toggleFilmLike(btn, uid) {
    btn.disabled = true;
    const filmId   = btn.dataset.filmId;
    const wasLiked = btn.classList.contains('liked');
    const countEl  = btn.querySelector('.like-num, #like-count');
    const count    = parseInt(countEl?.textContent ?? '0', 10) || 0;
    const attr     = countEl?.id === 'like-count' ? 'id="like-count"' : undefined;
    const { error } = wasLiked
        ? await db.from('film_likes').delete().eq('film_id', filmId).eq('user_id', uid)
        : await db.from('film_likes').insert({ film_id: filmId, user_id: uid });
    if (error) {
        showToast(wasLiked ? 'Errore durante la rimozione del like' : 'Errore durante il like', 'error');
    } else {
        btn.classList.toggle('liked', !wasLiked);
        btn.setAttribute('aria-pressed', String(!wasLiked));
        btn.innerHTML = likeInner(!wasLiked, Math.max(0, count + (wasLiked ? -1 : 1)), attr);
    }
    btn.disabled = false;
}

function deleteFilm(filmId, onDone) {
    showConfirm('Sei sicuro di voler eliminare questo film?', async () => {
        const { error } = await db.from('films').delete().eq('id', filmId);
        if (error) {
            showToast('Errore durante l\'eliminazione', 'error');
        } else {
            showToast('Film eliminato', 'success');
            onDone?.();
        }
    });
}
