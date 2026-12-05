// Tutti i film: i film condivisi nei gruppi dell'utente
// (supabaseClient.js e film.js sono già caricati)

let currentUser = null;

document.getElementById('kind-switch-slot').innerHTML = kindSwitchHtml('film', 'libri.html', 'film.html');

async function loadGroupFilms() {
    const list = document.getElementById('films-list');
    showLoading(list);

    // La RLS fa vedere solo i film dei gruppi dell'utente (e i suoi)
    const [{ data: films, error }, social] = await Promise.all([
        db.from('films').select('*').eq('visibility', 'group').order('created_at', { ascending: false }),
        fetchFilmSocial(currentUser.id),
    ]);
    if (error) console.error(error);

    if (!films || films.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">${icon('film', 20)}</span>
                <h3>Ancora nessun film condiviso</h3>
                <p>Aggiungi un film che hai visto e condividilo con un gruppo: così i tuoi amici possono prendere spunto.</p>
                <a href="aggiungi_film.html" class="btn-primary btn">Aggiungi un film</a>
            </div>`;
        return;
    }

    list.innerHTML = films.map(film => {
        const isOwner = film.owner_id === currentUser.id;
        const actions = isOwner ? `
            <div class="book-card-actions">
                <a class="edit-button" href="aggiungi_film.html?id=${film.id}">Modifica</a>
                <button class="delete-button" data-delete-film="${film.id}">Elimina</button>
            </div>` : '';
        return `
            <div class="book-card film-card">
                ${filmCardHtml(film, {
                    meta: `<span>${sanitize(film.added_by)}</span>`,
                    footer: `<div class="book-card-footer">${filmSocialBar(film, social)}${actions}</div>`,
                })}
            </div>`;
    }).join('');
}

document.getElementById('films-list').addEventListener('click', (e) => {
    const likeBtn = e.target.closest('.like-btn[data-film-id]');
    if (likeBtn && currentUser) { toggleFilmLike(likeBtn, currentUser.id); return; }
    const del = e.target.closest('[data-delete-film]');
    if (del) deleteFilm(del.dataset.deleteFilm, loadGroupFilms);
});

(async () => {
    currentUser = await requireAuth();
    if (!currentUser) return;
    initNavbar();
    await loadGroupFilms();
})();
