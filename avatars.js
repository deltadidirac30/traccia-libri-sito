// -----------------------------------------------------------------------
// Pupazzetti per l'immagine del profilo.
// Ogni pupazzetto è un disegno SVG (niente file da scaricare): un cerchio
// colorato con dentro un animaletto, un mestiere, un mezzo o un oggetto.
// Nel database si salva solo il nome (es. "volpe").
// -----------------------------------------------------------------------
(function () {
    const INK = '#2b2420';
    const PINK = '#f59aa0';

    // pezzi riutilizzati
    const eyes = (y, dx = 6.5, r = 2.3, cx = 32) =>
        `<circle cx="${cx - dx}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${cx + dx}" cy="${y}" r="${r}" fill="${INK}"/>`;
    const smile = (y, w = 3.5, cx = 32) =>
        `<path d="M${cx - w} ${y}q${w} ${w * .9} ${w * 2} 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
    const cheeks = (y, dx = 10.5, cx = 32) =>
        `<circle cx="${cx - dx}" cy="${y}" r="2.6" fill="${PINK}" opacity=".55"/><circle cx="${cx + dx}" cy="${y}" r="2.6" fill="${PINK}" opacity=".55"/>`;
    const face = (cy = 38, y = 0) => eyes(cy - 1 + y) + cheeks(cy + 4 + y) + smile(cy + 4 + y, 3);
    const head = (skin, cy = 38, r = 13) => `<circle cx="32" cy="${cy}" r="${r}" fill="${skin}"/>`;

    const SKIN = ['#f6d4b6', '#e8b48c', '#c68a5e', '#8f5c3c', '#f3c9a3'];

    // [id, nome, gruppo, colore di sfondo, disegno]
    const A = [
        // ---------------- Animali ----------------
        ['gatto', 'Gatto', 'Animali', '#fde6cf', `
            <path d="M17 30 19 13 30 23zM47 30 45 13 34 23z" fill="#ee9a4e"/>
            <path d="M20 25 21 17 27 23zM44 25 43 17 37 23z" fill="${PINK}"/>
            <circle cx="32" cy="36" r="16" fill="#ee9a4e"/>
            <path d="M28 25h8M29 29h6" stroke="#d17a32" stroke-width="2" stroke-linecap="round"/>
            ${eyes(35)}<path d="M30.5 39.5h3l-1.5 1.8z" fill="${PINK}"/>
            ${smile(41.5, 2.5)}
            <path d="M12 38h8M12 43l8-2M52 38h-8M52 43l-8-2" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" opacity=".5"/>`],
        ['cane', 'Cane', 'Animali', '#dde9f8', `
            <circle cx="32" cy="35" r="15" fill="#c99363"/>
            <ellipse cx="17" cy="33" rx="5.5" ry="11" fill="#7a5235" transform="rotate(18 17 33)"/>
            <ellipse cx="47" cy="33" rx="5.5" ry="11" fill="#7a5235" transform="rotate(-18 47 33)"/>
            <ellipse cx="32" cy="42" rx="8" ry="6.5" fill="#f2dcc4"/>
            ${eyes(32)}<ellipse cx="32" cy="39" rx="3" ry="2.2" fill="${INK}"/>
            <path d="M32 41v2.5" stroke="${INK}" stroke-width="1.6"/>
            <path d="M30 45.5q2 3 4 0" fill="#e86a6a"/>`],
        ['volpe', 'Volpe', 'Animali', '#fbe1d0', `
            <path d="M16 28 18 11 30 22zM48 28 46 11 34 22z" fill="#e5672f"/>
            <path d="M18 17l1-6 4 4zM46 17l-1-6-4 4z" fill="${INK}"/>
            <path d="M14 30q0-12 18-12t18 12q-2 12-18 20Q16 42 14 30z" fill="#e5672f"/>
            <path d="M14 30q8 2 12 8 3 4 6 12-12-6-18-20zM50 30q-8 2-12 8-3 4-6 12 12-6 18-20z" fill="#fff6ee"/>
            ${eyes(31, 7)}<circle cx="32" cy="45" r="2.3" fill="${INK}"/>`],
        ['orso', 'Orso', 'Animali', '#ece3d6', `
            <circle cx="19" cy="22" r="6" fill="#8d6040"/><circle cx="45" cy="22" r="6" fill="#8d6040"/>
            <circle cx="19" cy="22" r="3" fill="#c79a74"/><circle cx="45" cy="22" r="3" fill="#c79a74"/>
            <circle cx="32" cy="36" r="16" fill="#8d6040"/>
            <ellipse cx="32" cy="42" rx="7.5" ry="6" fill="#d8b590"/>
            ${eyes(33)}<ellipse cx="32" cy="39.5" rx="2.8" ry="2" fill="${INK}"/>
            ${smile(43, 2.2)}`],
        ['panda', 'Panda', 'Animali', '#e2f1e3', `
            <circle cx="19" cy="22" r="6" fill="${INK}"/><circle cx="45" cy="22" r="6" fill="${INK}"/>
            <circle cx="32" cy="36" r="16" fill="#ffffff"/>
            <ellipse cx="25" cy="34" rx="4.2" ry="5.5" fill="${INK}" transform="rotate(25 25 34)"/>
            <ellipse cx="39" cy="34" rx="4.2" ry="5.5" fill="${INK}" transform="rotate(-25 39 34)"/>
            <circle cx="25.5" cy="33.5" r="1.4" fill="#fff"/><circle cx="38.5" cy="33.5" r="1.4" fill="#fff"/>
            <ellipse cx="32" cy="41" rx="2.6" ry="1.8" fill="${INK}"/>${smile(43.5, 2.2)}
            ${cheeks(42, 11)}`],
        ['coniglio', 'Coniglio', 'Animali', '#f3e4f3', `
            <ellipse cx="25" cy="17" rx="5" ry="13" fill="#e9e4e1"/><ellipse cx="39" cy="17" rx="5" ry="13" fill="#e9e4e1"/>
            <ellipse cx="25" cy="18" rx="2.4" ry="9" fill="${PINK}"/><ellipse cx="39" cy="18" rx="2.4" ry="9" fill="${PINK}"/>
            <circle cx="32" cy="39" r="14" fill="#e9e4e1"/>
            ${eyes(37, 6)}<path d="M30.5 41h3l-1.5 1.8z" fill="${PINK}"/>
            <path d="M32 43v2M30 46h4" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
            ${cheeks(43, 9)}`],
        ['gufo', 'Gufo', 'Animali', '#e6e0f5', `
            <path d="M17 22 21 12 27 20zM47 22 43 12 37 20z" fill="#8a6446"/>
            <path d="M16 32q0-14 16-14t16 14v8q0 14-16 14T16 40z" fill="#8a6446"/>
            <path d="M22 44q10 10 20 0v2q-10 8-20 0z" fill="#c9a07a"/>
            <circle cx="25" cy="32" r="7" fill="#fff"/><circle cx="39" cy="32" r="7" fill="#fff"/>
            <circle cx="25" cy="32" r="3.3" fill="${INK}"/><circle cx="39" cy="32" r="3.3" fill="${INK}"/>
            <circle cx="26" cy="31" r="1" fill="#fff"/><circle cx="40" cy="31" r="1" fill="#fff"/>
            <path d="M29.5 38h5L32 43z" fill="#f2a33a"/>`],
        ['pinguino', 'Pinguino', 'Animali', '#dcecf5', `
            <ellipse cx="32" cy="36" rx="16" ry="17" fill="#2f3440"/>
            <path d="M32 28q-3-5-9-5-6 0-6 8 0 13 15 20 15-7 15-20 0-8-6-8-6 0-9 5z" fill="#fff"/>
            ${eyes(33, 6)}<path d="M28.5 37h7L32 41.5z" fill="#f2a33a"/>
            ${cheeks(40, 10)}`],
        ['koala', 'Koala', 'Animali', '#e3ecea', `
            <circle cx="16" cy="25" r="9" fill="#9aa1a6"/><circle cx="48" cy="25" r="9" fill="#9aa1a6"/>
            <circle cx="16" cy="25" r="5" fill="#e4d9d5"/><circle cx="48" cy="25" r="5" fill="#e4d9d5"/>
            <circle cx="32" cy="36" r="15" fill="#9aa1a6"/>
            ${eyes(33, 7)}<ellipse cx="32" cy="39" rx="4" ry="5" fill="#3a3a40"/>
            ${smile(46, 2)}`],
        ['leone', 'Leone', 'Animali', '#fbecc8', `
            <g fill="#c8742e">${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => `<circle cx="${32 + 17 * Math.cos(a * Math.PI / 180)}" cy="${35 + 17 * Math.sin(a * Math.PI / 180)}" r="7"/>`).join('')}</g>
            <circle cx="32" cy="35" r="15" fill="#c8742e"/>
            <circle cx="32" cy="36" r="12.5" fill="#f2c25c"/>
            ${eyes(33, 5)}<path d="M30 38.5h4l-2 2.2z" fill="${INK}"/>${smile(41, 2.2)}
            ${cheeks(40, 8)}`],
        ['tigre', 'Tigre', 'Animali', '#fde1c7', `
            <circle cx="20" cy="22" r="5.5" fill="#f08a2a"/><circle cx="44" cy="22" r="5.5" fill="#f08a2a"/>
            <circle cx="32" cy="36" r="16" fill="#f08a2a"/>
            <path d="M32 21v6M28 22l1.5 4.5M36 22l-1.5 4.5M16.5 33h5M17 38h4.5M47.5 33h-5M47 38h-4.5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
            <ellipse cx="32" cy="43" rx="8.5" ry="6" fill="#fff6ea"/>
            ${eyes(33)}<path d="M30 39.5h4l-2 2.2z" fill="${INK}"/>${smile(43, 2.2)}`],
        ['rana', 'Rana', 'Animali', '#e0f2d6', `
            <circle cx="23" cy="24" r="7" fill="#6cbf58"/><circle cx="41" cy="24" r="7" fill="#6cbf58"/>
            <ellipse cx="32" cy="38" rx="19" ry="13" fill="#6cbf58"/>
            <circle cx="23" cy="24" r="4" fill="#fff"/><circle cx="41" cy="24" r="4" fill="#fff"/>
            <circle cx="23.5" cy="24.5" r="2.2" fill="${INK}"/><circle cx="40.5" cy="24.5" r="2.2" fill="${INK}"/>
            <path d="M22 40q10 8 20 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
            ${cheeks(38, 13)}`],
        ['maiale', 'Maiale', 'Animali', '#fde3e6', `
            <path d="M17 27 19 15 28 22zM47 27 45 15 36 22z" fill="#f2a3ae"/>
            <circle cx="32" cy="36" r="16" fill="#f7b6bf"/>
            <ellipse cx="32" cy="41" rx="7" ry="5" fill="#ee8f9d"/>
            <ellipse cx="29.5" cy="41" rx="1.3" ry="2" fill="${INK}"/><ellipse cx="34.5" cy="41" rx="1.3" ry="2" fill="${INK}"/>
            ${eyes(32, 7)}`],
        ['mucca', 'Mucca', 'Animali', '#e4efd8', `
            <path d="M20 22q-4-6 0-10M44 22q4-6 0-10" stroke="#d8c39b" stroke-width="3.5" stroke-linecap="round" fill="none"/>
            <ellipse cx="14" cy="30" rx="6" ry="3.5" fill="#fff"/><ellipse cx="50" cy="30" rx="6" ry="3.5" fill="#fff"/>
            <rect x="17" y="20" width="30" height="32" rx="15" fill="#fff"/>
            <path d="M34 20q12 0 13 12-6 0-9-5-3-4-4-7z" fill="${INK}"/>
            <ellipse cx="32" cy="44" rx="11" ry="7.5" fill="#f5b8bf"/>
            <ellipse cx="28" cy="44" rx="1.4" ry="2" fill="${INK}"/><ellipse cx="36" cy="44" rx="1.4" ry="2" fill="${INK}"/>
            ${eyes(32, 6.5)}`],
        ['pecora', 'Pecora', 'Animali', '#dfe9f3', `
            <g fill="#fbfaf7">${[[22, 22], [32, 18], [42, 22], [47, 32], [44, 42], [20, 42], [17, 32], [32, 48], [24, 49], [40, 49]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5"/>`).join('')}</g>
            <ellipse cx="32" cy="37" rx="9" ry="11" fill="#4a3f3a"/>
            <circle cx="28.5" cy="35" r="1.8" fill="#fff"/><circle cx="35.5" cy="35" r="1.8" fill="#fff"/>
            <path d="M30 42q2 1.6 4 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>`],
        ['topo', 'Topo', 'Animali', '#f1ecdf', `
            <circle cx="18" cy="23" r="9" fill="#a9a6aa"/><circle cx="46" cy="23" r="9" fill="#a9a6aa"/>
            <circle cx="18" cy="23" r="5.5" fill="${PINK}"/><circle cx="46" cy="23" r="5.5" fill="${PINK}"/>
            <path d="M32 50q-14 0-14-14 0-10 14-12 14 2 14 12 0 14-14 14z" fill="#a9a6aa"/>
            ${eyes(36, 5.5)}<circle cx="32" cy="43" r="2.2" fill="${PINK}"/>
            <path d="M14 42l10 0M14 46l10-2M50 42h-10M50 46l-10-2" stroke="${INK}" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>`],
        ['riccio', 'Riccio', 'Animali', '#f3e8d8', `
            <path d="M12 42 9 33l6 1-3-9 7 3-1-9 7 5 1-9 6 7 3-8 4 8 5-6v9l7-3-2 8 7 1-4 7 6 3z" fill="#7a5a43"/>
            <ellipse cx="34" cy="42" rx="15" ry="10" fill="#e9cfae"/>
            <circle cx="28" cy="40" r="2.2" fill="${INK}"/><circle cx="38" cy="40" r="2.2" fill="${INK}"/>
            <circle cx="48" cy="44" r="2.4" fill="${INK}"/>
            ${smile(45, 2.2, 33)}<circle cx="25" cy="45" r="2.3" fill="${PINK}" opacity=".6"/>`],
        ['procione', 'Procione', 'Animali', '#e6e8ee', `
            <path d="M17 28 18 14 28 21zM47 28 46 14 36 21z" fill="#7d7f86"/>
            <circle cx="32" cy="36" r="16" fill="#9da0a8"/>
            <path d="M16 34q4-6 10-5 4 1 6 4 2-3 6-4 6-1 10 5-4 5-10 4-4-1-6-4-2 3-6 4-6 1-10-4z" fill="#33333a"/>
            <circle cx="25" cy="33" r="2.2" fill="#fff"/><circle cx="39" cy="33" r="2.2" fill="#fff"/>
            <ellipse cx="32" cy="44" rx="7" ry="5" fill="#eceef2"/>
            <ellipse cx="32" cy="41.5" rx="2.4" ry="1.7" fill="${INK}"/>${smile(44.5, 2)}`],
        ['balena', 'Balena', 'Animali', '#d6eaf5', `
            <path d="M32 20v-6M32 14q-4-4-8-2M32 14q4-4 8-2" stroke="#7cc4e8" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            <path d="M10 38q0-14 20-14 16 0 18 12l6-6q2 8-4 12 2 6-2 8l-4-4q-6 8-18 8-16 0-16-16z" fill="#4f8fcf"/>
            <path d="M12 42q4 10 18 10 12 0 16-8-8 4-18 3-10-1-16-5z" fill="#cfe5f5"/>
            <circle cx="22" cy="35" r="2.2" fill="${INK}"/>${smile(40, 2.5, 22)}
            <circle cx="16" cy="40" r="2.2" fill="${PINK}" opacity=".6"/>`],
        ['polpo', 'Polpo', 'Animali', '#f2e0f0', `
            <path d="M18 42q-3 8-8 8M24 44q-1 8-5 11M32 45v11M40 44q1 8 5 11M46 42q3 8 8 8" stroke="#a666c4" stroke-width="5" stroke-linecap="round" fill="none"/>
            <path d="M16 34q0-18 16-18t16 18q0 10-16 10T16 34z" fill="#b779d4"/>
            ${eyes(32, 6)}${cheeks(37, 10)}${smile(37, 2.5)}`],

        // ---------------- Mestieri ----------------
        ['cuoco', 'Cuoco', 'Mestieri', '#fde8de', `
            ${head(SKIN[0], 40)}
            <g fill="#fff" stroke="#e1dcd5" stroke-width="1"><circle cx="24" cy="19" r="7"/><circle cx="40" cy="19" r="7"/><circle cx="32" cy="15" r="8"/></g>
            <rect x="21" y="20" width="22" height="9" fill="#fff"/><rect x="20" y="27" width="24" height="4" rx="1.5" fill="#e6e1da"/>
            ${face(40)}
            <path d="M22 54l10 5 10-5" stroke="#e1453b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`],
        ['astronauta', 'Astronauta', 'Mestieri', '#1f2a4a', `
            <circle cx="12" cy="14" r="1.2" fill="#fff"/><circle cx="52" cy="20" r="1" fill="#fff"/><circle cx="48" cy="9" r="1.4" fill="#fff"/><circle cx="10" cy="44" r="1" fill="#fff"/>
            <circle cx="32" cy="34" r="19" fill="#f3f4f6"/>
            <rect x="15" y="31" width="34" height="7" rx="3.5" fill="#cfd4db"/>
            <circle cx="32" cy="35" r="13.5" fill="#bfe0f5"/>
            <circle cx="32" cy="36" r="10.5" fill="${SKIN[1]}"/>
            ${eyes(35, 4.5, 2)}${smile(39, 2.2)}
            <path d="M24 28q3-4 7-4" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/>
            <path d="M32 15v-5" stroke="#cfd4db" stroke-width="2"/><circle cx="32" cy="9" r="2.5" fill="#e65c4f"/>`],
        ['pompiere', 'Pompiere', 'Mestieri', '#fde0d8', `
            ${head(SKIN[2], 40)}
            <path d="M17 30q0-15 15-15t15 15z" fill="#d93a2b"/>
            <rect x="12" y="28" width="40" height="5" rx="2.5" fill="#b52d20"/>
            <path d="M28 17h8v9h-8z" fill="#f3c33b"/><circle cx="32" cy="21" r="2" fill="#d93a2b"/>
            ${face(41)}`],
        ['medico', 'Medico', 'Mestieri', '#d9f1ec', `
            ${head(SKIN[4], 38)}
            <path d="M19 33q0-14 13-14t13 14q-4-4-13-4t-13 4z" fill="#4fb4a2"/>
            <rect x="29" y="21" width="6" height="2" fill="#fff"/><rect x="31" y="19" width="2" height="6" fill="#fff"/>
            ${face(39)}
            <path d="M22 50q0 6 10 6t10-6" stroke="#6b7079" stroke-width="2" fill="none"/><circle cx="32" cy="56" r="2.6" fill="#aab0b8"/>`],
        ['pilota', 'Pilota', 'Mestieri', '#dfeaf8', `
            ${head(SKIN[0], 39)}
            <path d="M18 38q0-17 14-17t14 17q-3-6-14-6t-14 6z" fill="#8a5a3b"/>
            <path d="M18 38v8q-1 2 2 2M46 38v8q1 2-2 2" stroke="#8a5a3b" stroke-width="4" stroke-linecap="round"/>
            <rect x="19" y="24" width="26" height="4" fill="#5a3a26"/>
            <circle cx="26" cy="26" r="4.5" fill="#9fd3f0" stroke="#5a3a26" stroke-width="2"/><circle cx="38" cy="26" r="4.5" fill="#9fd3f0" stroke="#5a3a26" stroke-width="2"/>
            ${face(40, 1)}`],
        ['pittore', 'Pittore', 'Mestieri', '#fbe7ef', `
            ${head(SKIN[1], 39)}
            <ellipse cx="30" cy="27" rx="15" ry="6" fill="#c9374a" transform="rotate(-10 30 27)"/>
            <path d="M33 21l1-4" stroke="#c9374a" stroke-width="2.5" stroke-linecap="round"/>
            ${face(40)}
            <path d="M48 52 54 36" stroke="#a5713f" stroke-width="2.6" stroke-linecap="round"/><path d="M53 37q2-6 3-4l-1 5z" fill="#3a7bd5"/>
            <circle cx="51" cy="32" r="2" fill="#3a7bd5"/>`],
        ['marinaio', 'Marinaio', 'Mestieri', '#dbe8f6', `
            ${head(SKIN[3], 38)}
            <path d="M18 29q14-10 28 0v3H18z" fill="#fff" stroke="#d4dae3" stroke-width="1"/>
            <rect x="18" y="29" width="28" height="4" fill="#2d5fa6"/>
            ${face(40)}
            <path d="M20 52l12 6 12-6-12-3z" fill="#2d5fa6"/><path d="M26 54l6 3 6-3" stroke="#fff" stroke-width="1.5" fill="none"/>`],
        ['contadino', 'Contadina', 'Mestieri', '#eef3d6', `
            <path d="M22 34q-6 8-4 16M42 34q6 8 4 16" stroke="#9b5b2e" stroke-width="5" stroke-linecap="round" fill="none"/>
            ${head(SKIN[0], 39)}
            <ellipse cx="32" cy="29" rx="22" ry="5" fill="#e9c35a"/>
            <path d="M21 29q0-12 11-12t11 12z" fill="#e9c35a"/><rect x="21" y="25" width="22" height="3" fill="#d1523d"/>
            ${face(40)}`],
        ['muratore', 'Muratore', 'Mestieri', '#fcefcf', `
            ${head(SKIN[2], 40)}
            <path d="M18 31q0-15 14-15t14 15z" fill="#f5b81f"/>
            <rect x="15" y="29" width="34" height="4" rx="2" fill="#dca21a"/><rect x="30" y="16" width="4" height="13" fill="#dca21a"/>
            ${face(41)}`],
        ['scienziata', 'Scienziata', 'Mestieri', '#e4ecfa', `
            <circle cx="32" cy="18" r="6" fill="#4a2f22"/>
            <path d="M18 40q-2-17 14-17t14 17q-2-8-14-10-12 2-14 10z" fill="#4a2f22"/>
            ${head(SKIN[0], 39, 12.5)}
            <path d="M19 38q0-12 13-12t13 12q-3-8-13-8t-13 8z" fill="#4a2f22"/>
            <circle cx="26.5" cy="38" r="4.3" fill="none" stroke="${INK}" stroke-width="1.6"/><circle cx="37.5" cy="38" r="4.3" fill="none" stroke="${INK}" stroke-width="1.6"/>
            <path d="M30.8 38h2.4" stroke="${INK}" stroke-width="1.6"/>
            ${eyes(38, 5.5, 1.6)}${smile(44, 2.4)}
            <path d="M48 46v-5h4v5l3 7h-10z" fill="#7fd3a4" stroke="#5a6170" stroke-width="1.2"/>`],
        ['mago', 'Mago', 'Mestieri', '#e6dcf6', `
            <path d="M32 4 18 30h28z" fill="#6a46b8"/>
            <path d="M28 14l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L25 16.3l2-.3z" fill="#f5d34f"/>
            <circle cx="36" cy="22" r="1.4" fill="#f5d34f"/>
            <ellipse cx="32" cy="30" rx="18" ry="3.5" fill="#55379a"/>
            ${head(SKIN[0], 39, 11)}
            <path d="M21 40q0 18 11 18t11-18q-4 4-11 4t-11-4z" fill="#fff" stroke="#e4e0ea"/>
            ${eyes(37, 4.5)}<path d="M27 42q5-3 10 0" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`],
        ['detective', 'Detective', 'Mestieri', '#ece5da', `
            ${head(SKIN[1], 40)}
            <ellipse cx="32" cy="30" rx="19" ry="4" fill="#7a5c41"/>
            <path d="M21 30q0-12 11-12t11 12z" fill="#8f6c4c"/><rect x="21" y="26" width="22" height="3" fill="#4f3b2a"/>
            ${face(41)}
            <circle cx="45" cy="47" r="6" fill="#cfe9f7" stroke="#5a4636" stroke-width="2.4"/>
            <path d="M49.5 51.5 55 57" stroke="#5a4636" stroke-width="3.4" stroke-linecap="round"/>`],

        // ---------------- Mezzi ----------------
        ['aereo', 'Aereo', 'Mezzi', '#d9ecfa', `
            <path d="M8 46q6-2 10 0t10 0" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>
            <path d="M13 31q0-5 6-5h24q9 0 11 6-2 4-11 4H19q-6 0-6-5z" fill="#fff" stroke="#c9d6e3"/>
            <path d="M15 27l-3-8h5l6 7z" fill="#e65c4f"/>
            <path d="M28 33l7 12h5l-3-12z" fill="#e65c4f"/>
            <path d="M47 27.5q4 1 6 4.5h-7z" fill="#5aa7e0"/>
            <circle cx="25" cy="30" r="1.7" fill="#5aa7e0"/><circle cx="31" cy="30" r="1.7" fill="#5aa7e0"/><circle cx="37" cy="30" r="1.7" fill="#5aa7e0"/>`],
        ['razzo', 'Razzo', 'Mezzi', '#1f2a4a', `
            <circle cx="12" cy="16" r="1.2" fill="#fff"/><circle cx="50" cy="48" r="1.2" fill="#fff"/><circle cx="16" cy="50" r="1" fill="#fff"/><circle cx="52" cy="14" r="1" fill="#fff"/>
            <g transform="rotate(40 32 32)">
            <path d="M28 46q-1 8 4 12 5-4 4-12z" fill="#f5a93a"/><path d="M30 46q0 6 2 8 2-2 2-8z" fill="#f5d34f"/>
            <path d="M32 6q9 8 9 24v16H23V30q0-16 9-24z" fill="#f1f2f4"/>
            <path d="M32 6q6 5 8 13H24q2-8 8-13z" fill="#e65c4f"/>
            <path d="M23 36l-6 8v4l6-3zM41 36l6 8v4l-6-3z" fill="#e65c4f"/>
            <circle cx="32" cy="28" r="4.5" fill="#7cc4e8" stroke="#c9d1db" stroke-width="2"/></g>`],
        ['mongolfiera', 'Mongolfiera', 'Mezzi', '#e3f1fb', `
            <path d="M32 6q15 0 15 15 0 10-11 19h-8Q17 31 17 21q0-15 15-15z" fill="#f2735a"/>
            <path d="M32 6q-6 0-6 15 0 10 2 19h8q2-9 2-19 0-15-6-15z" fill="#f5d34f"/>
            <path d="M17 21h30" stroke="#fff" stroke-width="1.4" opacity=".7"/>
            <path d="M28 40l1 8M36 40l-1 8" stroke="#8a6446" stroke-width="1.2"/>
            <rect x="27" y="47" width="10" height="7" rx="1.5" fill="#a8774f"/>`],
        ['bici', 'Bicicletta', 'Mezzi', '#e2f3e8', `
            <circle cx="18" cy="40" r="10" fill="none" stroke="${INK}" stroke-width="2.6"/>
            <circle cx="46" cy="40" r="10" fill="none" stroke="${INK}" stroke-width="2.6"/>
            <path d="M18 40l9-14h14l5 14M27 26l7 14 7-14M34 40H18" stroke="#2f9e6b" stroke-width="3" fill="none" stroke-linejoin="round"/>
            <path d="M24 23h7M41 26l-2-6h5" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
            <circle cx="34" cy="40" r="2.4" fill="${INK}"/>`],
        ['auto', 'Automobile', 'Mezzi', '#fbe4d8', `
            <path d="M10 42v-6q0-4 4-5l6-2 5-7q2-2 5-2h8q3 0 5 3l4 6 6 1q3 1 3 5v7z" fill="#e65c4f"/>
            <path d="M26 23h6v7h-10zM35 23h4q2 0 3 2l3 5H35z" fill="#bfe3f7"/>
            <circle cx="21" cy="43" r="6" fill="${INK}"/><circle cx="21" cy="43" r="2.5" fill="#d5d9de"/>
            <circle cx="44" cy="43" r="6" fill="${INK}"/><circle cx="44" cy="43" r="2.5" fill="#d5d9de"/>
            <rect x="50" y="34" width="4" height="3" rx="1" fill="#f5d34f"/>`],
        ['treno', 'Treno', 'Mezzi', '#e7e2f3', `
            <circle cx="20" cy="12" r="4" fill="#e1dde6"/><circle cx="14" cy="8" r="3" fill="#e1dde6"/>
            <rect x="16" y="16" width="7" height="10" fill="#3a3a48"/>
            <rect x="10" y="26" width="30" height="16" rx="3" fill="#3f6fc4"/>
            <rect x="36" y="16" width="18" height="26" rx="3" fill="#e65c4f"/>
            <rect x="40" y="20" width="10" height="8" rx="1.5" fill="#bfe3f7"/>
            <path d="M8 42h48" stroke="${INK}" stroke-width="2"/>
            <circle cx="18" cy="45" r="5" fill="${INK}"/><circle cx="32" cy="45" r="5" fill="${INK}"/><circle cx="46" cy="45" r="5" fill="${INK}"/>
            <path d="M6 39l4 3h-4z" fill="#3a3a48"/>`],
        ['barca', 'Barca a vela', 'Mezzi', '#d5ecf7', `
            <path d="M33 8v32" stroke="#7a5235" stroke-width="2"/>
            <path d="M35 10q12 12 12 28H35z" fill="#fff" stroke="#d8dfe6"/>
            <path d="M31 14q-11 10-11 24h11z" fill="#f2735a"/>
            <path d="M12 42h40l-5 8H18z" fill="#8a5a3b"/>
            <path d="M6 52q4-3 8 0t8 0 8 0 8 0 8 0 8 0 8 0" stroke="#4f8fcf" stroke-width="2.6" fill="none" stroke-linecap="round"/>`],
        ['sottomarino', 'Sottomarino', 'Mezzi', '#cfe7f3', `
            <circle cx="14" cy="18" r="2" fill="none" stroke="#fff" stroke-width="1.4"/><circle cx="19" cy="11" r="1.4" fill="none" stroke="#fff" stroke-width="1.2"/>
            <path d="M34 22v-8h6" stroke="#d9a520" stroke-width="2.6" fill="none" stroke-linecap="round"/>
            <rect x="26" y="20" width="14" height="9" rx="3" fill="#f2bf2c"/>
            <rect x="8" y="27" width="46" height="18" rx="9" fill="#f5c93a"/>
            <circle cx="22" cy="36" r="3.5" fill="#7cc4e8" stroke="#d9a520" stroke-width="2"/><circle cx="32" cy="36" r="3.5" fill="#7cc4e8" stroke="#d9a520" stroke-width="2"/><circle cx="42" cy="36" r="3.5" fill="#7cc4e8" stroke="#d9a520" stroke-width="2"/>
            <path d="M8 32l-4-3v14l4-3z" fill="#d9a520"/>`],

        // ---------------- Cose ----------------
        ['libro', 'Libro', 'Cose', '#fbe8dc', `
            <path d="M32 20q-8-5-20-4v30q12-1 20 4z" fill="#fff" stroke="#e0d6cb"/>
            <path d="M32 20q8-5 20-4v30q-12-1-20 4z" fill="#fff" stroke="#e0d6cb"/>
            <path d="M12 46q12-1 20 4 8-5 20-4v3q-12-1-20 4-8-5-20-4z" fill="#a54e2b"/>
            <path d="M17 24q6 0 11 2M17 29q6 0 11 2M17 34q6 0 11 2M36 26q5-2 11-2M36 31q5-2 11-2M36 36q5-2 11-2" stroke="#c9beb2" stroke-width="1.4" stroke-linecap="round" fill="none"/>
            <path d="M42 16v10l2-2 2 2V16z" fill="#e65c4f"/>`],
        ['caffe', 'Caffè', 'Cose', '#efe4da', `
            <path d="M24 16q-3 3 0 6t0 6M32 14q-3 3 0 6t0 6M40 16q-3 3 0 6t0 6" stroke="#b8a898" stroke-width="2" fill="none" stroke-linecap="round"/>
            <path d="M42 34h3q6 0 6 6t-6 6h-4" stroke="#fff" stroke-width="4" fill="none"/>
            <path d="M16 32h28v10q0 10-10 10h-8q-10 0-10-10z" fill="#fff" stroke="#e0d6cb"/>
            <ellipse cx="30" cy="32" rx="14" ry="2.5" fill="#6b4230"/>
            ${eyes(40, 5, 1.8, 30)}${smile(44, 2, 30)}`],
        ['cactus', 'Cactus', 'Cose', '#fbeedd', `
            <path d="M20 34v-8q0-3 3-3t3 3v8M44 30v-6q0-3-3-3t-3 3v6" stroke="#5aa865" stroke-width="6" stroke-linecap="round" fill="none"/>
            <rect x="24" y="12" width="16" height="34" rx="8" fill="#6cbf72"/>
            <path d="M18 44h28l-3 14H21z" fill="#d9774a"/><rect x="16" y="42" width="32" height="5" rx="2" fill="#c4643a"/>
            ${eyes(26, 3.5, 1.6)}${smile(30, 1.8)}
            <circle cx="32" cy="11" r="3.5" fill="#f37aa0"/>`],
        ['fungo', 'Fungo', 'Cose', '#e7f2de', `
            <path d="M24 34h16v14q0 6-8 6t-8-6z" fill="#f6ead8"/>
            <path d="M10 34q0-20 22-20t22 20q0 2-3 2H13q-3 0-3-2z" fill="#e1453b"/>
            <circle cx="22" cy="24" r="3.5" fill="#fff"/><circle cx="36" cy="20" r="3" fill="#fff"/><circle cx="45" cy="29" r="2.6" fill="#fff"/><circle cx="17" cy="31" r="2" fill="#fff"/>
            ${eyes(42, 3.5, 1.6)}${smile(46, 1.8)}`],
        ['luna', 'Luna', 'Cose', '#232c4d', `
            <path d="M48 14l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L45 16.3l2-.3zM50 42l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z" fill="#f5d34f"/>
            <circle cx="54" cy="28" r="1.3" fill="#fff"/><circle cx="14" cy="50" r="1" fill="#fff"/>
            <mask id="tlav-luna-m"><rect width="64" height="64" fill="#fff"/><circle cx="43" cy="24" r="15" fill="#000"/></mask>
            <circle cx="30" cy="32" r="20" fill="#f7dc6f" mask="url(#tlav-luna-m)"/>
            <path d="M17 33q2 2 4 0M25 38q2 2 4 0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
            <circle cx="18" cy="39" r="2.4" fill="${PINK}" opacity=".55"/>
            <path d="M22 44q2 1.5 4 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`],
        ['sole', 'Sole', 'Cose', '#fdf1c7', `
            <g stroke="#f2a33a" stroke-width="3.4" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const r = Math.PI * a / 180; return `<path d="M${32 + 17 * Math.cos(r)} ${32 + 17 * Math.sin(r)}L${32 + 24 * Math.cos(r)} ${32 + 24 * Math.sin(r)}"/>`; }).join('')}</g>
            <circle cx="32" cy="32" r="13" fill="#f7c533"/>
            ${eyes(30, 4.5, 1.8)}${cheeks(34, 7.5)}${smile(35, 2.6)}`],
        ['faro', 'Faro', 'Cose', '#dcecf7', `
            <path d="M36 16 58 10v12z" fill="#fbe58a" opacity=".8"/>
            <path d="M26 20h12l3 34H23z" fill="#fff" stroke="#d8dfe6"/>
            <path d="M25 30h14l.8 8H24.2zM23.6 44h16.8l.6 6H23z" fill="#e1453b"/>
            <rect x="27" y="13" width="10" height="7" fill="#fbe58a" stroke="#3a3a48" stroke-width="1.5"/>
            <path d="M25 13l7-6 7 6z" fill="#3a3a48"/>
            <path d="M6 56q6-3 13 0t13 0 13 0 13 0" stroke="#4f8fcf" stroke-width="2.6" fill="none" stroke-linecap="round"/>`],
        ['montagna', 'Montagna', 'Cose', '#dbeef6', `
            <circle cx="47" cy="16" r="5" fill="#f7c533"/>
            <path d="M4 52 24 18l20 34z" fill="#6e8fa8"/>
            <path d="M24 52l18-26 18 26z" fill="#8aa7bd"/>
            <path d="M24 18l-6 10 4-2 2 3 3-3 3 2z" fill="#fff"/>
            <path d="M42 26l-5 7 3-1 2 2 2-2 3 1z" fill="#fff"/>
            <path d="M4 52h56" stroke="#5ba36a" stroke-width="5"/>`],
        ['chitarra', 'Chitarra', 'Cose', '#fde7d6', `
            <g transform="rotate(35 32 32)">
            <rect x="30" y="4" width="4" height="26" fill="#6b4230"/>
            <rect x="28.5" y="2" width="7" height="7" rx="1.5" fill="#4a2f22"/>
            <path d="M32 28q-10 0-10 8 0 4 3 6-5 3-5 8 0 9 12 9t12-9q0-5-5-8 3-2 3-6 0-8-10-8z" fill="#e0893b"/>
            <circle cx="32" cy="42" r="3.6" fill="#4a2f22"/>
            <rect x="27" y="51" width="10" height="2.4" rx="1" fill="#4a2f22"/>
            <path d="M31 9v42M33 9v42" stroke="#f3e6d6" stroke-width=".6"/></g>`],
        ['pianeta', 'Pianeta', 'Cose', '#28305a', `
            <circle cx="12" cy="14" r="1.2" fill="#fff"/><circle cx="52" cy="50" r="1.3" fill="#fff"/><circle cx="50" cy="12" r="1" fill="#fff"/><circle cx="14" cy="50" r="1" fill="#fff"/>
            <ellipse cx="32" cy="32" rx="25" ry="7" fill="none" stroke="#f5c96b" stroke-width="3" transform="rotate(-18 32 32)"/>
            <circle cx="32" cy="32" r="14" fill="#a77ee0"/>
            <path d="M19.5 28q6 3 25 0M20 37q8 2 24-1" stroke="#c7a6f2" stroke-width="2.4" fill="none" stroke-linecap="round"/>
            <path d="M7 32A25 7 0 0 0 57 32" stroke="#f5c96b" stroke-width="3" fill="none" transform="rotate(-18 32 32)"/>`],
    ];

    const BY_ID = {};
    A.forEach(([id, name, group, bg, art]) => { BY_ID[id] = { id, name, group, bg, art }; });

    // SVG del pupazzetto (stringa). id sconosciuto → null
    function svg(id, size = 40) {
        const a = BY_ID[id];
        if (!a) return null;
        return `<svg class="tl-avatar-svg" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">`
            + `<defs><clipPath id="tlav-${id}"><circle cx="32" cy="32" r="32"/></clipPath></defs>`
            + `<g clip-path="url(#tlav-${id})"><circle cx="32" cy="32" r="32" fill="${a.bg}"/>${a.art}</g></svg>`;
    }

    window.TLAvatars = {
        list: A.map(([id, name, group]) => ({ id, name, group })),
        groups: ['Animali', 'Mestieri', 'Mezzi', 'Cose'],
        has: (id) => !!BY_ID[id],
        name: (id) => BY_ID[id]?.name ?? '',
        svg,
    };
})();
