// Texts in Norwegian and English, and the language choice.
// Depends on settings.js (loadSettings, saveSetting), so it must be loaded after it.

const LANGUAGES = ['nb', 'en'];

const TEXTS = {
    en: {
        'menu.label': 'Menu',
        'menu.appearance': 'Appearance',
        'menu.light': 'Light',
        'menu.dark': 'Dark',
        'menu.language': 'Language',
        'menu.install': 'Add to home screen',
        'menu.installIos': 'In Safari, tap Share, then Add to Home Screen.',
        'menu.installAndroid': 'In Chrome, tap the menu (⋮), then Add to Home screen or Install app.',

        // Shared
        'footer.rights': 'All rights reserved.',

        // Start page
        'start.heading': 'Select game setup for your padel match',
        'resume.title': 'Tournament in progress',
        'resume.startNew': 'Start new',
        'resume.continue': 'Continue',
        'setup.title': 'Game setup',
        'setup.gameType': 'Type of game',
        'setup.points': 'Number of points',
        'setup.courtType': 'Type of court(s)',
        'setup.courts': 'Number of court(s)',
        'players.title': 'Players',
        'players.clear': 'Clear list',
        'players.addLabel': 'Add player:',
        'players.placeholder': 'Player name',
        'players.add': 'Add',
        'bench.title': 'Starting on the bench',
        'bench.random': 'Random',
        'bench.choose': 'Choose',
        'start.button': 'Start',

        // Game page
        'game.pageTitle': 'Game',
        'game.heading': 'Keep track of the match score',
        'game.info': 'Info',
        'game.leaderboard': 'Leaderboard',
        'game.close': 'Close',
        'game.court1': 'Court 1',
        'game.court2': 'Court 2',
        'game.scoreT1C1': 'Score team 1, court 1',
        'game.scoreT2C1': 'Score team 2, court 1',
        'game.scoreT1C2': 'Score team 1, court 2',
        'game.scoreT2C2': 'Score team 2, court 2',
        'game.back': 'Back',
        'game.next': 'Next match',
        'game.matchTitle': 'Match {n}',
        'game.roundInfo': 'Round {round} \u00b7 match {game} of {total}',
        'game.sittingOut': 'Sitting out:',
        'game.maxScore': 'Max score is {points}. Please enter a valid score.',
        'game.finalScore': 'Please enter the final score. The scores must add up to {points}.',
        'game.confirmInvalid': "The saved tournament can't be continued. Start a new one?",
        'info.type': 'Type:',
        'info.courtType': 'Type of court(s):',
        'info.players': 'No. of players:',
        'info.round': 'Round:',
        'info.matchInRound': 'Match in round:',
        'info.noRounds': 'No. of rounds:',

        // Leaderboard
        'lb.simple': 'Simple',
        'lb.extended': 'Extended',
        'lb.player': 'Player',
        'lb.score': 'Score',
        'lb.avg': 'Avg.',
        'lb.games': 'G',
        'lb.wins': 'W',
        'lb.losses': 'L',

        // Start page, generated in script.js
        'players.countOne': '{n} player ({min}\u2013{max})',
        'players.countMany': '{n} players ({min}\u2013{max})',
        'players.remove': 'Remove {name}',
        'players.duplicate': 'This name is already added. Please use a different name.',
        'players.confirmClear': 'Clear the player list and start blank?',
        'bench.hintNone': 'Tap the players who sit out the first match (up to {max}).',
        'bench.hintSome': '{n} of {max} chosen. The rest are drawn at random.',
        'bench.hintFull': '{n} of {max} chosen.',
        'bench.tag': 'Bench',
        'start.oneCourt': 'one court',
        'start.twoCourts': 'two courts',
        'start.playerRange': 'A {type} game with {courts}<br>needs {min} to {max} players.',
        'resume.info': 'You have a tournament in progress (match {match}, {players} players). Your results are saved.',
        'resume.confirmNew': 'Start a new tournament? The current tournament will be deleted.'
    },
    nb: {
        'menu.label': 'Meny',
        'menu.appearance': 'Utseende',
        'menu.light': 'Lys',
        'menu.dark': 'Mørk',
        'menu.language': 'Språk',
        'menu.install': 'Legg til på hjemskjerm',
        'menu.installIos': 'I Safari: trykk Del, deretter Legg til på Hjem-skjerm.',
        'menu.installAndroid': 'I Chrome: trykk menyen (⋮), deretter Legg til på startskjermen eller Installer app.',

        // Shared
        'footer.rights': 'Alle rettigheter forbeholdt.',

        // Start page
        'start.heading': 'Velg oppsett for padelkampen',
        'resume.title': 'Turnering pågår',
        'resume.startNew': 'Start ny',
        'resume.continue': 'Fortsett',
        'setup.title': 'Oppsett',
        'setup.gameType': 'Spilltype',
        'setup.points': 'Antall poeng',
        'setup.courtType': 'Banetype',
        'setup.courts': 'Antall baner',
        'players.title': 'Spillere',
        'players.clear': 'Tøm listen',
        'players.addLabel': 'Legg til spiller:',
        'players.placeholder': 'Spillernavn',
        'players.add': 'Legg til',
        'bench.title': 'Starter på benken',
        'bench.random': 'Tilfeldig',
        'bench.choose': 'Velg selv',
        'start.button': 'Start',

        // Game page
        'game.pageTitle': 'Kamp',
        'game.heading': 'Hold oversikt over stillingen',
        'game.info': 'Info',
        'game.leaderboard': 'Resultatliste',
        'game.close': 'Lukk',
        'game.court1': 'Bane 1',
        'game.court2': 'Bane 2',
        'game.scoreT1C1': 'Poeng lag 1, bane 1',
        'game.scoreT2C1': 'Poeng lag 2, bane 1',
        'game.scoreT1C2': 'Poeng lag 1, bane 2',
        'game.scoreT2C2': 'Poeng lag 2, bane 2',
        'game.back': 'Tilbake',
        'game.next': 'Neste kamp',
        'game.matchTitle': 'Kamp {n}',
        'game.roundInfo': 'Runde {round} \u00b7 kamp {game} av {total}',
        'game.sittingOut': 'Sitter over:',
        'game.maxScore': 'Maks poeng er {points}. Skriv inn en gyldig poengsum.',
        'game.finalScore': 'Skriv inn sluttresultatet. Poengene må til sammen bli {points}.',
        'game.confirmInvalid': 'Den lagrede turneringen kan ikke fortsettes. Starte en ny?',
        'info.type': 'Spilltype:',
        'info.courtType': 'Banetype:',
        'info.players': 'Antall spillere:',
        'info.round': 'Runde:',
        'info.matchInRound': 'Kamp i runden:',
        'info.noRounds': 'Antall runder:',

        // Leaderboard
        'lb.simple': 'Enkel',
        'lb.extended': 'Utvidet',
        'lb.player': 'Spiller',
        'lb.score': 'Poeng',
        'lb.avg': 'Snitt',
        'lb.games': 'K',
        'lb.wins': 'S',
        'lb.losses': 'T',

        // Start page, generated in script.js
        'players.countOne': '{n} spiller ({min}\u2013{max})',
        'players.countMany': '{n} spillere ({min}\u2013{max})',
        'players.remove': 'Fjern {name}',
        'players.duplicate': 'Dette navnet er allerede lagt til. Bruk et annet navn.',
        'players.confirmClear': 'Tømme spillerlisten og starte på nytt?',
        'bench.hintNone': 'Trykk på spillerne som sitter over i første kamp (opptil {max}).',
        'bench.hintSome': '{n} av {max} valgt. Resten trekkes tilfeldig.',
        'bench.hintFull': '{n} av {max} valgt.',
        'bench.tag': 'Benk',
        'start.oneCourt': 'én bane',
        'start.twoCourts': 'to baner',
        'start.playerRange': 'Et {type}-spill på {courts}<br>trenger {min} til {max} spillere.',
        'resume.info': 'Du har en turnering i gang (kamp {match}, {players} spillere). Resultatene er lagret.',
        'resume.confirmNew': 'Starte en ny turnering? Den pågående turneringen blir slettet.'
    }
};

function detectLanguage() {
    // First visit: Norwegian (nb, nn, no) on a Norwegian phone, English otherwise
    const preferred = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    return /^(nb|nn|no)\b/i.test(preferred) ? 'nb' : 'en';
}

function currentLanguage() {
    const saved = loadSettings().language;
    return LANGUAGES.includes(saved) ? saved : detectLanguage();
}

function t(key, params) {
    // Text for key in the current language; {name} is replaced with params.name
    const text = TEXTS[currentLanguage()][key];
    if (text === undefined) {
        console.error('Missing text for key:', key);
        return key;
    }
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match));
}

function applyTranslations(root = document) {
    // Fills elements marked with data-i18n (text), data-i18n-placeholder and data-i18n-aria-label
    root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    root.querySelectorAll('[data-i18n-aria-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)); });
}

function setLanguage(lang) {
    saveSetting('language', lang);
    document.documentElement.lang = lang;
    applyTranslations();
    // Pages redraw their generated text when this fires
    document.dispatchEvent(new CustomEvent('padelscore:languagechange', { detail: { language: lang } }));
}

function setupLanguageMenu() {
    const current = currentLanguage();
    document.querySelectorAll('input[name="language"]').forEach(input => {
        input.checked = input.value === current;
        input.addEventListener('change', () => setLanguage(input.value));
    });
}

// Runs in <head>, so the page has the right lang from the start
document.documentElement.lang = currentLanguage();

document.addEventListener('DOMContentLoaded', () => {
    applyTranslations();
    setupLanguageMenu();
});
