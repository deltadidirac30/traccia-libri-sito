// Stanza del gruppo: interruttore Libri / Film e lista dei film del gruppo.
// Gira accanto a script_stanza_gruppo.js (che disegna intestazione, libri e membri):
// per questo usa nomi propri e non tocca le sue variabili.

(() => {
    const params  = new URLSearchParams(location.search);
    const groupId = params.get('id');
    const showFilms = params.get('tipo') === 'film';
    if (!groupId) return;

    const base = `stanza_gruppo.html?id=${encodeURIComponent(groupId)}`;
    document.getElementById('kind-switch-slot').innerHTML =
        kindSwitchHtml(showFilms ? 'film' : 'book', base, `${base}&tipo=film`);

    if (!showFilms) return;
    document.querySelector('main')?.classList.add('room-show-films');
    const box = document.getElementById('films-container');
    box.hidden = false;

    let uid = null;

    async function loadRoomFilms() {
        showLoading(box);
        const [{ data: films, error }, { data: me }, social] = await Promise.all([
            db.from('films').select('*').contains('group_ids', [groupId]).eq('visibility', 'group')
                .order('created_at', { ascending: false }),
            db.from('group_members').select('role').eq('group_id', groupId).eq('user_id', uid).maybeSingle(),
            fetchFilmSocial(uid),
        ]);
        if (error) console.error(error);
        const isAdmin = me?.role === 'admin';

        if (!films?.length) {
            box.innerHTML = `
                <div class="empty-state">
                    <span class="empty-icon">${icon('film', 20)}</span>
                    <h3>Ancora nessun film</h3>
                    <p>Aggiungi un film che hai visto e condividilo con questo gruppo.</p>
                    <a href="aggiungi_film.html" class="btn-primary btn">Aggiungi un film</a>
                </div>`;
            return;
        }

        box.innerHTML = `
            <div class="section-head"><h2 class="section-title">I film del gruppo <span class="section-count">${films.length}</span></h2></div>
            ${films.map(film => {
                const canDelete = film.owner_id === uid || isAdmin;
                return `
                    <div class="book-card film-card">
                        ${filmCardHtml(film, {
                            meta: `<span>${sanitize(film.added_by)}</span>`,
                            footer: `
                                <div class="book-card-footer">
                                    ${filmSocialBar(film, social)}
                                    ${canDelete ? `<div class="book-card-actions"><button class="delete-button" data-delete-film="${film.id}">Elimina</button></div>` : ''}
                                </div>`,
                        })}
                    </div>`;
            }).join('')}`;
    }

    box.addEventListener('click', (e) => {
        const likeBtn = e.target.closest('.like-btn[data-film-id]');
        if (likeBtn && uid) { toggleFilmLike(likeBtn, uid); return; }
        const del = e.target.closest('[data-delete-film]');
        if (del) deleteFilm(del.dataset.deleteFilm, loadRoomFilms);
    });

    (async () => {
        const { data: { session } } = await db.auth.getSession();
        if (!session) return;   // l'accesso lo controlla già script_stanza_gruppo.js
        uid = session.user.id;
        await loadRoomFilms();
    })();
})();
