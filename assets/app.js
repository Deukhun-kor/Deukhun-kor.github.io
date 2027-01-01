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
    const header = document.querySelector('.site-header');
    const navLinks = Array.from(document.querySelectorAll('.primary-nav a[data-nav]'));
    const desktop = window.matchMedia ? window.matchMedia('(min-width: 901px)') : null;
    const hoverPointer = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;
    const isDesktop = () => Boolean(desktop && desktop.matches);
    const canHover = () => isDesktop() && Boolean(hoverPointer && hoverPointer.matches);
    let closeTimer = null;
    let activeTrigger = null;
    let openingMethod = null;
    let pointerInput = false;
    let suppressFocusOpen = false;
    const cancelClose = () => {
      if (closeTimer !== null) window.clearTimeout(closeTimer);
      closeTimer = null;
    };
    updateMenuLabel = () => {
      if (!menuButton) return;
      const open = menu && !menu.hidden;
      const labels = strings();
      menuButton.setAttribute('aria-label', labels[open ? 'closeMenu' : 'openMenu'] || (open ? 'Close menu' : 'Open menu'));
    };
    const menuColumns = menu ? Array.from(menu.querySelectorAll('.menu-column[data-menu-group]')) : [];
    const columnFor = trigger => {
      const groups = String(trigger.dataset.nav || '').split(/[\s,]+/);
      return menuColumns.find(column => String(column.dataset.menuGroup || '').split(/[\s,]+/).some(group => groups.includes(group)));
    };
    const setMenu = (open, { trigger = null, method = 'button', restoreFocus = false } = {}) => {
      if (!menuButton || !menu) return;
      cancelClose();
      const returnTarget = activeTrigger || menuButton;
      activeTrigger = open ? trigger : null;
      openingMethod = open ? method : null;
      menu.hidden = !open;
      menu.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      navLinks.forEach(link => link.setAttribute('aria-expanded', String(open && link === activeTrigger)));
      if (open && trigger) {
        const selected = columnFor(trigger);
        menuColumns.forEach(column => column.classList.toggle('is-active', column === selected));
      } else highlightNavigation();
      updateMenuLabel();
      if (restoreFocus) {
        // Restoring Escape focus must not immediately reopen its disclosure.
        suppressFocusOpen = true;
        try { returnTarget.focus(); } finally { suppressFocusOpen = false; }
      }
    };
    if (menuButton && menu) {
      navLinks.forEach(link => {
        link.setAttribute('aria-haspopup', 'true');
        link.setAttribute('aria-controls', menu.id || controlledId || 'site-menu');
        listen(link, 'pointerenter', event => {
          if (canHover() && event.pointerType !== 'touch') setMenu(true, { trigger: link, method: 'pointer' });
        });
        listen(link, 'focus', () => {
          if (isDesktop() && !pointerInput && !suppressFocusOpen) setMenu(true, { trigger: link, method: 'keyboard' });
        });
        listen(link, 'keydown', event => {
          if (event.key !== 'ArrowDown' || !isDesktop()) return;
          event.preventDefault();
          pointerInput = false;
          setMenu(true, { trigger: link, method: 'keyboard' });
          const firstLink = (columnFor(link) || menu).querySelector('a');
          if (firstLink) firstLink.focus();
        });
        // The top-level anchors retain their ordinary navigation behavior.
        listen(link, 'click', () => setMenu(false));
      });
      setMenu(false);
      listen(menuButton, 'click', () => setMenu(menu.hidden));
      listen(menu, 'click', event => {
        if (event.target.closest && event.target.closest('a')) setMenu(false);
      });
      const withinMenu = target => menu.contains(target) || menuButton.contains(target) || navLinks.some(link => link.contains(target));
      listen(document, 'pointerdown', () => { pointerInput = true; });
      listen(document, 'keydown', event => {
        pointerInput = false;
        if (event.key === 'Escape' && !menu.hidden) {
          if (event.preventDefault) event.preventDefault();
          setMenu(false, { restoreFocus: true });
        }
      });
      listen(document, 'click', event => {
        if (!menu.hidden && !withinMenu(event.target)) setMenu(false);
      });
      listen(document, 'focusin', event => {
        if (!menu.hidden && !withinMenu(event.target)) setMenu(false);
        else if (!menu.hidden) cancelClose();
      });
      listen(header, 'pointerenter', cancelClose);
      listen(menu, 'pointerenter', cancelClose);
      listen(header, 'pointerleave', event => {
        if (menu.hidden || !canHover() || event.pointerType === 'touch') return;
        if (event.relatedTarget && header.contains(event.relatedTarget)) return;
        if (openingMethod === 'keyboard' && header.contains(document.activeElement)) return;
        cancelClose();
        closeTimer = window.setTimeout(() => setMenu(false), 180);
      });
      const modeChanged = () => {
        cancelClose();
        if (!menu.hidden && openingMethod !== 'button' && (!isDesktop() || (openingMethod === 'pointer' && !canHover()))) setMenu(false);
      };
      [desktop, hoverPointer].forEach(query => {
        if (query && query.addEventListener) listen(query, 'change', modeChanged);
        else if (query && query.addListener) {
          query.addListener(modeChanged);
          listeners.push(() => query.removeListener(modeChanged));
        }
      });
    }
    document.querySelectorAll('.language-toggle').forEach(button => {
      listen(button, 'click', () => setLanguage(language === 'en' ? 'ko' : 'en'));
    });
    setLanguage(storedLanguage());
    highlightNavigation();
    document.querySelectorAll('[data-current-year], #current-year').forEach(element => { element.textContent = String(new Date().getFullYear()); });
    dispose = () => {
      cancelClose();
      listeners.splice(0).forEach(remove => remove());
      updateMenuLabel = () => {};
    };
    return window.FacultySite;
  }

  window.FacultySite = { init, setLanguage, getLanguage: () => language, destroy: () => { dispose(); dispose = () => {}; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
