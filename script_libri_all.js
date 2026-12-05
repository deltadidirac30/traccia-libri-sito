// supabaseClient.js è già caricato prima di questo file

let currentUser = null;

// --- Carica i libri condivisi nei gruppi dell'utente ---
async function loadGroupBooks() {
    const booksList = document.getElementById('books-list');
    showLoading(booksList);

    // La RLS filtra automaticamente: l'utente vede solo i libri dei suoi gruppi
    // Libri, like e commenti partono insieme: una sola attesa invece di due.
    // La RLS fa vedere like e commenti solo dei libri visibili all'utente.
    const [{ data: books, error }, { data: likeRows }, { data: allComments }] = await Promise.all([
        db.from('books')
            .select('*')
            .eq('visibility', 'group')
            .order('created_at', { ascending: false }),
        db.from('book_likes').select('book_id, user_id'),
        db.from('book_comments').select('book_id'),
    ]);

    if (error) {
        console.error(error);
    }

    if (!books || books.length === 0) {
        booksList.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">${icon('users', 20)}</span>
                <h3>Ancora nessun libro condiviso</h3>
                <p>Unisciti a un gruppo di lettura per vedere i libri dei tuoi amici e condividere i tuoi.</p>
                <a href="gruppi.html" class="btn-primary btn">Vai ai gruppi</a>
            </div>`;
        return;
    }

    booksList.innerHTML = '';

    const allLikes = likeRows ?? [];
    const myLikes  = allLikes.filter(l => l.user_id === currentUser.id);

    const likeCounts    = {};
    const commentCounts = {};
    const myLikedSet    = new Set(myLikes?.map(l => l.book_id) ?? []);
    for (const l of allLikes ?? []) likeCounts[l.book_id] = (likeCounts[l.book_id] ?? 0) + 1;
    for (const c of allComments ?? []) commentCounts[c.book_id] = (commentCounts[c.book_id] ?? 0) + 1;

    for (const book of books) {
        const isOwner      = book.owner_id === currentUser?.id;
        const liked        = myLikedSet.has(book.id);
        const likeCount    = likeCounts[book.id] ?? 0;
        const commentCount = commentCounts[book.id] ?? 0;

        const actionsHtml = isOwner ? `
            <div class="book-card-actions">
                <button class="edit-button"   onclick="editBook('${book.id}')">Modifica</button>
                <button class="delete-button" onclick="deleteBook('${book.id}')">Elimina</button>
            </div>` : '';

        const period = readingPeriod(book.start_date, book.end_date);
        const card = document.createElement('div');
        card.className = 'book-card';
        card.innerHTML = `
            <a href="scheda.html?id=${book.id}" class="book-card-main">
                ${bookCover(book)}
                <div class="book-card-text">
                    <div class="book-card-title">${sanitize(book.title)}</div>
                    <div class="book-card-author">${sanitize(book.author)}</div>
                    <div class="book-card-meta">
                        <span>${sanitize(book.added_by)}</span>
                        ${period ? `<span class="period">${sanitize(period)}</span>` : ''}
                        ${ratingStars(book.rating)}
                    </div>
                </div>
            </a>
            <div class="book-card-footer">
                <div class="social-bar">
                    <button class="like-btn ${liked ? 'liked' : ''}" data-book-id="${book.id}" aria-pressed="${liked}">
                        ${likeInner(liked, likeCount)}
                    </button>
                    <a href="scheda.html?id=${book.id}#commenti" class="comment-toggle-btn" aria-label="Commenti">
                        ${icon('message')}<span>${commentCount}</span>
                    </a>
                </div>
                ${actionsHtml}
            </div>`;
        booksList.appendChild(card);
    }

}

// Like toggle via event delegation (un solo listener sull'elemento stabile)
document.getElementById('books-list').addEventListener('click', async (e) => {
    const likeBtn = e.target.closest('.like-btn');
    if (!likeBtn || !currentUser) return;
    likeBtn.disabled = true;
    const bookId   = likeBtn.dataset.bookId;
    const wasLiked = likeBtn.classList.contains('liked');
    const countEl  = likeBtn.querySelector('.like-num');
    if (wasLiked) {
        const { error } = await db.from('book_likes').delete().eq('book_id', bookId).eq('user_id', currentUser.id);
        if (!error) {
            likeBtn.classList.remove('liked');
            likeBtn.setAttribute('aria-pressed', 'false');
            likeBtn.innerHTML = likeInner(false, Math.max(0, parseInt(countEl.textContent) - 1));
        } else {
            showToast('Errore durante la rimozione del like', 'error');
        }
    } else {
        const { error } = await db.from('book_likes').insert({ book_id: bookId, user_id: currentUser.id });
        if (!error) {
            likeBtn.classList.add('liked');
            likeBtn.setAttribute('aria-pressed', 'true');
            likeBtn.innerHTML = likeInner(true, parseInt(countEl.textContent) + 1);
        } else {
            showToast('Errore durante il like', 'error');
        }
    }
    likeBtn.disabled = false;
});

// --- Elimina libro ---
function deleteBook(bookId) {
    showConfirm('Sei sicuro di voler eliminare questo libro?', async () => {
        const { error } = await db.from('books').delete().eq('id', bookId);
        if (error) {
            showToast('Errore durante l\'eliminazione', 'error');
        } else {
            showToast('Libro eliminato', 'success');
            loadGroupBooks();
        }
    });
}
window.deleteBook = deleteBook;

// --- Modifica libro ---
async function editBook(bookId) {
    const editSection = document.getElementById('edit-section');
    const editForm    = document.getElementById('edit-form');

    const { data: book, error } = await db
        .from('books').select('*').eq('id', bookId).single();

    if (error || !book) { showToast('Libro non trovato', 'error'); return; }

    document.getElementById('edit-addedBy').value         = book.added_by          ?? '';
    document.getElementById('edit-title').value           = book.title              ?? '';
    document.getElementById('edit-author').value          = book.author             ?? '';
    document.getElementById('edit-publicationDate').value = book.publication_date   ?? '';
    document.getElementById('edit-pages').value           = book.pages              ?? '';
    fillGenreSelect(document.getElementById('edit-genre'), book.genre ?? '', 'Nessun genere');
    document.getElementById('edit-startDate').value       = book.start_date         ?? '';
    document.getElementById('edit-endDate').value         = book.end_date           ?? '';
    document.getElementById('edit-quote').value           = book.quote              ?? '';
    document.getElementById('edit-summary').value         = book.summary            ?? '';
    document.getElementById('edit-notes').value           = book.notes              ?? '';
    setRating('edit-rating', book.rating);

    editSection.style.display = 'block';
    editSection.scrollIntoView({ behavior: 'smooth' });

    editForm.onsubmit = async function (e) {
        e.preventDefault();
        const pagesVal = document.getElementById('edit-pages').value;

        const { error: updateError } = await db.from('books').update({
            added_by:         document.getElementById('edit-addedBy').value,
            title:            document.getElementById('edit-title').value,
            author:           document.getElementById('edit-author').value,
            publication_date: document.getElementById('edit-publicationDate').value || null,
            pages:            pagesVal ? Number(pagesVal) : null,
            genre:            document.getElementById('edit-genre').value || null,
            start_date:       document.getElementById('edit-startDate').value || null,
            end_date:         document.getElementById('edit-endDate').value   || null,
            quote:            document.getElementById('edit-quote').value     || null,
            summary:          document.getElementById('edit-summary').value   || null,
            notes:            document.getElementById('edit-notes').value     || null,
            rating:           getRating('edit-rating'),
        }).eq('id', bookId);

        if (updateError) {
            showToast('Errore durante l\'aggiornamento', 'error');
        } else {
            showToast('Scheda aggiornata', 'success');
            editSection.style.display = 'none';
            loadGroupBooks();
        }
    };
}
window.editBook = editBook;

document.getElementById('cancel-edit-button').addEventListener('click', () => {
    document.getElementById('edit-section').style.display = 'none';
});

// --- Inizializzazione ---
(async () => {
    currentUser = await requireAuth();
    if (!currentUser) return;
    initNavbar();   // in parallelo con i dati della pagina
    await loadGroupBooks();
})();
