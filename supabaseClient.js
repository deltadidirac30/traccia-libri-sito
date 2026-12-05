// =====================================================================
// supabaseClient.js
// Caricato DOPO il CDN di Supabase nell'<head>, PRIMA degli script pagina.
// Spec: supabase.createClient è esposto globalmente dal CDN.
// =====================================================================

const SUPABASE_URL  = 'https://hhltbnrbjvxoisaizirj.supabase.co';   // ← sostituire
const SUPABASE_ANON = 'sb_publishable_URs-LrkEAjJPqWklquHJtw_hOSKM8UK';                

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
    }
});

// -----------------------------------------------------------------------
// Auth guard — redirect a login.html se non autenticato.
// Chiama questa funzione in cima agli script di ogni pagina protetta.
// -----------------------------------------------------------------------
async function requireAuth() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) {
        clearSessionCache();
        window.location.href = 'login.html';
        return null;
    }
    // se nella scheda ha fatto accesso un altro utente, le copie salvate non valgono più
    if (ssGet('tl:uid') !== session.user.id) { clearSessionCache(); ssSet('tl:uid', session.user.id); }
    return session.user;
}

// -----------------------------------------------------------------------
// Navigazione veloce
// Ogni pagina con elementi [data-snapshot] salva una copia del contenuto
// quando la lasci e la mostra subito al ritorno; i dati freschi arrivano
// subito dopo e la sostituiscono. Tutto resta nella sessione di questa scheda
// del browser e viene cancellato all'uscita o al cambio di utente.
// -----------------------------------------------------------------------
function ssGet(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (_) { return null; } }
function ssSet(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* spazio pieno: pazienza */ } }
function clearSessionCache() {
    try { Object.keys(sessionStorage).filter(k => k.startsWith('tl:') && k !== 'tl:book').forEach(k => sessionStorage.removeItem(k)); } catch (_) {}
}
function snapKey() {
    const uid = ssGet('tl:uid');
    return uid ? `tl:snap:${uid}:${location.pathname.split('/').pop()}${location.search}` : null;
}
function restoreSnapshots() {
    const key = snapKey();
    const snap = key && ssGet(key);
    if (!snap) return;
    document.querySelectorAll('[data-snapshot]').forEach(el => {
        const html = snap[el.id];
        if (!html) return;
        el.innerHTML = html;
        el.hidden = false;
        el.dataset.restored = '1';
    });
}
function saveSnapshots() {
    const key = snapKey();
    if (!key) return;
    const out = {};
    document.querySelectorAll('[data-snapshot]').forEach(el => {
        if (!el.id || el.querySelector('.loading-text, .skeleton, .confirm-overlay')) return;
        const clone = el.cloneNode(true);
        clone.querySelectorAll('[style*="view-transition-name"]').forEach(n => { n.style.viewTransitionName = ''; });
        clone.querySelectorAll('.is-holding').forEach(n => n.classList.remove('is-holding'));
        out[el.id] = el.hidden ? '' : clone.innerHTML;
    });
    ssSet(key, out);
}
window.addEventListener('pagehide', saveSnapshots);
// (il ripristino lo fa uno script in fondo a ogni pagina, prima del primo disegno)

// "Caricamento…" solo se non c'è già una copia della pagina
function skeletonHtml(kind = 'cards', n = 6) {
    const item = { cards: 'skel skel-card', rows: 'skel skel-row', shelf: 'skel skel-shelf' }[kind] ?? 'skel skel-card';
    return `<div class="skeleton ${kind === 'cards' ? 'skeleton-grid' : ''}" aria-label="Caricamento" role="status">${'<div class="' + item + '"></div>'.repeat(n)}</div>`;
}
function showLoading(el, kind = 'cards', n = 6) {
    if (el && !el.dataset.restored) el.innerHTML = skeletonHtml(kind, n);
}

// Profilo dell'utente: dalla memoria di sessione se c'è, aggiornato in background
async function getMyProfile(uid) {
    const key = 'tl:profile:' + uid;
    const cached = ssGet(key);
    const fresh = db.from('profiles').select('nickname, avatar').eq('id', uid).single()
        .then(({ data }) => { if (data) ssSet(key, data); return data; });
    return cached ?? await fresh;
}
function setMyProfileCache(uid, patch) {
    const key = 'tl:profile:' + uid;
    ssSet(key, { ...(ssGet(key) ?? {}), ...patch });
}

// Cerchietto della persona: il pupazzetto scelto, altrimenti l'iniziale del nickname
function avatarHtml(avatar, nickname, size = 32) {
    const art = avatar && window.TLAvatars?.svg(avatar, size);
    if (art) return art;
    return sanitize(((nickname ?? '?').trim().charAt(0) || '?').toUpperCase());
}

// -----------------------------------------------------------------------
// Toast (identico all'attuale showToast in firebase-init.js)
// -----------------------------------------------------------------------
function showToast(msg, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('toast-show'));
    setTimeout(() => {
        toast.classList.remove('toast-show');
        toast.addEventListener('transitionend', () => toast.remove());
    }, 3200);
}

// -----------------------------------------------------------------------
// Sanitizza l'output prima di inserirlo nel DOM (anti-XSS)
// -----------------------------------------------------------------------
// Rende sicuro qualsiasi testo dell'utente prima di inserirlo nell'HTML,
// anche dentro gli attributi (per questo escape anche delle virgolette).
function sanitize(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// -----------------------------------------------------------------------
// Icone (set lucide, tratto 1.5) — sostituiscono le emoji nell'interfaccia
// -----------------------------------------------------------------------
const ICONS = {
    heart:   '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    book:    '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    books:   '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
    users:   '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    search:  '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    plus:    '<path d="M5 12h14"/><path d="M12 5v14"/>',
    arrow:   '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    x:       '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    copy:    '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    pen:     '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
    lock:    '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    check:   '<path d="M20 6 9 17l-5-5"/>',
    moon:    '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    sun:     '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    bell:    '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
};

function icon(name, size = 16) {
    return `<svg class="icon icon-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;
}

// -----------------------------------------------------------------------
// Voto da 0 a 5. null = nessun voto (0 è un voto vero: "non mi è piaciuto")
// -----------------------------------------------------------------------
const STAR_PATH = '<path d="M12 2.8l2.84 5.76 6.36.92-4.6 4.49 1.09 6.33L12 17.3l-5.69 3 1.09-6.33-4.6-4.49 6.36-.92z"/>';

function normRating(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= 5 ? n : null;
}

// Stelline in sola lettura (schede, elenchi). Niente voto = niente stelline.
function ratingStars(value, { size = 14, withNumber = false } = {}) {
    const r = normRating(value);
    if (r === null) return '';
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += `<svg class="star${i <= r ? ' on' : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${STAR_PATH}</svg>`;
    }
    return `<span class="rating" role="img" aria-label="Voto ${r} su 5">${stars}${withNumber ? `<span class="rating-num" aria-hidden="true">${r}/5</span>` : ''}</span>`;
}

// Campo per scegliere il voto nei moduli. Si mette un <div data-rating-field="nome">
// nel modulo: qui dentro nascono i pulsanti. Si legge con getRating(nome)
// e si imposta con setRating(nome, valore).
function mountRatingField(el) {
    if (!el || el.dataset.ready) return;
    const name = el.dataset.ratingField;
    el.dataset.ready = '1';
    el.classList.add('rating-field');
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
        starsHtml += `<label class="rating-opt rating-star"><input type="radio" name="${name}" value="${i}"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">${STAR_PATH}</svg><span class="sr-only">${i} su 5</span></label>`;
    }
    el.innerHTML = `
        <span class="rating-legend" id="${name}-legend">Il tuo voto</span>
        <div class="rating-row">
            <div class="rating-input" role="radiogroup" aria-labelledby="${name}-legend">
                <label class="rating-opt rating-zero"><input type="radio" name="${name}" value="0"><span aria-hidden="true">0</span><span class="sr-only">0 su 5</span></label>
                ${starsHtml}
            </div>
            <span class="rating-text" aria-live="polite"></span>
            <button type="button" class="rating-clear">Togli voto</button>
        </div>`;
    const update = () => {
        const r = getRating(name);
        el.querySelectorAll('.rating-star').forEach((lab, i) => lab.classList.toggle('on', r !== null && i < r));
        el.querySelector('.rating-zero').classList.toggle('on', r === 0);
        el.querySelector('.rating-text').textContent = r === null ? 'Nessun voto' : `${r} su 5`;
        el.querySelector('.rating-clear').hidden = r === null;
    };
    el.addEventListener('change', update);
    el.querySelector('.rating-clear').addEventListener('click', () => setRating(name, null));
    el.closest('form')?.addEventListener('reset', () => setTimeout(update));
    el._update = update;
    update();
}

function getRating(name) {
    const checked = document.querySelector(`input[name="${name}"]:checked`);
    return checked ? normRating(checked.value) : null;
}

function setRating(name, value) {
    const r = normRating(value);
    document.querySelectorAll(`input[name="${name}"]`).forEach(inp => { inp.checked = r !== null && Number(inp.value) === r; });
    document.querySelector(`[data-rating-field="${name}"]`)?._update?.();
}

document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-rating-field]').forEach(mountRatingField));

// Contenuto del pulsante like (cuore + numero)
function likeInner(liked, count, countAttr = 'class="like-num"') {
    return `${icon('heart')}<span ${countAttr}>${count}</span><span class="sr-only">${liked ? 'Togli il like' : 'Metti like'}</span>`;
}

// -----------------------------------------------------------------------
// Date leggibili: "19 ott 2026" e periodo di lettura "2 ott → 19 ott 2026"
// -----------------------------------------------------------------------
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];

function parseDay(value) {
    if (!value) return null;
    const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return { y: +m[1], m: +m[2] - 1, d: +m[3] };
    const dt = new Date(value);
    return isNaN(dt) ? null : { y: dt.getFullYear(), m: dt.getMonth(), d: dt.getDate() };
}

function formatDate(value, withYear = true) {
    const p = parseDay(value);
    if (!p) return '';
    return `${p.d} ${MESI[p.m]}${withYear ? ' ' + p.y : ''}`;
}

function readingPeriod(start, end) {
    const s = parseDay(start), e = parseDay(end);
    if (s && e) return `${formatDate(start, s.y !== e.y)} → ${formatDate(end)}`;
    if (e) return `finito il ${formatDate(end)}`;
    if (s) return `in lettura dal ${formatDate(start)}`;
    return '';
}

// -----------------------------------------------------------------------
// Generi letterari: lista fissa (si sceglie da un menu, non si scrive a mano)
// -----------------------------------------------------------------------
const GENRES = [
    'Narrativa contemporanea', 'Classici', 'Giallo e thriller', 'Fantasy', 'Fantascienza',
    'Horror', 'Romanzo rosa', 'Romanzo storico', 'Avventura', 'Racconti', 'Poesia', 'Teatro',
    'Fumetti e graphic novel', 'Biografie e memorie', 'Storia', 'Filosofia',
    'Scienza e divulgazione', 'Psicologia e crescita personale', 'Attualità e politica', 'Viaggi',
    'Altro',
];

// Riempie un <select> con i generi; la prima voce è "nessun genere"
function fillGenreSelect(select, selected = '', emptyLabel = 'Scegli un genere') {
    if (!select) return;
    select.innerHTML = `<option value="">${sanitize(emptyLabel)}</option>` +
        GENRES.map(g => `<option value="${sanitize(g)}"${g === selected ? ' selected' : ''}>${sanitize(g)}</option>`).join('');
    // un genere salvato che non è più in lista resta visibile
    if (selected && !GENRES.includes(selected)) {
        select.insertAdjacentHTML('beforeend', `<option value="${sanitize(selected)}" selected>${sanitize(selected)}</option>`);
    }
}

// -----------------------------------------------------------------------
// Dorso/copertina tipografica: un colore da tela di rilegatura, stabile per titolo
// -----------------------------------------------------------------------
const CLOTHS = ['#8c3f2a', '#2f5446', '#2b3b57', '#9a6f26', '#5a3650', '#44535e', '#62622f', '#7a2e33'];

function clothFor(text) {
    let h = 0;
    for (const ch of String(text ?? '')) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return CLOTHS[h % CLOTHS.length];
}

function bookCover(book, size = 'md') {
    const title  = book?.title ?? '';
    const author = book?.author ?? '';
    const surname = author.trim().split(/\s+/).pop() ?? '';
    const inner = size === 'lg'
        ? `<span class="cover-title">${sanitize(title)}</span><span class="cover-author">${sanitize(author)}</span>`
        : size === 'md'
            ? `<span class="cover-initial">${sanitize(title.replace(/^(?:(?:il|lo|la|i|gli|le|un|uno|una|the|a)\s+|(?:l|un|dell)['’]\s*)/i, '').charAt(0).toUpperCase())}</span>`
            : '';
    return `<div class="cover cover-${size}" style="--cloth:${clothFor(title + surname)}" aria-hidden="true">${inner}</div>`;
}

// -----------------------------------------------------------------------
// Scaffale: i libri come dorsi. Spessore = pagine, altezza variabile.
// Passando sopra i dorsi si sfilano (effetto "dock"), sotto compare il titolo.
// -----------------------------------------------------------------------
function hashOf(text) {
    let h = 0;
    for (const ch of String(text ?? '')) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return h;
}

function spineHtml(book) {
    const title   = book?.title ?? '';
    const author  = book?.author ?? '';
    const surname = author.trim().split(/\s+/).pop() ?? '';
    const pages   = Number(book?.pages) || 220;
    const w = Math.round(Math.min(62, Math.max(28, 20 + pages / 11)));
    const h = 176 + (hashOf(title) % 6) * 9;
    const period = readingPeriod(book?.start_date, book?.end_date);
    return `
        <a class="spine" href="scheda.html?id=${encodeURIComponent(book.id)}"
           style="--cloth:${clothFor(title + surname)};--w:${w}px;--h:${h}px"
           data-book-id="${sanitize(book.id)}"
           data-title="${sanitize(title)}" data-author="${sanitize(author)}"
           data-meta="${sanitize([book?.added_by, period].filter(Boolean).join(' · '))}"
           aria-label="${sanitize(title)}, ${sanitize(author)}">
            <span class="spine-title">${sanitize(title)}</span>
            <span class="spine-author">${sanitize(surname)}</span>
        </a>`;
}

function renderShelf(container, books, { title = '', note = '' } = {}) {
    if (!container) return;
    if (!books?.length) { container.innerHTML = ''; container.hidden = true; return; }
    container.hidden = false;
    const sig = books.map(b => b.id + ':' + (b.title ?? '') + ':' + (b.pages ?? '')).join('|');
    const same = container.querySelector('.shelf')?.dataset.sig === sig;
    if (!same) container.innerHTML = `
        ${title ? `<div class="section-head"><h2 class="section-title">${sanitize(title)} <span class="section-count">${books.length}</span></h2>${note}</div>` : ''}
        <div class="shelf" data-sig="${sanitize(sig)}">
            <div class="shelf-row">${books.map(spineHtml).join('')}<span class="bookend" aria-hidden="true"></span></div>
            <div class="shelf-plank" aria-hidden="true"></div>
        </div>
        <p class="shelf-caption" aria-live="polite"><span class="shelf-caption-hint">Passa sopra un libro per sfilarlo dallo scaffale</span></p>`;

    const row     = container.querySelector('.shelf-row');
    const caption = container.querySelector('.shelf-caption');
    const spines  = [...row.querySelectorAll('.spine')];
    // L'ultimo libro si appoggia al fermalibri
    if (spines.length > 2) spines[spines.length - 1].classList.add('spine-lean');
    const fine    = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const showCaption = (sp) => {
        // dataset restituisce il testo già decodificato: va sempre ripulito
        caption.innerHTML = `<strong>${sanitize(sp.dataset.title)}</strong> <span>${sanitize(sp.dataset.author)}</span>${sp.dataset.meta ? ` <span class="period">${sanitize(sp.dataset.meta)}</span>` : ''}`;
    };
    spines.forEach(sp => {
        sp.addEventListener('focus', () => { showCaption(sp); spines.forEach(o => o.style.setProperty('--lift', o === sp ? 1 : 0)); });
        sp.addEventListener('blur',  () => sp.style.setProperty('--lift', 0));
    });

    if (fine) {
        // Effetto dock: i dorsi vicini al cursore si alzano in proporzione
        row.addEventListener('pointermove', (e) => {
            let best = null, bestD = Infinity;
            for (const sp of spines) {
                const r = sp.getBoundingClientRect();
                const d = Math.abs(e.clientX - (r.left + r.width / 2));
                sp.style.setProperty('--lift', Math.max(0, 1 - d / 110).toFixed(3));
                if (d < bestD) { bestD = d; best = sp; }
            }
            if (best) showCaption(best);
        });
        row.addEventListener('pointerleave', () => spines.forEach(sp => sp.style.setProperty('--lift', 0)));
    }
}

// -----------------------------------------------------------------------
// Copertina che vola: prima di aprire una scheda, la copertina cliccata
// prende il nome della transizione e i dati del libro passano alla pagina nuova.
// -----------------------------------------------------------------------
document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="scheda.html?id="]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const source = link.matches('.spine') ? link : link.querySelector('.cover, .spine');
    document.querySelectorAll('[style*="view-transition-name"]').forEach(el => { el.style.viewTransitionName = ''; });
    if (source) source.style.viewTransitionName = 'book-cover';
    const card = link.closest('.book-card, .home-book-row, .spine, .notif-item') || link;
    const title  = card.dataset?.title  || card.querySelector?.('.book-card-title, .home-book-title')?.textContent || '';
    const author = card.dataset?.author || card.querySelector?.('.book-card-author, .home-book-author')?.textContent || '';
    try {
        sessionStorage.setItem('tl:book', JSON.stringify({
            id: new URL(link.href).searchParams.get('id'), title: title.trim(), author: author.trim(),
        }));
    } catch (_) { /* niente memoria di sessione: nessuna anteprima */ }
}, true);

// -----------------------------------------------------------------------
// Dialogo di conferma generico (usato da tutte le pagine)
// -----------------------------------------------------------------------
function showConfirm(message, onConfirm, confirmLabel = 'Elimina', isDanger = true) {
    // "Tieni premuto per eliminare" ha già confermato: niente dialogo
    if (window.__tlHoldConfirmed) { window.__tlHoldConfirmed = false; onConfirm(); return; }
    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
        <div class="confirm-box">
            <p>${sanitize(message)}</p>
            ${isDanger ? '<p class="confirm-sub">Questa azione non può essere annullata.</p>' : ''}
            <div class="confirm-actions">
                <button class="btn-secondary" id="confirm-no">Annulla</button>
                <button class="btn-primary ${isDanger ? 'btn-danger' : ''}" id="confirm-yes">${sanitize(confirmLabel)}</button>
            </div>
        </div>`;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
    overlay.querySelector('#confirm-no').focus();
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    overlay.querySelector('#confirm-yes').addEventListener('click', () => { close(); onConfirm(); });
    overlay.querySelector('#confirm-no').addEventListener('click',  close);
}

// -----------------------------------------------------------------------
// Navbar: campanella + menu profilo
// Desktop: campanella e avatar a destra. Mobile: campanella sempre visibile,
// le voci del profilo dentro il menu ad hamburger.
// Da chiamare dopo requireAuth() in ogni pagina protetta.
// -----------------------------------------------------------------------
async function initNavbar() {
    const slot  = document.getElementById('nav-profile-slot');
    const inner = document.querySelector('.navbar-inner');
    if (!slot || !inner) return;

    const { data: { session } } = await db.auth.getSession();
    if (!session) return;
    if (inner.querySelector('.nav-actions')) return;

    const profile = await getMyProfile(session.user.id);


    // Voci profilo nel menu mobile
    slot.innerHTML = `
        <div class="nav-mobile-profile">
            <a href="profilo.html"  class="profile-dd-item">Profilo</a>
            <a href="attivita.html" class="profile-dd-item">La mia attività</a>
            <button class="profile-dd-item profile-dd-logout" data-logout>Esci</button>
        </div>`;

    // Campanella + avatar
    const actions = document.createElement('div');
    actions.className = 'nav-actions';
    actions.innerHTML = `
        <button class="theme-btn" data-theme-toggle aria-label="Cambia tema chiaro/scuro" title="Tema notte">
            ${icon('moon', 18)}${icon('sun', 18)}
        </button>
        <div class="notif-menu">
            <button class="notif-btn" id="notif-btn" aria-label="Notifiche" aria-haspopup="true" aria-expanded="false">
                ${icon('bell', 18)}
                <span class="notif-badge" id="notif-badge" hidden></span>
            </button>
            <div class="notif-panel" id="notif-panel" role="dialog" aria-label="Notifiche">
                <div class="notif-head">Notifiche</div>
                <div class="notif-list" id="notif-list"></div>
                <a href="profilo.html#app" class="notif-foot" id="notif-foot" hidden>
                    ${icon('bell', 16)} Ricevi le notifiche anche sul telefono
                </a>
            </div>
        </div>
        <div class="profile-menu" id="profile-menu">
            <button class="profile-btn" id="profile-btn" aria-label="Menu profilo" aria-haspopup="true">
                <span class="profile-initial" id="profile-initial">${avatarHtml(profile?.avatar, profile?.nickname ?? session.user.email, 36)}</span>
            </button>
            <div class="profile-dropdown" id="profile-dropdown">
                <a href="profilo.html"   class="profile-dd-item">Profilo</a>
                <a href="attivita.html"  class="profile-dd-item">La mia attività</a>
                <button class="profile-dd-item profile-dd-logout" data-logout>Esci</button>
            </div>
        </div>`;
    inner.insertBefore(actions, document.getElementById('nav-toggle'));

    const dropdown = document.getElementById('profile-dropdown');
    const panel    = document.getElementById('notif-panel');
    const bellBtn  = document.getElementById('notif-btn');

    document.getElementById('profile-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        closeNotifPanel();
        dropdown.classList.toggle('open');
    });
    bellBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.remove('open');
        document.getElementById('nav-links')?.classList.remove('open');
        if (panel.classList.contains('open')) closeNotifPanel();
        else openNotifPanel(session.user.id);
    });
    panel.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => { dropdown.classList.remove('open'); closeNotifPanel(); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { dropdown.classList.remove('open'); closeNotifPanel(); }
    });
    document.querySelectorAll('[data-logout]').forEach(btn => btn.addEventListener('click', async () => {
        try { await window.TLPush?.disable(); } catch (_) { /* nessuna iscrizione */ }
        clearSessionCache();
        await db.auth.signOut();
        window.location.href = 'login.html';
    }));

    refreshNotifBadge(session.user.id);
    subscribeNotifications(session.user.id);
}

// -----------------------------------------------------------------------
// Notifiche
// -----------------------------------------------------------------------
function setNotifBadge(n) {
    const badge = document.getElementById('notif-badge');
    const btn   = document.getElementById('notif-btn');
    if (!badge) return;
    badge.hidden = !n;
    badge.textContent = n > 9 ? '9+' : String(n);
    btn?.setAttribute('aria-label', n ? `Notifiche, ${n} da leggere` : 'Notifiche');
}

async function refreshNotifBadge(uid) {
    const { count } = await db
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', uid)
        .is('read_at', null);
    setNotifBadge(count ?? 0);
}

function subscribeNotifications(uid) {
    if (!db.channel) return;
    try {
        db.channel('notifiche-' + uid)
            .on('postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` },
                () => refreshNotifBadge(uid))
            .subscribe();
    } catch (_) { /* il tempo reale è un extra */ }
}

function timeAgo(value) {
    const diff = (Date.now() - new Date(value).getTime()) / 1000;
    if (diff < 60) return 'ora';
    if (diff < 3600) return `${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} h`;
    if (diff < 172800) return 'ieri';
    return formatDate(value, new Date(value).getFullYear() !== new Date().getFullYear());
}

function notifText(n, uid) {
    const who   = `<strong>${sanitize(n.actor?.nickname ?? 'Qualcuno')}</strong>`;
    if (n.type?.startsWith('film')) {
        const film = `il film «${sanitize(n.film?.title ?? '')}»`;
        if (n.type === 'film') return `${who} ha aggiunto ${film}${n.group?.name ? ` in ${sanitize(n.group.name)}` : ''}`;
        if (n.type === 'film_like') return `A ${who} piace ${film}`;
        return n.film?.owner_id === uid ? `${who} ha commentato ${film}` : `${who} ha commentato anche ${film}`;
    }
    const title = `«${sanitize(n.book?.title ?? 'un libro')}»`;
    if (n.type === 'book') {
        return `${who} ha aggiunto ${title}${n.group?.name ? ` in ${sanitize(n.group.name)}` : ''}`;
    }
    if (n.type === 'like') return `A ${who} piace ${title}`;
    if (n.type === 'comment') {
        return n.book?.owner_id === uid ? `${who} ha commentato ${title}` : `${who} ha commentato anche ${title}`;
    }
    return '';
}

async function openNotifPanel(uid) {
    const panel = document.getElementById('notif-panel');
    const list  = document.getElementById('notif-list');
    panel.classList.add('open');
    document.getElementById('notif-btn').setAttribute('aria-expanded', 'true');
    list.innerHTML = '<p class="notif-empty">Caricamento…</p>';

    const NOTIF_BASE = 'id, type, read_at, created_at, book_id, actor:profiles!notifications_actor_id_fkey(nickname, avatar), book:books(title, owner_id), group:groups(name)';
    const loadNotifs = (cols) => db.from('notifications').select(cols)
        .eq('user_id', uid).order('created_at', { ascending: false }).limit(20);
    let { data: items, error: notifErr } = await loadNotifs(NOTIF_BASE + ', film_id, film:films(title, owner_id)');
    // database ancora senza i film: si mostrano solo quelle dei libri
    if (notifErr) ({ data: items } = await loadNotifs(NOTIF_BASE));

    const visible = (items ?? []).filter(n => n.book || n.film);
    if (!visible.length) {
        list.innerHTML = `
            <div class="notif-empty">
                <span class="empty-icon">${icon('bell', 20)}</span>
                <p>Nessuna notifica per ora. Ti avvisiamo qui quando il tuo gruppo aggiunge un libro o un film, mette like o commenta.</p>
            </div>`;
    } else {
        list.innerHTML = visible.map(n => `
            <a href="${n.film ? `scheda_film.html?id=${n.film_id}` : `scheda.html?id=${n.book_id}`}${n.type === 'comment' || n.type === 'film_comment' ? '#commenti' : ''}" class="notif-item ${n.read_at ? '' : 'unread'}">
                <span class="avatar" aria-hidden="true">${avatarHtml(n.actor?.avatar, n.actor?.nickname, 32)}</span>
                <span class="notif-text">${notifText(n, uid)}</span>
                <span class="notif-time">${timeAgo(n.created_at)}</span>
            </a>`).join('');
    }

    // Aprire il pannello segna tutto come letto
    if ((items ?? []).some(n => !n.read_at)) {
        await db.from('notifications').update({ read_at: new Date().toISOString() })
            .eq('user_id', uid).is('read_at', null);
        setNotifBadge(0);
    }

    // Invito ad attivare il push, se possibile e non ancora fatto
    const foot = document.getElementById('notif-foot');
    if (foot && window.TLPush && !location.pathname.endsWith('profilo.html')) {
        const sub = await window.TLPush.subscription().catch(() => null);
        foot.hidden = !!sub || (window.TLPush.supported() && Notification.permission === 'denied');
    }
}

function closeNotifPanel() {
    const panel = document.getElementById('notif-panel');
    if (!panel?.classList.contains('open')) return;
    panel.classList.remove('open');
    document.getElementById('notif-btn')?.setAttribute('aria-expanded', 'false');
}
