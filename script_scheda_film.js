// Scheda di un film: dettagli, like e commenti
// (supabaseClient.js e film.js sono già caricati)

let currentUser = null;
const filmId = new URLSearchParams(location.search).get('id');

function fetchLikes() {
    return Promise.all([
        db.from('film_likes').select('*', { count: 'exact', head: true }).eq('film_id', filmId),
        db.from('film_likes').select('film_id').eq('film_id', filmId).eq('user_id', currentUser.id).maybeSingle(),
    ]);
}
function fetchComments() {
    return Promise.resolve(db
        .from('film_comments')
        .select('id, content, created_at, user_id, profiles(nickname)')
        .eq('film_id', filmId)
        .order('created_at', { ascending: true }));
}

async function renderLikes(pending) {
    const [{ count }, { data: mine }] = await pending;
    const liked = !!mine;
    const wrap = document.getElementById('likes-section');
    wrap.innerHTML = `
        <button class="like-btn like-btn-lg ${liked ? 'liked' : ''}" id="like-btn" data-film-id="${sanitize(filmId)}" aria-pressed="${liked}">
            ${likeInner(liked, count ?? 0, 'id="like-count"')}
        </button>`;
    document.getElementById('like-btn').addEventListener('click', (e) => toggleFilmLike(e.currentTarget, currentUser.id));
}

async function renderComments(pending) {
    const { data: comments } = await (pending || fetchComments());
    const listEl = document.getElementById('comments-list');
    listEl.innerHTML = !comments?.length
        ? '<p class="comments-empty">Ancora nessun commento. Scrivi il primo.</p>'
        : comments.map(c => `
            <div class="comment-item" data-id="${sanitize(c.id)}">
                <div class="comment-header">
                    <span class="comment-author">${sanitize(c.profiles?.nickname ?? '?')}</span>
                    <span class="comment-date">${formatDate(c.created_at)}</span>
                    ${c.user_id === currentUser.id ? `<button class="comment-delete-btn" data-id="${sanitize(c.id)}" aria-label="Elimina commento">${icon('x', 14)}</button>` : ''}
                </div>
                <p class="comment-text">${sanitize(c.content)}</p>
            </div>`).join('');
    listEl.onclick = async (e) => {
        const btn = e.target.closest('.comment-delete-btn');
        if (!btn) return;
        const { error } = await db.from('film_comments').delete().eq('id', btn.dataset.id);
        if (!error) {
            btn.closest('.comment-item').remove();
            showToast('Commento eliminato', 'success');
        }
    };
}

function row(label, value) {
    return `
        <div class="detail-row">
            <dt class="dr-label">${label}</dt>
            <dd class="dr-value">${value ? sanitize(String(value)) : '—'}</dd>
        </div>`;
}

async function loadFilm() {
    const container = document.getElementById('film-details');
    if (!filmId) { container.innerHTML = '<p>Film non valido.</p>'; return; }

    const likesP = fetchLikes();
    const commentsP = fetchComments();
    likesP.catch(() => {}); commentsP.catch(() => {});

    const { data: film, error } = await db.from('films').select('*').eq('id', filmId).single();
    if (error || !film) {
        container.innerHTML = '<p>Film non trovato o non hai i permessi per vederlo.</p>';
        return;
    }

    const isOwner = film.owner_id === currentUser.id;
    const shared  = film.visibility === 'group';
    const line    = watchedLine(film);
    document.title = `${film.title} — Traccia Libri`;

    container.innerHTML = `
        <aside class="book-aside">
            ${filmPoster(film, 'lg')}
            <dl class="detail-rows">
                ${row('Uscito nel', film.release_year)}
                ${row('Durata', formatDuration(film.duration_min))}
                ${row('Genere', film.genre)}
                ${row('Visto il', formatDate(film.watched_on))}
                ${row('Dove', FILM_WHERE[film.watched_where])}
            </dl>
        </aside>

        <article class="book-main">
            <header class="book-detail-header">
                <p class="film-kicker">${icon('film', 14)} Film</p>
                <h1>${sanitize(film.title)}</h1>
                ${film.director ? `<p class="book-detail-author">${sanitize(film.director)}</p>` : ''}
                ${film.rating !== null && film.rating !== undefined ? `<div class="film-detail-rating">${filmStars(film.rating, 20)}<span class="film-rating-num">${film.rating}/5</span></div>` : ''}
                <p class="book-detail-meta">
                    <span>Aggiunto da ${sanitize(film.added_by)}</span>
                    ${line ? `<span class="period">${sanitize(line)}</span>` : ''}
                    ${shared ? '' : `<span class="visibility-tag">${icon('lock', 14)} Privato</span>`}
                </p>
                ${isOwner ? `
                <div class="book-card-actions film-detail-actions">
                    <a class="edit-button" href="aggiungi_film.html?id=${encodeURIComponent(film.id)}">Modifica</a>
                    <button class="delete-button" id="delete-film-btn">Elimina</button>
                </div>` : ''}
            </header>

            ${film.quote ? `
            <figure class="detail-quote">
                <blockquote class="book-quote">${sanitize(film.quote)}</blockquote>
                <figcaption>Battuta o scena preferita</figcaption>
            </figure>` : ''}

            ${film.summary ? `
            <section class="detail-section">
                <h2 class="ds-label">Il film in una frase</h2>
                <p class="ds-text ds-summary">${sanitize(film.summary)}</p>
            </section>` : ''}

            ${film.notes ? `
            <section class="detail-section">
                <h2 class="ds-label">Note</h2>
                <p class="ds-text">${sanitize(film.notes)}</p>
            </section>` : ''}

            <div class="social-bar social-bar-detail" id="likes-section"></div>

            ${shared ? `
            <section class="comments-section" id="comments-section">
                <h2 class="section-title" id="commenti">Commenti</h2>
                <div id="comments-list"></div>
                <form class="comment-form" id="comment-form">
                    <textarea class="comment-input" id="comment-input" placeholder="Scrivi un commento" maxlength="1000" rows="3" required></textarea>
                    <button type="submit" class="comment-submit">Invia</button>
                </form>
            </section>` : ''}
        </article>`;

    document.getElementById('delete-film-btn')?.addEventListener('click', () =>
        deleteFilm(film.id, () => { location.href = 'miei_film.html'; }));

    await Promise.all([renderLikes(likesP), shared ? renderComments(commentsP) : null]);
    if (location.hash === '#commenti') document.getElementById('commenti')?.scrollIntoView();

    document.getElementById('comment-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('comment-input');
        const content = input.value.trim();
        if (!content) return;
        const btn = e.submitter;
        if (btn) btn.disabled = true;
        const { error } = await db.from('film_comments').insert({ film_id: filmId, user_id: currentUser.id, content });
        if (error) {
            showToast('Errore durante l\'invio del commento', 'error');
        } else {
            input.value = '';
            await renderComments();
        }
        if (btn) btn.disabled = false;
    });
}

(async () => {
    currentUser = await requireAuth();
    if (!currentUser) return;
    initNavbar();
    await loadFilm();
})();
