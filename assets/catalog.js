/* Academic records and projects: local data, accessible filters, no dependencies. */
(() => {
  'use strict';
  let dispose = () => {};

  function init() {
    dispose();
    dispose = () => {};
    const recordRoot = document.getElementById('academic-catalog');
    const projectRoot = document.getElementById('projects-catalog');
    if (!recordRoot && !projectRoot) return;
  
    const copy = {
      en: {
        year: 'Year', type: 'Category', search: 'Search records', searchPlaceholder: 'Title, author, venue, DOI…',
        allYears: 'All years', allTypes: 'All categories', reset: 'Reset filters', more: 'Show 20 more', all: 'Show all results',
        recordCount: n => `${n} records`, showing: (shown, total) => `Showing ${shown} of ${total} matching records`,
        noRecords: 'No records match these filters.', source: 'Source', patent: 'Patent No.', notes: 'Note', unknownYear: 'Date not specified',
        awardees: 'Awardees', organizer: 'Organizer / awarding body', institution: 'Institution', program_number: 'Software registration No.',
        sourceHint: 'Sources: the official laboratory profile and the January 2023 CV.',
        recordTypes: { journal_international: 'SCI / SCIE journals', journal_international_non_sci: 'Other international journals', journal_domestic: 'Domestic journals', conference_international: 'International conferences', conference_domestic: 'Domestic conferences', patent: 'Patents', award: 'Awards', technology_transfer: 'Technology transfer', software: 'Software registrations', other: 'Other' },
        status: 'Status', allProjects: 'All projects', active: 'Active', completed: 'Completed', unspecified: 'End date not provided',
        projectSearch: 'Search projects', projectSearchPlaceholder: 'Project title, funder, organization…', projectCount: n => `${n} projects`,
        projectShowing: (shown, total) => `${shown} of ${total} projects`, noProjects: 'No projects match these filters.',
        program: 'Program', ministry: 'Ministry / agency', funder: 'Funding agency', lead_organization: 'Lead organization', pi: 'Principal investigator', role: 'Role',
        profile: 'Official project details', present: 'Present'
      },
      ko: {
        year: '연도', type: '유형', search: '실적 검색', searchPlaceholder: '제목, 저자, 학술지, DOI 등',
        allYears: '전체 연도', allTypes: '전체 유형', reset: '필터 초기화', more: '20건 더 보기', all: '검색 결과 모두 보기',
        recordCount: n => `전체 ${n}건`, showing: (shown, total) => `검색 결과 ${total}건 중 ${shown}건 표시`,
        noRecords: '조건에 맞는 실적이 없습니다.', source: '원문 출처', patent: '특허번호', notes: '비고', unknownYear: '날짜 미기재',
        awardees: '수상자', organizer: '주최·수여기관', institution: '기관', program_number: '프로그램 등록번호',
        sourceHint: '출처: 연구실 공식 프로필 및 2023년 1월 CV.',
        recordTypes: { journal_international: 'SCI·SCIE 학술지', journal_international_non_sci: '기타 국제학술지', journal_domestic: '국내학술지', conference_international: '국제학술대회', conference_domestic: '국내학술대회', patent: '특허', award: '수상', technology_transfer: '기술이전', software: '프로그램 등록', other: '기타' },
        status: '진행 상태', allProjects: '전체 과제', active: '진행', completed: '종료', unspecified: '종료일 미기재',
        projectSearch: '과제 검색', projectSearchPlaceholder: '과제명, 지원기관, 주관기관 등', projectCount: n => `전체 ${n}개 과제`,
        projectShowing: (shown, total) => `전체 ${total}개 중 ${shown}개 과제 표시`, noProjects: '조건에 맞는 과제가 없습니다.',
        program: '사업명', ministry: '부처·기관', funder: '지원기관', lead_organization: '주관기관', pi: '연구책임자', role: '참여 역할',
        profile: '공식 과제 정보', present: '현재'
      }
    };
    const language = () => document.documentElement.lang === 'ko' ? 'ko' : 'en';
    const t = () => copy[language()];
    const array = value => Array.isArray(value) ? value : [];
    const text = value => value == null ? '' : Array.isArray(value) ? value.map(item => item && typeof item === 'object' ? item.name || item.title || item.value || '' : item).filter(Boolean).join(', ') : String(value);
    const normalize = value => text(value).normalize('NFKC').toLocaleLowerCase();
    const yearOf = record => Number(record.year) || Number((text(record.date).match(/(?:19|20)\d{2}/) || [])[0]) || 0;
    const knownTypes = Object.keys(copy.en.recordTypes);
    const typeOf = record => knownTypes.includes(record.type) ? record.type : 'other';
    const allowedTypes = recordRoot && recordRoot.hasAttribute('data-record-types')
      ? recordRoot.getAttribute('data-record-types').split(/[\s,]+/).filter(type => knownTypes.includes(type))
      : knownTypes;
    const records = array(window.ACADEMIC_RECORDS).map((record, index) => ({ ...record, _index: index, _year: yearOf(record), _type: typeOf(record) }))
      .filter(record => allowedTypes.includes(record._type))
      .filter(record => !record._year || record._year >= 2012 && record._year <= 2026)
      .sort((a, b) => b._year - a._year || text(b.date).localeCompare(text(a.date)) || a._index - b._index);
    const projects = array(window.RESEARCH_PROJECTS).map((project, index) => ({ ...project, _index: index }))
      .sort((a, b) => text(b.start).localeCompare(text(a.start)) || a._index - b._index);
    const parameters = new URLSearchParams(window.PREVIEW_QUERY != null ? window.PREVIEW_QUERY : window.location.search);
    const requestedType = parameters.get('type') || '';
    const state = { year: '', type: allowedTypes.includes(requestedType) ? requestedType : '', query: '', visible: 20, status: '', projectQuery: '' };
    const elements = {};
    const listeners = [];
    function listen(target, eventName, handler) {
      target.addEventListener(eventName, handler);
      listeners.push(() => target.removeEventListener(eventName, handler));
    }
    function clearListeners() { listeners.splice(0).forEach(remove => remove()); }
  
    function node(tag, className, value) {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (value !== undefined) element.textContent = text(value);
      return element;
    }
    function safeUrl(value) {
      try {
        const url = new URL(text(value), window.location.href);
        return /^https?:$/.test(url.protocol) ? url.href : '';
      } catch (_) { return ''; }
    }
    function link(value, label, className) {
      const href = safeUrl(value);
      if (!href) return node('span', className, label);
      const element = node('a', className, label);
      element.href = href;
      element.target = '_blank';
      element.rel = 'noopener noreferrer';
      return element;
    }
    function field(label, control) {
      const wrapper = node('div', 'catalog-field');
      const title = node('label', '', label);
      title.htmlFor = control.id;
      wrapper.append(title, control);
      return wrapper;
    }
    function select(id, options, selected) {
      const control = node('select'); control.id = id;
      options.forEach(([value, label]) => {
        const option = node('option', '', label); option.value = value; control.append(option);
      });
      control.value = selected;
      return control;
    }
    function search(id, value, placeholder) {
      const control = node('input');
      control.id = id; control.type = 'search'; control.value = value; control.placeholder = placeholder;
      control.autocomplete = 'off';
      return control;
    }
    function matches(query, values) {
      const tokens = normalize(query).trim().split(/\s+/).filter(Boolean);
      const haystack = normalize(values);
      return tokens.every(token => haystack.includes(token));
    }
    function appendHighlightedName(element, authors) {
      // Keep every name and separator in source order; only add emphasis in place.
      const value = text(authors);
      const expression = /Deuk[\s-]?Hun\s+Kim|김\s*득\s*훈/gi;
      let match, offset = 0;
      while ((match = expression.exec(value))) {
        element.append(document.createTextNode(value.slice(offset, match.index)), node('strong', '', match[0]));
        offset = match.index + match[0].length;
      }
      element.append(document.createTextNode(value.slice(offset)));
      return element;
    }
    function authorLine(authors) {
      return appendHighlightedName(node('p', 'catalog-authors'), authors);
    }
    function venueLine(record) {
      const parts = [text(record.venue)];
      if (record.volume) parts.push(text(record.volume) + (record.issue ? `(${text(record.issue)})` : ''));
      else if (record.issue) parts.push(text(record.issue));
      if (record.pages) parts.push(text(record.pages));
      if (record.location) parts.push(text(record.location));
      return parts.filter(Boolean).join(' · ');
    }
    function extraDetails(record) {
      const rows = [];
      ['awardees', 'organizer', 'institution', 'program_number'].forEach(key => {
        if (key === 'awardees' && text(record[key]) === text(record.authors)) return;
        if (text(record[key])) rows.push({ label: t()[key], value: text(record[key]) });
      });
      [record.details, record.metadata].forEach(source => {
        if (Array.isArray(source)) {
          source.forEach(item => {
            if (!item || typeof item !== 'object') return;
            const label = language() === 'ko' ? item.label_ko || item.label || item.label_en : item.label_en || item.label || item.label_ko;
            if (text(item.value)) rows.push({ label: text(label), value: text(item.value) });
          });
        } else if (source && typeof source === 'object') {
          Object.entries(source).forEach(([label, value]) => { if (text(value)) rows.push({ label, value: text(value) }); });
        }
      });
      return rows.filter((row, index) => rows.findIndex(other => normalize(other.label) === normalize(row.label) && normalize(other.value) === normalize(row.value)) === index);
    }
    function recordSearchText(record) {
      return [record.title, record.title_en, record.title_ko, record.authors, record.venue, record.doi, record.patent_number, record.date, record.notes, record.source_label, ...extraDetails(record).map(row => `${row.label} ${row.value}`)].map(text).join(' ');
    }
    function recordCard(record) {
      const item = node('article', 'catalog-record');
      const meta = node('div', 'catalog-record-meta');
      meta.append(node('span', 'catalog-badge', t().recordTypes[record._type]));
      if (record.date) meta.append(node('span', 'catalog-date', record.date));
      const heading = node('h4', 'catalog-record-title');
      const doi = text(record.doi).replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').trim();
      const destination = doi ? `https://doi.org/${doi}` : record.url;
      heading.append(destination ? link(destination, record.title) : document.createTextNode(text(record.title)));
      item.append(meta, heading);
      if (text(record.authors)) item.append(authorLine(record.authors));
      const venue = venueLine(record); if (venue) item.append(node('p', 'catalog-venue', venue));
      if (record.patent_number) item.append(node('p', 'catalog-venue', `${t().patent}: ${text(record.patent_number)}`));
      const rows = extraDetails(record);
      if (rows.length) {
        const details = node('dl', 'catalog-record-details');
        rows.forEach(row => details.append(node('dt', '', row.label), appendHighlightedName(node('dd'), row.value)));
        item.append(details);
      }
      const note = language() === 'ko' ? record.notes_ko || record.notes : record.notes_en || record.notes;
      if (note) item.append(node('p', 'catalog-record-note', note));
      const links = node('div', 'catalog-record-links');
      if (doi) links.append(link(`https://doi.org/${doi}`, `DOI: ${doi}`));
      if (record.source_url && safeUrl(record.source_url)) links.append(link(record.source_url, t().source));
      else if (record.source_label) links.append(node('span', '', record.source_label));
      if (links.childElementCount) item.append(links);
      return item;
    }
    function renderRecords() {
      if (!elements.recordList) return;
      const filtered = records.filter(record => (!state.year || String(record._year) === state.year) && (!state.type || record._type === state.type) && matches(state.query, recordSearchText(record)));
      const shown = filtered.slice(0, state.visible);
      const fragment = document.createDocumentFragment();
      let group, previous;
      shown.forEach(record => {
        if (previous !== record._year) {
          group = node('div', 'catalog-year-group');
          group.append(node('h3', 'catalog-year-heading', record._year || t().unknownYear));
          fragment.append(group); previous = record._year;
        }
        group.append(recordCard(record));
      });
      if (!shown.length) fragment.append(node('p', 'catalog-empty', t().noRecords));
      elements.recordList.replaceChildren(fragment);
      elements.recordStatus.textContent = t().showing(shown.length, filtered.length);
      elements.more.hidden = shown.length >= filtered.length;
      elements.all.hidden = shown.length >= filtered.length;
      elements.more.textContent = t().more;
      elements.all.textContent = t().all;
      elements.more.disabled = !filtered.length;
    }
    function buildRecords() {
      if (!recordRoot) return;
      recordRoot.replaceChildren(); recordRoot.classList.add('catalog');
      const summary = node('div', 'catalog-summary');
      summary.append(node('span', 'catalog-range', '2012–2026'), node('span', 'catalog-total', t().recordCount(records.length)));
      recordRoot.append(summary);
      const controls = node('div', 'catalog-controls');
      const years = [...new Set(records.map(record => record._year))].sort((a, b) => b - a);
      const types = knownTypes.filter(type => records.some(record => record._type === type));
      const year = select('catalog-year', [['', t().allYears], ...years.map(value => [String(value), value || t().unknownYear])], state.year);
      const type = select('catalog-type', [['', t().allTypes], ...types.map(value => [value, t().recordTypes[value]])], state.type);
      const query = search('catalog-search', state.query, t().searchPlaceholder);
      controls.append(field(t().search, query), field(t().year, year), field(t().type, type));
      const statusRow = node('div', 'catalog-status-row');
      elements.recordStatus = node('p', 'catalog-status');
      elements.recordStatus.setAttribute('role', 'status'); elements.recordStatus.setAttribute('aria-live', 'polite'); elements.recordStatus.setAttribute('aria-atomic', 'true');
      const reset = node('button', 'catalog-reset', t().reset); reset.type = 'button';
      listen(reset, 'click', () => { state.year = ''; state.type = ''; state.query = ''; state.visible = 20; year.value = ''; type.value = ''; query.value = ''; renderRecords(); query.focus(); });
      statusRow.append(elements.recordStatus, reset);
      elements.recordList = node('div', 'catalog-record-list'); elements.recordList.id = 'catalog-results';
      const footer = node('div', 'catalog-footer');
      elements.more = node('button', 'catalog-more'); elements.more.type = 'button'; elements.more.setAttribute('aria-controls', 'catalog-results');
      elements.all = node('button', 'catalog-all'); elements.all.type = 'button'; elements.all.setAttribute('aria-controls', 'catalog-results');
      listen(elements.more, 'click', () => { state.visible += 20; renderRecords(); });
      listen(elements.all, 'click', () => { state.visible = records.length; renderRecords(); });
      footer.append(elements.more, elements.all);
      const source = node('p', 'catalog-source-note', t().sourceHint);
      recordRoot.append(controls, statusRow, elements.recordList, footer, source);
      listen(year, 'change', () => { state.year = year.value; state.visible = 20; renderRecords(); });
      listen(type, 'change', () => { state.type = type.value; state.visible = 20; renderRecords(); });
      listen(query, 'input', () => { state.query = query.value; state.visible = 20; renderRecords(); });
      renderRecords();
    }
    function statusOf(project) {
      const value = normalize(project.status);
      if (/^(active|ongoing|in progress|진행)$/.test(value)) return 'active';
      if (/^(completed?|closed|종료|완료)$/.test(value)) return 'completed';
      return 'unspecified';
    }
    function projectCard(project) {
      const card = node('article', 'catalog-project');
      const status = statusOf(project), meta = node('div', 'catalog-project-top');
      meta.append(node('span', `catalog-badge catalog-project-status status-${status}`, t()[status]));
      const dates = [text(project.start), text(project.end)].filter(Boolean).join(' — ');
      if (dates) meta.append(node('span', 'catalog-date', dates));
      const heading = node('h3', 'catalog-project-title');
      const title = language() === 'ko' ? project.title_ko || project.title_en : project.title_en || project.title_ko;
      heading.append(project.source_url ? link(project.source_url, title) : document.createTextNode(text(title)));
      card.append(meta, heading);
      const alternate = language() === 'en' ? project.title_ko : project.title_en;
      if (alternate && alternate !== title) card.append(node('p', 'catalog-project-alternate', alternate));
      const details = node('dl', 'catalog-project-details');
      ['program', 'ministry', 'funder', 'lead_organization', 'pi'].forEach(key => {
        if (project[key]) details.append(node('dt', '', t()[key]), node('dd', '', project[key]));
      });
      const role = language() === 'ko' ? project.role_ko || project.role_en : project.role_en || project.role_ko;
      if (role) details.append(node('dt', '', t().role), node('dd', 'catalog-project-role', role));
      if (details.childElementCount) card.append(details);
      const note = language() === 'ko' ? project.notes_ko || project.notes : project.notes_en || project.notes;
      if (note) card.append(node('p', 'catalog-record-note', note));
      if (project.source_url) card.append(link(project.source_url, `${t().profile} ↗`, 'catalog-project-source'));
      else if (project.source_label) card.append(node('p', 'catalog-record-note', project.source_label));
      return card;
    }
    function renderProjects() {
      if (!elements.projectList) return;
      const filtered = projects.filter(project => (!state.status || statusOf(project) === state.status) && matches(state.projectQuery, [project.title_ko, project.title_en, project.program, project.ministry, project.funder, project.lead_organization, project.pi, project.role_ko, project.role_en, project.start, project.end].map(text).join(' ')));
      const fragment = document.createDocumentFragment();
      filtered.forEach(project => fragment.append(projectCard(project)));
      if (!filtered.length) fragment.append(node('p', 'catalog-empty', t().noProjects));
      elements.projectList.replaceChildren(fragment);
      elements.projectStatus.textContent = t().projectShowing(filtered.length, projects.length);
    }
    function buildProjects() {
      if (!projectRoot) return;
      projectRoot.replaceChildren(); projectRoot.classList.add('catalog');
      const summary = node('div', 'catalog-summary'); summary.append(node('span', 'catalog-total', t().projectCount(projects.length)));
      const controls = node('div', 'catalog-controls catalog-project-controls');
      const statuses = ['active', 'completed', 'unspecified'].filter(value => projects.some(project => statusOf(project) === value));
      const status = select('project-status', [['', t().allProjects], ...statuses.map(value => [value, t()[value]])], state.status);
      const query = search('project-search', state.projectQuery, t().projectSearchPlaceholder);
      controls.append(field(t().projectSearch, query), field(t().status, status));
      elements.projectStatus = node('p', 'catalog-status'); elements.projectStatus.setAttribute('role', 'status'); elements.projectStatus.setAttribute('aria-live', 'polite');
      elements.projectList = node('div', 'catalog-project-list');
      projectRoot.append(summary, controls, elements.projectStatus, elements.projectList);
      listen(status, 'change', () => { state.status = status.value; renderProjects(); });
      listen(query, 'input', () => { state.projectQuery = query.value; renderProjects(); });
      renderProjects();
    }
    function build() { clearListeners(); buildRecords(); buildProjects(); }
    build();
    const observer = new MutationObserver(mutations => {
      if (mutations.some(mutation => mutation.attributeName === 'lang')) build();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    const beforePrint = () => { state.visible = records.length; renderRecords(); };
    window.addEventListener('beforeprint', beforePrint);
    dispose = () => {
      observer.disconnect();
      clearListeners();
      window.removeEventListener('beforeprint', beforePrint);
    };
  }

  window.FacultyCatalog = { init, destroy: () => { dispose(); dispose = () => {}; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
