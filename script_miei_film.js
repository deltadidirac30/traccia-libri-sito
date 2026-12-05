// I miei film: i film aggiunti dall'utente, privati e condivisi
// (supabaseClient.js e film.js sono già caricati)

let currentUser = null;

document.getElementById('kind-switch-slot').innerHTML = kindSwitchHtml('film', 'miei_libri.html', 'miei_film.html');

async function loadMyFilms() {
    const list = document.getElementById('films-list');
    showLoading(list);

    const { data: films, error } = await db
        .from('films')
        .select('*')
        .eq('owner_id', currentUser.id)
        .order('created_at', { ascending: false });
    if (error) console.error(error);

    if (!films || films.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">${icon('film', 20)}</span>
                <h3>Nessun film per ora</h3>
                <p>Aggiungi il primo film che hai visto: puoi tenerlo per te o condividerlo con i tuoi gruppi.</p>
                <a href="aggiungi_film.html" class="btn-primary btn">Aggiungi il primo film</a>
            </div>`;
        return;
    }

    list.innerHTML = films.map(film => {
        const n = Array.isArray(film.group_ids) ? film.group_ids.length : 0;
        const visibility = film.visibility === 'group'
            ? `${icon('users', 14)} Condiviso in ${n} ${n === 1 ? 'gruppo' : 'gruppi'}`
            : `${icon('lock', 14)} Privato`;
        return `
            <div class="book-card film-card">
                ${filmCardHtml(film, {
                    footer: `
                        <div class="book-card-footer">
                            <span class="visibility-tag">${visibility}</span>
                            <div class="book-card-actions">
                                <a class="edit-button" href="aggiungi_film.html?id=${film.id}">Modifica</a>
                                <button class="delete-button" data-delete-film="${film.id}">Elimina</button>
                            </div>
                        </div>`,
                })}
            </div>`;
    }).join('');
}

document.getElementById('films-list').addEventListener('click', (e) => {
    const del = e.target.closest('[data-delete-film]');
    if (del) deleteFilm(del.dataset.deleteFilm, loadMyFilms);
});

(async () => {
    currentUser = await requireAuth();
    if (!currentUser) return;
    initNavbar();
    await loadMyFilms();
})();
