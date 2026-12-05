// supabaseClient.js è già caricato prima di questo file

let currentUser = null;

// --- Cambia nickname ---
document.getElementById('nickname-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newNick = document.getElementById('new-nickname').value.trim();
    const btn     = document.getElementById('save-nickname-btn');
    if (!newNick) return;

    btn.disabled  = true;
    btn.innerHTML = '<span class="spinner"></span>';

    const { error } = await db
        .from('profiles')
        .update({ nickname: newNick })
        .eq('id', currentUser.id);

    if (error) {
        showToast('Errore: ' + error.message, 'error');
    } else {
        showToast('Nickname aggiornato', 'success');
        myNickname = newNick;
        setMyProfileCache(currentUser.id, { nickname: newNick });
        renderAvatarCurrent();
        document.getElementById('new-nickname').value = '';
    }

    btn.disabled    = false;
    btn.textContent = 'Salva';
});

// --- Cambia email ---
document.getElementById('email-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newEmail = document.getElementById('new-email').value.trim();
    const pwd      = document.getElementById('email-pwd').value;
    const btn      = document.getElementById('save-email-btn');

    btn.disabled  = true;
    btn.innerHTML = '<span class="spinner"></span>';

    // Re-autentica con la password attuale
    const { error: authErr } = await db.auth.signInWithPassword({
        email: currentUser.email,
        password: pwd
    });
    if (authErr) {
        showToast('Password non corretta', 'error');
        btn.disabled    = false;
        btn.textContent = 'Salva email';
        return;
    }

    const { error } = await db.auth.updateUser({ email: newEmail });
    if (error) {
        showToast('Errore: ' + error.message, 'error');
    } else {
        // Il profilo si aggiorna da solo quando la nuova email viene confermata
        showToast('Controlla la nuova casella: l’email cambia dopo la conferma', 'success');
        document.getElementById('email-form').reset();
    }

    btn.disabled    = false;
    btn.textContent = 'Salva email';
});

// --- Cambia password ---
document.getElementById('pwd-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPwd = document.getElementById('current-pwd').value;
    const newPwd     = document.getElementById('new-pwd').value;
    const confirm    = document.getElementById('confirm-pwd').value;
    const btn        = document.getElementById('save-pwd-btn');

    if (newPwd !== confirm) {
        showToast('Le nuove password non coincidono', 'error');
        return;
    }

    btn.disabled  = true;
    btn.innerHTML = '<span class="spinner"></span>';

    // Re-autentica con la password attuale
    const { error: authErr } = await db.auth.signInWithPassword({
        email: currentUser.email,
        password: currentPwd
    });
    if (authErr) {
        showToast('Password attuale non corretta', 'error');
        btn.disabled    = false;
        btn.textContent = 'Salva password';
        return;
    }

    const { error } = await db.auth.updateUser({ password: newPwd });
    if (error) {
        showToast('Errore: ' + error.message, 'error');
    } else {
        showToast('Password aggiornata', 'success');
        document.getElementById('pwd-form').reset();
    }

    btn.disabled    = false;
    btn.textContent = 'Salva password';
});

// --- Elimina account ---
document.getElementById('delete-account-btn').addEventListener('click', () => {
    showConfirm(
        'Vuoi davvero eliminare il tuo account? Tutti i tuoi libri, commenti e like verranno cancellati per sempre. Questa azione è irreversibile.',
        async () => {
            const btn = document.getElementById('delete-account-btn');
            btn.disabled  = true;
            btn.innerHTML = '<span class="spinner"></span>';

            const { error } = await db.rpc('delete_own_account');
            if (error) {
                showToast('Errore durante l\'eliminazione: ' + error.message, 'error');
                btn.disabled    = false;
                btn.textContent = 'Elimina il mio account';
            } else {
                await db.auth.signOut();
                window.location.href = 'index.html';
            }
        }
    );
});

// --- Immagine del profilo (pupazzetto) ---
let myAvatar = null;
let myNickname = '';

function renderAvatarCurrent() {
    const pic  = document.getElementById('avatar-current-pic');
    const name = document.getElementById('avatar-current-name');
    pic.innerHTML = avatarHtml(myAvatar, myNickname || currentUser?.email, 64);
    pic.classList.toggle('is-initial', !myAvatar);
    name.textContent = myAvatar ? TLAvatars.name(myAvatar) : 'Nessun pupazzetto';
    document.getElementById('avatar-clear').hidden = !myAvatar;
    document.querySelectorAll('.avatar-option').forEach(b => {
        const on = b.dataset.avatar === myAvatar;
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.tabIndex = on || (!myAvatar && b === document.querySelector('.avatar-option')) ? 0 : -1;
    });
    // aggiorna anche il cerchietto in alto
    const nav = document.getElementById('profile-initial');
    if (nav) nav.innerHTML = avatarHtml(myAvatar, myNickname || currentUser?.email, 36);
}

function renderAvatarPicker() {
    const picker = document.getElementById('avatar-picker');
    picker.innerHTML = TLAvatars.groups.map(g => `
        <div class="avatar-group">
            <h3 class="avatar-group-title">${g}</h3>
            <div class="avatar-grid">
                ${TLAvatars.list.filter(a => a.group === g).map(a => `
                    <button type="button" class="avatar-option" role="radio" aria-checked="false"
                            data-avatar="${a.id}" aria-label="${a.name}" title="${a.name}">
                        ${TLAvatars.svg(a.id, 52)}
                    </button>`).join('')}
            </div>
        </div>`).join('');
}

async function saveAvatar(id) {
    if (id === myAvatar) return;
    const prev = myAvatar;
    myAvatar = id;              // si vede subito, poi si salva
    renderAvatarCurrent();
    const { error } = await db.from('profiles').update({ avatar: id }).eq('id', currentUser.id);
    if (error) {
        myAvatar = prev;
        renderAvatarCurrent();
        showToast('Non sono riuscito a salvare il pupazzetto, riprova', 'error');
        return;
    }
    setMyProfileCache(currentUser.id, { avatar: id });
    showToast(id ? `Ora sei: ${TLAvatars.name(id)}` : 'Pupazzetto tolto', 'success');
}

document.getElementById('avatar-picker').addEventListener('click', (e) => {
    const btn = e.target.closest('.avatar-option');
    if (btn) saveAvatar(btn.dataset.avatar);
});
// frecce della tastiera per muoversi tra i pupazzetti
document.getElementById('avatar-picker').addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const all = [...document.querySelectorAll('.avatar-option')];
    const i = all.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
    all[(i + step + all.length) % all.length].focus();
});
document.getElementById('avatar-clear').addEventListener('click', () => saveAvatar(null));

// --- Inizializzazione ---
(async () => {
    currentUser = await requireAuth();
    if (!currentUser) return;
    initNavbar();   // in parallelo con i dati della pagina

    // Precompila email attuale
    document.getElementById('current-email').value = currentUser.email;

    // Pupazzetti: si disegnano subito, la scelta attuale arriva col profilo
    renderAvatarPicker();
    renderAvatarCurrent();

    // Carica nickname e pupazzetto attuali
    const { data: profile } = await db
        .from('profiles')
        .select('nickname, avatar')
        .eq('id', currentUser.id)
        .single();
    if (profile?.nickname) {
        document.getElementById('new-nickname').placeholder = profile.nickname;
    }
    myNickname = profile?.nickname ?? '';
    myAvatar   = TLAvatars.has(profile?.avatar) ? profile.avatar : null;
    renderAvatarCurrent();

    // App installabile e notifiche (pwa.js è caricato in defer)
    const renderApp = () => window.TLPush?.renderSettings(document.getElementById('app-settings'));
    if (window.TLPush) renderApp(); else window.addEventListener('load', renderApp);
})();
