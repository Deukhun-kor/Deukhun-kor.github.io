/* Shared page enhancements; init() is safe after a preview route replaces the DOM. */
(() => {
  'use strict';

  const storageKey = 'faculty-site-language';
  const pageGroups = {
    home: 'home', about: 'about', research: 'research', projects: 'research',
    publications: 'publications', ip: 'publications', teaching: 'activities',
    awards: 'activities', contact: 'contact'
  };
  const pageLabels = {
    home: 'pageHome', about: 'pageAbout', research: 'pageResearch', projects: 'pageProjects',
    publications: 'pagePublications', ip: 'pageIP', teaching: 'pageTeaching',
    awards: 'pageAwards', contact: 'pageContact'
  };
  let language = 'en';
  let dispose = () => {};
  let updateMenuLabel = () => {};

  function storedLanguage() {
    try { return window.localStorage.getItem(storageKey) === 'ko' ? 'ko' : 'en'; }
    catch (_) { return document.documentElement.lang === 'ko' ? 'ko' : 'en'; }
  }

  function pageContext() {
    const main = document.querySelector('main[data-page]');
    const page = (main && main.dataset.page) || (document.body && document.body.dataset.page) || 'home';
    const group = (main && main.dataset.menuGroup) || (document.body && document.body.dataset.menuGroup) || pageGroups[page] || page;
    return { page, group };
  }

  function strings() {
    const dictionary = window.SITE_I18N || {};
    return dictionary[language] || dictionary.en || {};
  }

  function setLanguage(nextLanguage) {
    language = nextLanguage === 'ko' ? 'ko' : 'en';
    if (document.documentElement.lang !== language) document.documentElement.lang = language;
    const labels = strings();
    document.querySelectorAll('[data-i18n], [data-en][data-ko]').forEach(element => {
      const explicit = element.hasAttribute('data-en') && element.hasAttribute('data-ko');
      const value = explicit ? element.getAttribute(`data-${language}`) : labels[element.dataset.i18n];
      if (value !== undefined && value !== null) element.textContent = value;
    });
    document.querySelectorAll('.hero-heading').forEach(heading => { heading.style.whiteSpace = 'pre-line'; });
    document.querySelectorAll('.language-label').forEach(label => { label.textContent = language === 'en' ? '\ud55c\uad6d\uc5b4' : 'English'; });
    document.querySelectorAll('.language-toggle').forEach(button => {
      button.hidden = false;
      button.setAttribute('aria-label', language === 'en' ? '\ud55c\uad6d\uc5b4\ub85c \ubcf4\uae30' : 'View in English');
    });
    const accessibleLabels = [
      ['.profile', 'Profile', '\ud504\ub85c\ud544'],
      ['.primary-navigation', 'Main navigation', '\uc8fc \uba54\ub274'],
      ['#site-menu', 'All pages', '\uc804\uccb4 \ud398\uc774\uc9c0'],
      ['.interest-strip', 'Research interests', '\uc8fc\uc694 \uc5f0\uad6c \ubd84\uc57c']
    ];
    accessibleLabels.forEach(([selector, english, korean]) => {
      document.querySelectorAll(selector).forEach(element => element.setAttribute('aria-label', language === 'en' ? english : korean));
    });
    const { page } = pageContext();
    const name = labels.name || 'Deuk-Hun Kim';
    const title = labels[pageLabels[page]];
    document.title = page === 'home' || !title ? `${name} | ${labels.brandSubtitle || 'Cyber Security Research'}` : `${title} | ${name}`;
    updateMenuLabel();
    try { window.localStorage.setItem(storageKey, language); } catch (_) { /* Optional browser storage. */ }
    return language;
  }

  function highlightNavigation() {
    const { page, group } = pageContext();
    const matches = value => String(value || '').split(/[\s,]+/).some(token => token === page || token === group);
    document.querySelectorAll('[data-nav]').forEach(element => {
      const active = matches(element.dataset.nav);
      element.classList.toggle('is-active', active);
      if (active) element.setAttribute('aria-current', 'page');
      else element.removeAttribute('aria-current');
    });
    document.querySelectorAll('#site-menu [data-menu-group]').forEach(element => {
      const active = matches(element.dataset.menuGroup);
      element.classList.toggle('is-active', active);
      if (element.matches('a')) {
        if (active) element.setAttribute('aria-current', 'page');
        else element.removeAttribute('aria-current');
      }
    });
    document.querySelectorAll('#site-menu a[data-page]').forEach(element => {
      if (element.dataset.page === page) element.setAttribute('aria-current', 'page');
      else element.removeAttribute('aria-current');
    });
  }

  function init() {
    dispose();
    const listeners = [];
    const listen = (target, type, handler) => {
      if (!target) return;
      target.addEventListener(type, handler);
      listeners.push(() => target.removeEventListener(type, handler));
    };
    document.documentElement.classList.add('js');
    const menuButton = document.querySelector('.menu-toggle');
    const controlledId = menuButton && menuButton.getAttribute('aria-controls');
    const menu = document.getElementById(controlledId || 'site-menu');
    updateMenuLabel = () => {
      if (!menuButton) return;
      const open = menu && !menu.hidden;
      const labels = strings();
      menuButton.setAttribute('aria-label', labels[open ? 'closeMenu' : 'openMenu'] || (open ? 'Close menu' : 'Open menu'));
    };
    const setMenu = (open, restoreFocus = false) => {
      if (!menuButton || !menu) return;
      menu.hidden = !open;
      menu.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      updateMenuLabel();
      if (restoreFocus) menuButton.focus();
    };
    if (menuButton && menu) {
      setMenu(false);
      listen(menuButton, 'click', () => setMenu(menu.hidden));
      listen(menu, 'click', event => {
        if (event.target.closest && event.target.closest('a')) setMenu(false);
      });
      listen(document, 'keydown', event => {
        if (event.key === 'Escape' && !menu.hidden) setMenu(false, true);
      });
      listen(document, 'click', event => {
        if (!menu.hidden && !menu.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
      });
    }
    document.querySelectorAll('.language-toggle').forEach(button => {
      listen(button, 'click', () => setLanguage(language === 'en' ? 'ko' : 'en'));
    });
    setLanguage(storedLanguage());
    highlightNavigation();
    document.querySelectorAll('[data-current-year], #current-year').forEach(element => { element.textContent = String(new Date().getFullYear()); });
    dispose = () => {
      listeners.splice(0).forEach(remove => remove());
      updateMenuLabel = () => {};
    };
    return window.FacultySite;
  }

  window.FacultySite = { init, setLanguage, getLanguage: () => language, destroy: () => { dispose(); dispose = () => {}; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
