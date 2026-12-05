// Aggiungi un film, oppure modificalo se l'indirizzo ha ?id=...
// (supabaseClient.js e film.js sono già caricati)

let currentUser  = null;
let userNickname = '';
const editId = new URLSearchParams(location.search).get('id');

const form = document.getElementById('film-form');
const $ = (id) => document.getElementById(id);

if (!editId) $('kind-switch-slot').innerHTML = kindSwitchHtml('film', 'aggiungi_libro.html', 'aggiungi_film.html');
fillSelect($('genre'), FILM_GENRES, '', 'Scegli un genere');
fillSelect($('watchedWhere'), FILM_WHERE, '', '—');

// --- Voto 0-5 ---------------------------------------------------------------
// Se c'è il selettore a stelline dei libri lo usiamo (identico); altrimenti un menu semplice.
const ratingSlot = $('rating-slot');
const hasStarField = typeof window.mountRatingField === 'function';
if (hasStarField) {
    $('rating-label').remove();   // il selettore a stelline ha già la sua etichetta
    ratingSlot.removeAttribute('aria-labelledby');
    ratingSlot.innerHTML = '<div data-rating-field="rating"></div>';
    window.mountRatingField(ratingSlot.firstElementChild);
} else {
    ratingSlot.innerHTML = '<select id="rating" aria-labelledby="rating-label"></select>';
    fillSelect($('rating'), { 0: '0 — da evitare', 1: '★', 2: '★★', 3: '★★★', 4: '★★★★', 5: '★★★★★' }, '', 'Nessun voto');
}
function readRating() {
    const v = hasStarField ? window.getRating('rating') : $('rating').value;
    return v === null || v === undefined || v === '' ? null : Number(v);
}
function writeRating(v) {
    if (hasStarField) window.setRating('rating', v);
    else $('rating').value = v === null || v === undefined ? '' : String(v);
}

// --- Visibilità e gruppi --------------------------------------------------------
$('visibility').addEventListener('change', () => {
    $('group-select-wrapper').hidden = $('visibility').value !== 'group';
});

async function loadGroups(checked = []) {
    const { data: memberships } = await db
        .from('group_members')
        .select('groups(id, name)')
        .eq('user_id', currentUser.id);
    const groups = memberships?.map(m => m.groups).filter(Boolean) ?? [];
    $('group-checkboxes').innerHTML = groups.length
        ? groups.map(g => `
            <label class="checkbox-label">
                <input type="checkbox" class="group-checkbox" value="${sanitize(g.id)}" ${checked.includes(g.id) ? 'checked' : ''}>
                <span>${sanitize(g.name)}</span>
            </label>`).join('')
        : '<p class="field-hint">Non sei ancora in nessun gruppo. Puoi crearne uno nella pagina Gruppi.</p>';
}

// --- Modifica: carica il film nel modulo ----------------------------------------
async function loadForEdit() {
    const { data: film, error } = await db.from('films').select('*').eq('id', editId).eq('owner_id', currentUser.id).maybeSingle();
    if (error || !film) {
        showToast('Film non trovato', 'error');
        return [];
    }
    document.title = `Modifica ${film.title} — Traccia Libri`;
    $('form-title').textContent = 'Modifica film';
    $('form-subtitle').textContent = 'Aggiorna la scheda del film.';
    $('save-btn').textContent = 'Salva modifiche';
    $('save-btn').insertAdjacentHTML('afterend', `<a href="scheda_film.html?id=${encodeURIComponent(film.id)}" class="btn-secondary btn">Annulla</a>`);
    $('title').value        = film.title ?? '';
    $('director').value     = film.director ?? '';
    $('releaseYear').value  = film.release_year ?? '';
    $('durationMin').value  = film.duration_min ?? '';
    $('watchedOn').value    = film.watched_on ?? '';
    $('quote').value        = film.quote ?? '';
    $('summary').value      = film.summary ?? '';
    $('notes').value        = film.notes ?? '';
    fillSelect($('genre'), FILM_GENRES, film.genre ?? '', 'Scegli un genere');
    // un genere salvato che non è più in lista resta selezionabile
    if (film.genre && !FILM_GENRES.includes(film.genre)) $('genre').insertAdjacentHTML('beforeend', `<option selected>${sanitize(film.genre)}</option>`);
    $('watchedWhere').value = film.watched_where ?? '';
    writeRating(film.rating);
    $('visibility').value = film.visibility ?? 'private';
    $('group-select-wrapper').hidden = film.visibility !== 'group';
    return Array.isArray(film.group_ids) ? film.group_ids : [];
}

// --- Salvataggio -------------------------------------------------------------------
const num = (id) => { const v = $(id).value; return v === '' ? null : Number(v); };
const txt = (id) => $(id).value.trim() || null;

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    const visibility = $('visibility').value;
    const groupIds = visibility === 'group'
        ? [...document.querySelectorAll('.group-checkbox:checked')].map(cb => cb.value)
        : [];
    if (visibility === 'group' && groupIds.length === 0) {
        showToast('Seleziona almeno un gruppo', 'error');
        return;
    }

    const saveBtn = $('save-btn');
    const label = saveBtn.textContent;
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span class="spinner"></span> Salvataggio...';

    const row = {
        title:         $('title').value.trim(),
        director:      txt('director'),
        release_year:  num('releaseYear'),
        duration_min:  num('durationMin'),
        genre:         $('genre').value || null,
        watched_on:    $('watchedOn').value || null,
        watched_where: $('watchedWhere').value || null,
        rating:        readRating(),
        quote:         txt('quote'),
        summary:       txt('summary'),
        notes:         txt('notes'),
        visibility,
        group_ids:     groupIds,
    };

    const { data, error } = editId
        ? await db.from('films').update(row).eq('id', editId).select('id').single()
        : await db.from('films').insert({ ...row, owner_id: currentUser.id, added_by: userNickname }).select('id').single();

    saveBtn.disabled = false;
    saveBtn.textContent = label;

    if (error) {
        showToast('Errore durante il salvataggio: ' + error.message, 'error');
        return;
    }
    if (editId) {
        showToast('Film aggiornato', 'success');
        location.href = `scheda_film.html?id=${encodeURIComponent(data.id)}`;
    } else {
        showToast('Film salvato con successo', 'success');
        form.reset();
        writeRating(null);
        $('group-select-wrapper').hidden = true;
    }
});

// --- Avvio ----------------------------------------------------------------------------
(async () => {
    currentUser = await requireAuth();
    if (!currentUser) return;
    initNavbar();
    const profileP = getMyProfile(currentUser.id).then(p => { userNickname = p?.nickname ?? currentUser.email; });
    const checked = editId ? await loadForEdit() : [];
    await Promise.all([loadGroups(checked), profileP]);
})();
