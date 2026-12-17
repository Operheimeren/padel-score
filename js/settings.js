// App settings (theme, later language), stored separately from the tournament

const SETTINGS_KEY = 'padelscore.settings';

function loadSettings() {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return {};
    try {
        const settings = JSON.parse(raw);
        return settings && typeof settings === 'object' ? settings : {};
    } catch (e) {
        console.error('Stored settings could not be parsed:', e);
        return {};
    }
}

function saveSetting(key, value) {
    const settings = loadSettings();
    settings[key] = value;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function applyTheme(theme) {
    // Light is the default; the phone's own setting is not followed
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
}

// Runs in <head>, before the page is drawn, so there is no flash of the wrong theme
applyTheme(loadSettings().theme);

function setupMenu() {
    // Menu button in the header, with the theme switch
    const button = document.getElementById('menuButton');
    const panel = document.getElementById('appMenu');
    if (!button || !panel) return;

    const setOpen = open => {
        panel.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
    };
    button.addEventListener('click', event => {
        event.stopPropagation();
        setOpen(panel.hidden);
    });
    // Close when tapping outside the menu or pressing Escape
    document.addEventListener('click', event => {
        if (!panel.hidden && !panel.contains(event.target)) setOpen(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') setOpen(false);
    });

    // "Add to home screen" help is not needed when already running from the home screen
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const installHelp = document.getElementById('installHelp');
    if (installHelp && standalone) installHelp.remove();

    const current = document.documentElement.dataset.theme;
    panel.querySelectorAll('input[name="theme"]').forEach(input => {
        input.checked = input.value === current;
        input.addEventListener('change', () => {
            applyTheme(input.value);
            saveSetting('theme', input.value);
        });
    });
}

function showCurrentYear() {
    // Footer year
    document.querySelectorAll('.current-year').forEach(el => { el.textContent = new Date().getFullYear(); });
}

document.addEventListener('DOMContentLoaded', () => {
    setupMenu();
    showCurrentYear();
});

// Register the service worker for offline support (see sw.js)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch((e) => console.error('Service worker registration failed:', e));
    });
}
