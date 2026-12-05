// supabaseClient.js è già caricato prima di questo file
// Pagina "Cerca": i libri condivisi nei gruppi, filtrati per testo, genere e pagine.
// I libri si scaricano una volta sola; i filtri lavorano sul telefono, senza attese.

let allBooks = [];
const NO_GENRE = '__none__';

const els = {
    text:   document.getElementById('search-text'),
    genre:  document.getElementById('search-genre'),
    chips:  document.getElementById('pages-chips'),
    count:  document.getElementById('search-count'),
    reset:  document.getElementById('search-reset'),
    list:   document.getElementById('books-list'),
};

// Stato dei filtri, letto e scritto nell'indirizzo (così "Indietro" dalla scheda li ritrova)
function readState() {
    const p = new URLSearchParams(location.search);
    return { q: p.get('q') ?? '', genere: p.get('genere') ?? '', pagine: p.get('pagine') ?? '' };
}
function writeState(st) {
    const p = new URLSearchParams();
    if (st.q) p.set('q', st.q);
    if (st.genere) p.set('genere', st.genere);
    if (st.pagine) p.set('pagine', st.pagine);
    const qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
}
function currentState() {
    const pressed = els.chips.querySelector('.chip[aria-pressed="true"]');
    return { q: els.text.value.trim(), genere: els.genre.value, pagine: pressed?.dataset.range ?? '' };
}

// Lettere accentate e maiuscole non contano: "perec" trova "Perec", "citta" trova "città"
function norm(s) {
    return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function inRange(pages, range) {
    if (!range) return true;
    const n = Number(pages);
    if (!n) return false;                       // senza numero di pagine: escluso dal filtro
    const [min, max] = range.split('-');
    return n >= Number(min || 0) && (max === '' || max === undefined ? true : n <= Number(max));
}

function render() {
    const st = currentState();
    writeState(st);
    const q = norm(st.q);

    const found = allBooks.filter(b =>
        (!q || norm(b.title).includes(q) || norm(b.author).includes(q)) &&
        (!st.genere || (st.genere === NO_GENRE ? !b.genre : b.genre === st.genere)) &&
        inRange(b.pages, st.pagine));

    const filtering = !!(st.q || st.genere || st.pagine);
    els.reset.hidden = !filtering;
    els.count.textContent = found.length === 1 ? '1 libro' : `${found.length} libri`;

    if (found.length === 0) {
        els.list.innerHTML = `
            <div class="empty-state empty-state-compact">
                <span class="empty-icon">${icon('search', 20)}</span>
                <h3>Nessun libro trovato</h3>
                <p>Prova a togliere qualche filtro. I libri senza numero di pagine non compaiono quando filtri per pagine.</p>
            </div>`;
        return;
    }

    els.list.innerHTML = found.map(book => {
        const period = readingPeriod(book.start_date, book.end_date);
        const tags = [
            book.genre ? `<span class="book-tag">${sanitize(book.genre)}</span>` : '',
            book.pages ? `<span class="book-tag book-tag-plain">${Number(book.pages).toLocaleString('it-IT')} pagine</span>` : '',
        ].join('');
        return `
            <div class="book-card">
                <a href="scheda.html?id=${encodeURIComponent(book.id)}" class="book-card-main">
                    ${bookCover(book)}
                    <div class="book-card-text">
                        <div class="book-card-title">${sanitize(book.title)}</div>
                        <div class="book-card-author">${sanitize(book.author)}</div>
                        ${tags ? `<div class="book-tags">${tags}</div>` : ''}
                        <div class="book-card-meta">
                            <span>Letto da ${sanitize(book.added_by)}</span>
                            ${period ? `<span class="period">${sanitize(period)}</span>` : ''}
                        </div>
                    </div>
                </a>
            </div>`;
    }).join('');
}

function pressChip(range) {
    els.chips.querySelectorAll('.chip').forEach(c =>
        c.setAttribute('aria-pressed', String(c.dataset.range === range)));
}

async function loadBooks() {
    showLoading(els.list);
    const { data, error } = await db
        .from('books')
        .select('id, title, author, added_by, pages, genre, start_date, end_date, created_at')
        .eq('visibility', 'group')
        .order('created_at', { ascending: false });

    if (error) {
        console.error(error);
        els.list.innerHTML = '<p>Non riesco a caricare i libri. Riprova tra poco.</p>';
        return;
    }
    allBooks = data ?? [];

    if (allBooks.length === 0) {
        els.count.textContent = '';
        els.list.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">${icon('users', 20)}</span>
                <h3>Ancora nessun libro condiviso</h3>
                <p>Unisciti a un gruppo di lettura per cercare tra i libri dei tuoi amici.</p>
                <a href="gruppi.html" class="btn-primary btn">Vai ai gruppi</a>
            </div>`;
        return;
    }
    render();
}

// --- Filtri ---
function setupFilters() {
    fillGenreSelect(els.genre, '', 'Tutti i generi');
    els.genre.insertAdjacentHTML('beforeend', `<option value="${NO_GENRE}">Senza genere</option>`);

    const st = readState();
    els.text.value = st.q;
    if ([...els.genre.options].some(o => o.value === st.genere)) els.genre.value = st.genere;
    if (els.chips.querySelector(`.chip[data-range="${CSS.escape(st.pagine)}"]`)) pressChip(st.pagine);

    let t;
    els.text.addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 120); });
    els.text.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); els.text.blur(); } });
    els.genre.addEventListener('change', render);
    els.chips.addEventListener('click', e => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        pressChip(chip.dataset.range);
        render();
    });
    els.reset.addEventListener('click', () => {
        els.text.value = '';
        els.genre.value = '';
        pressChip('');
        render();
    });
}

// --- Inizializzazione ---
(async () => {
    const user = await requireAuth();
    if (!user) return;
    initNavbar();   // in parallelo con i dati della pagina
    setupFilters();
    await loadBooks();
})();
