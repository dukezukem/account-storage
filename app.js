(() => {
  'use strict';

  const STORAGE_KEY = 'account-storage:v1';
  const LAYOUT_KEY = 'account-storage:layout';
  const BACKUP_VERSION = 1;
  const REGIONS_BY_COUNTRY = window.COUNTRY_REGIONS || {};
  const FIELDS = ['screenName', 'password', 'email', 'asq', 'asq2', 'asq3', 'dob', 'gender', 'firstName', 'lastName', 'address', 'country', 'state', 'zipCode', 'comment'];
  const SEARCH_FIELDS = ['screenName', 'firstName', 'lastName', 'email', 'address', 'state', 'country', 'zipCode', 'comment'];

  const TEXT = {
    idle: 'Auto-save is on',
    saving: 'Saving…',
    saved: 'Saved on this device',
    error: 'Not saved',
  };

  const GENDERS = ['Female', 'Male', 'Intersex', 'Non-binary', 'Other', 'Prefer not to say'];
  const SELECT_IDS = ['gender', 'country', 'state'];
  const LAYOUTS = ['split', 'wide', 'list-left'];

  const COUNTRIES = [
    'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda', 'Argentina',
    'Armenia', 'Australia', 'Austria', 'Azerbaijan', 'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados',
    'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina', 'Botswana',
    'Brazil', 'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cambodia', 'Cameroon',
    'Canada', 'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia', 'Comoros',
    'Congo (Republic of the Congo)', 'Costa Rica', "Côte d'Ivoire", 'Croatia', 'Cuba', 'Cyprus',
    'Czechia', 'Democratic Republic of the Congo', 'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic',
    'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea', 'Eritrea', 'Estonia', 'Eswatini', 'Ethiopia',
    'Fiji', 'Finland', 'France', 'Gabon', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Grenada',
    'Guatemala', 'Guinea', 'Guinea-Bissau', 'Guyana', 'Haiti', 'Honduras', 'Hungary', 'Iceland', 'India',
    'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan',
    'Kenya', 'Kiribati', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya',
    'Liechtenstein', 'Lithuania', 'Luxembourg', 'Madagascar', 'Malawi', 'Malaysia', 'Maldives', 'Mali',
    'Malta', 'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico', 'Micronesia', 'Moldova', 'Monaco',
    'Mongolia', 'Montenegro', 'Morocco', 'Mozambique', 'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Netherlands',
    'New Zealand', 'Nicaragua', 'Niger', 'Nigeria', 'North Korea', 'North Macedonia', 'Norway', 'Oman',
    'Pakistan', 'Palau', 'Palestine', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru', 'Philippines',
    'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia', 'Rwanda', 'Saint Kitts and Nevis', 'Saint Lucia',
    'Saint Vincent and the Grenadines', 'Samoa', 'San Marino', 'Sao Tome and Principe', 'Saudi Arabia',
    'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands',
    'Somalia', 'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname',
    'Sweden', 'Switzerland', 'Syria', 'Taiwan', 'Tajikistan', 'Tanzania', 'Thailand', 'Timor-Leste', 'Togo',
    'Tonga', 'Trinidad and Tobago', 'Tunisia', 'Turkey', 'Turkmenistan', 'Tuvalu', 'Uganda', 'Ukraine',
    'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Vanuatu',
    'Vatican City', 'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe',
  ];

  const ICONS = {
    notebook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M9 3.5v17M12.5 8.5h3.5M12.5 12h3.5M12.5 15.5h2"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 7h16M9.5 7V4.8h5V7M6.5 7l.8 12.2h9.4L17.5 7M10 11v4.8M14 11v4.8"/></svg>',
  };

  const narrowQuery = window.matchMedia('(max-width: 980px)');
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (id) => document.getElementById(id);

  let state = loadState();
  let searchQuery = '';
  let saveTimer = null;
  let toastTimer = null;
  let toastActionHandler = null;
  let storageErrorShown = false;
  let openSelectId = null;
  let isLocked = false;
  let editSnapshot = null;
  let folderOpen = true;
  let deleteLocked = true;
  let pendingDeleteId = null;
  let lastDeleteFocus = null;
  let elements = null;

  init();

  function init() {
    cacheElements();
    applyLayout(loadLayout(), false);
    populateSelects();
    bindEvents();
    isLocked = Boolean(state.activeId);
    syncFormFromState();
    setFormLocked(isLocked);
    renderDeleteLockUI();
    updateSearchClear();
    renderList();
    renderEditorMeta();
    updateNewButton();
    const lockedAccount = isLocked ? getActiveAccount() : null;
    setSaveState(lockedAccount ? 'locked' : 'idle', lockedAccount ? `Saved ${formatWhen(lockedAccount.updatedAt)}` : TEXT.idle);
  }

  function cacheElements() {
    elements = {
      form: $('accountForm'),
      editorCard: $('editorCard'),
      editorTitle: $('editorTitle'),
      saveState: $('saveState'),
      saveText: $('saveText'),
      password: $('password'),
      revealBtn: $('revealPassword'),
      gender: $('gender'),
      country: $('country'),
      searchInput: $('searchInput'),
      searchClear: $('clearSearchBtn'),
      accountList: $('accountList'),
      accountCount: $('accountCount'),
      deleteLockBtn: $('deleteLockBtn'),
      deleteLockText: $('deleteLockText'),
      confirmDialog: $('confirmDialog'),
      confirmName: $('confirmName'),
      confirmNo: $('confirmNo'),
      confirmYes: $('confirmYes'),
      folderBtn: $('accountsFolderBtn'),
      folderCount: $('folderCount'),
      backupBtn: $('backupBtn'),
      loadFileBtn: $('loadFileBtn'),
      backupFileInput: $('backupFileInput'),
      newButton: $('newAccountBtn'),
      backButton: $('backToNewBtn'),
      editButton: $('editAccountBtn'),
      saveButton: $('saveAccountBtn'),
      cancelButton: $('cancelEditBtn'),
      toast: $('toast'),
      toastText: $('toastText'),
      toastAction: $('toastAction'),
      layoutButtons: Array.from(document.querySelectorAll('.layout-btn')),
      selectControls: {},
    };

    for (const id of SELECT_IDS) {
      const menu = $(`${id}Menu`);
      if (menu) document.body.appendChild(menu);
      elements.selectControls[id] = {
        select: $(id),
        trigger: $(`${id}Trigger`),
        menu,
      };
    }
  }

  function bindSelectDropdowns() {
    for (const id of SELECT_IDS) {
      const control = elements.selectControls[id];
      if (!control || !control.select || !control.trigger || !control.menu) continue;

      control.trigger.addEventListener('click', () => {
        if (isLocked) {
          showToast('This account is locked. Click Edit to change it.');
          return;
        }
        if (openSelectId === id) closeSelectMenu(false);
        else openSelectMenu(id);
      });

      control.trigger.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          if (isLocked) {
            showToast('This account is locked. Click Edit to change it.');
            return;
          }
          if (openSelectId !== id) openSelectMenu(id);
        }
      });

      control.menu.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) return;
        const option = event.target.closest('.select-option');
        if (!option) return;
        chooseSelectOption(id, option.dataset.value || '');
      });

      control.menu.addEventListener('input', (event) => {
        if (event.target instanceof HTMLInputElement && event.target.classList.contains('select-search')) {
          filterSelectMenu(control.menu, event.target.value);
        }
      });

      control.menu.addEventListener('keydown', handleSelectMenuKeydown);
    }

    document.addEventListener('click', (event) => {
      if (!openSelectId || !(event.target instanceof Element)) return;
      const control = elements.selectControls[openSelectId];
      if (!control) return;
      if (control.menu.contains(event.target) || control.trigger.contains(event.target)) return;
      closeSelectMenu(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && openSelectId) {
        event.preventDefault();
        closeSelectMenu(true);
      }
    });

    const keepMenuInPlace = (event) => {
      if (!openSelectId) return;
      const control = elements.selectControls[openSelectId];
      if (!control) return;
      if (event && event.type === 'scroll' && event.target instanceof Node && control.menu.contains(event.target)) return;
      const rect = control.trigger.getBoundingClientRect();
      // Close only when the trigger is fully out of view. A short scroll (for example,
      // the browser scrolling a tapped field into view) must not close the list.
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        closeSelectMenu(false);
        return;
      }
      positionSelectMenu(control);
    };
    window.addEventListener('resize', keepMenuInPlace);
    window.addEventListener('scroll', keepMenuInPlace, true);
  }

  function populateSelects() {
    for (const gender of GENDERS) {
      elements.gender.add(new Option(gender, gender));
    }
    for (const country of COUNTRIES) {
      elements.country.add(new Option(country, country));
    }
  }

  function bindEvents() {
    elements.form.addEventListener('input', handleFormInput);
    elements.form.addEventListener('submit', (event) => event.preventDefault());

    elements.revealBtn.addEventListener('click', () => {
      setPasswordVisibility(elements.password.type === 'password');
    });

    elements.searchInput.addEventListener('input', () => {
      searchQuery = elements.searchInput.value.trim();
      if (searchQuery) folderOpen = true;
      updateSearchClear();
      renderList();
    });

    elements.folderBtn.addEventListener('click', () => {
      folderOpen = !folderOpen;
      renderList();
    });
    elements.backupBtn.addEventListener('click', handleBackup);
    elements.loadFileBtn.addEventListener('click', () => {
      if (elements.backupFileInput) elements.backupFileInput.click();
    });
    elements.backupFileInput.addEventListener('change', handleBackupFile);

    elements.searchClear.addEventListener('click', () => clearSearch(true));
    elements.deleteLockBtn.addEventListener('click', handleDeleteLockToggle);
    elements.confirmNo.addEventListener('click', () => closeConfirm(true));
    elements.confirmYes.addEventListener('click', confirmDelete);
    elements.confirmDialog.addEventListener('click', (event) => {
      if (event.target === elements.confirmDialog) closeConfirm(true);
    });
    document.addEventListener('keydown', (event) => {
      if (elements.confirmDialog.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeConfirm(true);
        return;
      }
      if (event.key === 'Tab') {
        // Keep the focus on the two buttons inside the question.
        if (event.shiftKey && document.activeElement === elements.confirmNo) {
          event.preventDefault();
          elements.confirmYes.focus({ preventScroll: true });
        } else if (!event.shiftKey && document.activeElement === elements.confirmYes) {
          event.preventDefault();
          elements.confirmNo.focus({ preventScroll: true });
        }
      }
    });
    elements.newButton.addEventListener('click', handleNewAccount);
    elements.backButton.addEventListener('click', handleNewAccount);
    elements.editButton.addEventListener('click', handleEditAccount);
    elements.saveButton.addEventListener('click', handleSaveAccount);
    elements.cancelButton.addEventListener('click', handleCancelEdit);
    for (const button of elements.layoutButtons) {
      button.addEventListener('click', () => applyLayout(button.dataset.layout, true));
    }
    elements.accountList.addEventListener('click', handleListClick);
    bindSelectDropdowns();

    elements.toastAction.addEventListener('click', () => {
      const handler = toastActionHandler;
      hideToast();
      if (handler) handler();
    });
  }

  function getField(field) {
    return elements.form.elements.namedItem(field);
  }

  function makeEmptyFields() {
    const fields = {};
    for (const field of FIELDS) fields[field] = '';
    return fields;
  }

  function isBlank(fields) {
    return FIELDS.every((field) => !String(fields[field] || '').trim());
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `acc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function normalizeAccount(raw) {
    if (!raw || typeof raw !== 'object') return null;

    const fields = makeEmptyFields();
    for (const field of FIELDS) {
      fields[field] = typeof raw[field] === 'string' ? raw[field] : '';
    }

    // Keep names from older saved accounts by splitting the old full-name field.
    const legacyName = typeof raw.name === 'string' ? raw.name.trim() : '';
    if (legacyName && !fields.firstName.trim() && !fields.lastName.trim()) {
      const parts = legacyName.split(/\s+/);
      fields.firstName = parts.shift() || '';
      fields.lastName = parts.join(' ');
    }

    if (isBlank(fields)) return null;

    const now = Date.now();
    const createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : now;
    const updatedAt = Number.isFinite(raw.updatedAt) ? raw.updatedAt : createdAt;

    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : createId(),
      ...fields,
      createdAt,
      updatedAt,
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { accounts: [], activeId: null };

      const parsed = JSON.parse(raw);
      const accounts = [];
      const seen = new Set();

      if (parsed && Array.isArray(parsed.accounts)) {
        for (const item of parsed.accounts) {
          const account = normalizeAccount(item);
          if (account && !seen.has(account.id)) {
            seen.add(account.id);
            accounts.push(account);
          }
        }
      }

      const activeId = typeof parsed?.activeId === 'string' && seen.has(parsed.activeId) ? parsed.activeId : null;
      return { accounts, activeId };
    } catch {
      return { accounts: [], activeId: null };
    }
  }

  function getActiveAccount() {
    if (!state.activeId) return null;
    return state.accounts.find((account) => account.id === state.activeId) || null;
  }

  function persistState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        accounts: state.accounts,
        activeId: state.activeId,
      }));
      storageErrorShown = false;
      return true;
    } catch {
      setSaveState('error', TEXT.error);
      if (!storageErrorShown) {
        storageErrorShown = true;
        showToast('Could not save. This browser storage may be full or blocked.', { duration: 6000 });
      }
      return false;
    }
  }

  function setSaveState(kind, text) {
    elements.saveState.dataset.state = kind;
    elements.saveText.textContent = text || TEXT[kind] || TEXT.idle;
  }

  function autoSave() {
    clearTimeout(saveTimer);
    setSaveState('saving', TEXT.saving);
    if (!persistState()) return;

    saveTimer = window.setTimeout(() => {
      if (elements.saveState.dataset.state === 'saving') {
        setSaveState('saved', `Saved ${formatWhen(Date.now())}`);
      }
    }, 320);
  }

  function handleFormInput(event) {
    if (isLocked) return;
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) return;

    const field = target.name;
    if (!FIELDS.includes(field)) return;

    updateControlState(target);
    handleFieldChange(field, target.value);
  }

  function handleFieldChange(field, value) {
    const active = getActiveAccount();
    const impliedCountry = field === 'state' && value ? countryForSelectedState() : '';

    if (!active) {
      const fields = makeEmptyFields();
      fields[field] = value;
      if (impliedCountry) fields.country = impliedCountry;
      if (isBlank(fields)) return;

      const now = Date.now();
      const account = { id: createId(), ...fields, createdAt: now, updatedAt: now };
      state.accounts.unshift(account);
      state.activeId = account.id;

      if (impliedCountry) setSelectValue(getField('country'), impliedCountry);
      if (field === 'country' || impliedCountry) {
        updateStateSelect(account.country, account.state);
      }
    } else {
      active[field] = value;

      if (impliedCountry && !active.country) {
        active.country = impliedCountry;
        setSelectValue(getField('country'), impliedCountry);
      }

      if (field === 'country') {
        const regions = REGIONS_BY_COUNTRY[value] || [];
        if (active.state && !regions.includes(active.state)) {
          active.state = '';
        }
      }

      if (field === 'country' || impliedCountry) {
        updateStateSelect(active.country, active.state);
      }

      if (isBlank(active)) {
        state.accounts = state.accounts.filter((account) => account.id !== active.id);
        state.activeId = null;
        clearTimeout(saveTimer);
        isLocked = false;
        editSnapshot = null;
        clearForm();
        setFormLocked(false);
        if (persistState()) setSaveState('idle', TEXT.idle);
        renderList();
        renderEditorMeta();
        updateNewButton();
        return;
      }

      active.updatedAt = Date.now();
    }

    autoSave();
    renderList();
    renderEditorMeta();
    updateNewButton();
  }

  function syncFormFromState() {
    const active = getActiveAccount();
    if (active) fillForm(active);
    else clearForm();
  }

  function clearForm() {
    for (const field of FIELDS) {
      const control = getField(field);
      if (!control) continue;
      control.value = '';
      updateControlState(control);
    }
    updateStateSelect('', '');
    setPasswordVisibility(false);
  }

  function fillForm(account) {
    for (const field of FIELDS) {
      const control = getField(field);
      if (!control) continue;

      const value = account[field] || '';
      if (control instanceof HTMLSelectElement) {
        if (field === 'state') {
          updateStateSelect(account.country || '', account.state || '');
        } else {
          setSelectValue(control, value);
        }
      } else {
        control.value = value;
        updateControlState(control);
      }
    }
    setPasswordVisibility(false);
  }

  function setSelectValue(select, value) {
    if (value && !Array.from(select.options).some((option) => option.value === value)) {
      select.add(new Option(value, value));
    }
    select.value = value;
    updateControlState(select);
  }

  function countryForSelectedState() {
    const select = getField('state');
    if (!(select instanceof HTMLSelectElement) || !select.value) return '';
    const option = select.options[select.selectedIndex];
    const parent = option ? option.parentNode : null;
    return parent instanceof HTMLOptGroupElement ? parent.label : '';
  }

  function updateStateSelect(country, selectedState) {
    const select = getField('state');
    if (!(select instanceof HTMLSelectElement)) return;

    const regions = REGIONS_BY_COUNTRY[country] || [];
    const saved = String(selectedState || '').trim();
    const keepSaved = saved !== '' && !regions.includes(saved);

    select.replaceChildren(new Option('Select state / province / region', ''));

    if (country) {
      for (const region of regions) {
        select.add(new Option(region, region));
      }
      if (keepSaved) select.add(new Option(saved, saved));
    } else {
      // No country selected yet: show all regions grouped by country.
      // Picking one fills in the Country field too.
      if (keepSaved) select.add(new Option(saved, saved));
      for (const [name, list] of Object.entries(REGIONS_BY_COUNTRY)) {
        const group = document.createElement('optgroup');
        group.label = name;
        for (const region of list) group.appendChild(new Option(region, region));
        select.appendChild(group);
      }
    }

    select.value = saved && (regions.includes(saved) || keepSaved) ? saved : '';
    select.disabled = false;
    select.classList.toggle('is-empty', select.value === '');
  }

  function updateControlState(control) {
    if (control instanceof HTMLSelectElement || control.type === 'date') {
      control.classList.toggle('is-empty', control.value === '');
    }
  }

  function setPasswordVisibility(visible) {
    elements.password.type = visible ? 'text' : 'password';
    elements.revealBtn.setAttribute('aria-pressed', String(visible));
    elements.revealBtn.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
    elements.revealBtn.title = visible ? 'Hide password' : 'Show password';
  }

  function renderEditorMeta() {
    const active = getActiveAccount();
    elements.editorTitle.textContent = !active ? 'New account' : (isLocked ? 'Saved account' : 'Editing account');
    syncSelectTriggers();
    updateLockUI();
  }

  function updateLockUI() {
    const active = getActiveAccount();
    const locked = Boolean(active) && isLocked;
    const editable = Boolean(active) && !isLocked && editSnapshot !== null;
    elements.editButton.hidden = !locked;
    elements.saveButton.hidden = !editable;
    elements.cancelButton.hidden = !editable;
  }

  function setFormLocked(locked) {
    closeSelectMenu(false);
    for (const field of FIELDS) {
      const control = getField(field);
      if (control) control.disabled = locked;
    }
    for (const id of SELECT_IDS) {
      const control = elements.selectControls[id];
      // Keep the trigger clickable while locked so it can tell the user to click Edit.
      if (control && control.trigger) control.trigger.setAttribute('aria-disabled', String(locked));
    }
    // The password eye stays usable while locked so the password can be viewed.
    if (elements.revealBtn) elements.revealBtn.disabled = false;
    elements.form.classList.toggle('is-locked', locked);
  }

  function takeEditSnapshot(account) {
    const snapshot = {};
    for (const field of FIELDS) snapshot[field] = account[field] || '';
    snapshot.updatedAt = account.updatedAt;
    return snapshot;
  }

  function handleEditAccount() {
    const active = getActiveAccount();
    if (!active || !isLocked) return;
    editSnapshot = takeEditSnapshot(active);
    isLocked = false;
    setFormLocked(false);
    setSaveState('idle', TEXT.idle);
    renderList();
    renderEditorMeta();
    const firstField = getField('screenName');
    if (firstField && !firstField.value) firstField.focus();
    else elements.editorTitle.focus({ preventScroll: true });
  }

  function handleSaveAccount() {
    const active = getActiveAccount();
    if (!active || isLocked) return;
    clearTimeout(saveTimer);
    editSnapshot = null;
    isLocked = true;
    setFormLocked(true);
    if (persistState()) setSaveState('saved', `Saved ${formatWhen(Date.now())}`);
    renderList();
    renderEditorMeta();
    updateNewButton();
    elements.editButton.focus({ preventScroll: true });
  }

  function handleCancelEdit() {
    const active = getActiveAccount();
    if (!active || !editSnapshot) return;
    for (const field of FIELDS) active[field] = editSnapshot[field];
    active.updatedAt = editSnapshot.updatedAt;
    clearTimeout(saveTimer);
    editSnapshot = null;
    isLocked = true;
    fillForm(active);
    setFormLocked(true);
    if (persistState()) setSaveState('locked', `Saved ${formatWhen(active.updatedAt)}`);
    renderList();
    renderEditorMeta();
    updateNewButton();
    elements.editButton.focus({ preventScroll: true });
  }

  function syncSelectTriggers() {
    for (const id of SELECT_IDS) {
      const control = elements.selectControls[id];
      if (!control || !control.select || !control.trigger) continue;
      const option = control.select.options[control.select.selectedIndex];
      const text = option ? option.textContent : '';
      const value = control.trigger.querySelector('.select-value');
      if (value) value.textContent = text;
      control.trigger.classList.toggle('is-empty', control.select.value === '');
    }
  }

  function makeSelectOption(option, selectId) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'select-option';
    button.setAttribute('role', 'option');
    button.dataset.value = option.value;
    button.textContent = option.textContent;
    const selected = option.value === elements.selectControls[selectId].select.value;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-selected', String(selected));
    return button;
  }

  function openSelectMenu(id) {
    if (isLocked) return;
    if (openSelectId && openSelectId !== id) closeSelectMenu(false);
    const control = elements.selectControls[id];
    if (!control || !control.select || !control.menu) return;

    const select = control.select;
    const menu = control.menu;
    menu.replaceChildren();

    const useSearch = select.options.length > 30;
    if (useSearch) {
      const search = document.createElement('input');
      search.type = 'search';
      search.className = 'select-search';
      search.placeholder = 'Search the list…';
      search.setAttribute('aria-label', `Search ${id === 'state' ? 'state, province, or region' : id}`);
      search.autocomplete = 'off';
      search.spellcheck = false;
      menu.appendChild(search);
    }

    const list = document.createElement('div');
    list.className = 'select-options';
    list.id = `${id}Options`;
    list.setAttribute('role', 'listbox');
    menu.appendChild(list);

    const groups = [];
    let current = null;
    for (const node of select.children) {
      if (node instanceof HTMLOptGroupElement) {
        if (node.children.length === 0) continue;
        const label = document.createElement('div');
        label.className = 'select-group-label';
        label.setAttribute('aria-hidden', 'true');
        label.textContent = node.label;
        list.appendChild(label);
        current = { label, items: [] };
        groups.push(current);
        for (const option of node.children) current.items.push(makeSelectOption(option, id));
        for (const item of current.items) list.appendChild(item);
      } else if (node instanceof HTMLOptionElement) {
        if (!current || current.label) {
          current = { label: null, items: [] };
          groups.push(current);
        }
        const item = makeSelectOption(node, id);
        current.items.push(item);
        list.appendChild(item);
      }
    }

    menu.dataset.useSearch = useSearch ? 'true' : 'false';
    menu.hidden = false;
    control.trigger.setAttribute('aria-expanded', 'true');
    openSelectId = id;
    positionSelectMenu(control);

    const selected = list.querySelector('.select-option.is-selected');
    if (selected) {
      list.scrollTop = Math.max(0, selected.offsetTop - list.clientHeight / 2 + selected.offsetHeight / 2);
    }

    if (useSearch) {
      const search = menu.querySelector('.select-search');
      if (search) search.focus({ preventScroll: true });
    } else if (selected) {
      selected.focus({ preventScroll: true });
    }
  }

  function positionSelectMenu(control) {
    const menu = control.menu;
    const rect = control.trigger.getBoundingClientRect();
    const margin = 8;
    const gap = 6;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(Math.max(rect.width, 240), viewportWidth - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, viewportWidth - width - margin));
    const spaceBelow = viewportHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const below = spaceBelow >= 220 || spaceBelow >= spaceAbove;
    const maxHeight = Math.min(380, Math.max(140, below ? spaceBelow : spaceAbove));

    menu.style.width = `${Math.round(width)}px`;
    menu.style.left = `${Math.round(left)}px`;
    menu.style.maxHeight = `${Math.round(maxHeight)}px`;
    if (below) {
      menu.style.top = `${Math.round(rect.bottom + gap)}px`;
      menu.style.bottom = 'auto';
    } else {
      menu.style.top = 'auto';
      menu.style.bottom = `${Math.round(viewportHeight - rect.top + gap)}px`;
    }
  }

  function closeSelectMenu(focusTrigger) {
    if (!openSelectId) return;
    const control = elements.selectControls[openSelectId];
    openSelectId = null;
    if (!control) return;
    control.menu.hidden = true;
    control.menu.replaceChildren();
    control.trigger.setAttribute('aria-expanded', 'false');
    if (focusTrigger) control.trigger.focus({ preventScroll: true });
  }

  function chooseSelectOption(id, value) {
    const control = elements.selectControls[id];
    closeSelectMenu(false);
    if (!control) return;
    if (control.select.value !== value) {
      control.select.value = value;
      control.select.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      syncSelectTriggers();
    }
    control.trigger.focus({ preventScroll: true });
  }

  function filterSelectMenu(menu, query) {
    const list = menu.querySelector('.select-options');
    if (!list) return;
    const needle = query.trim().toLowerCase();
    const labels = list.querySelectorAll('.select-group-label');

    if (labels.length === 0) {
      for (const option of list.querySelectorAll('.select-option')) {
        option.hidden = Boolean(needle) && !option.textContent.toLowerCase().includes(needle);
      }
    } else {
      for (const label of labels) {
        let any = false;
        let node = label.nextElementSibling;
        while (node && !node.classList.contains('select-group-label')) {
          if (node.classList.contains('select-option')) {
            const match = !needle || node.textContent.toLowerCase().includes(needle);
            node.hidden = !match;
            if (match) any = true;
          }
          node = node.nextElementSibling;
        }
        label.hidden = !any;
      }
    }

    let visible = 0;
    for (const option of list.querySelectorAll('.select-option')) {
      if (!option.hidden) visible += 1;
    }
    const old = list.querySelector('.select-empty');
    if (old) old.remove();
    if (visible === 0) {
      const empty = document.createElement('p');
      empty.className = 'select-empty';
      empty.textContent = 'No matches';
      list.appendChild(empty);
    }
  }

  function handleSelectMenuKeydown(event) {
    const menu = event.currentTarget;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSelectMenu(true);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;

    const list = menu.querySelector('.select-options');
    if (!list) return;
    const options = Array.from(list.querySelectorAll('.select-option')).filter((option) => !option.hidden);
    if (options.length === 0) return;

    event.preventDefault();
    let index = options.indexOf(document.activeElement);
    if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = options.length - 1;
    else if (event.key === 'ArrowDown') index = index === -1 ? 0 : Math.min(index + 1, options.length - 1);
    else index = index === -1 ? options.length - 1 : Math.max(index - 1, 0);
    options[index].focus({ preventScroll: false });
  }

  function updateNewButton() {
    const editing = Boolean(getActiveAccount());
    elements.newButton.disabled = !editing;
    elements.backButton.hidden = !editing;
  }

  function loadLayout() {
    try {
      const saved = window.localStorage.getItem(LAYOUT_KEY);
      return LAYOUTS.includes(saved) ? saved : 'split';
    } catch {
      return 'split';
    }
  }

  function applyLayout(layout, remember) {
    const next = LAYOUTS.includes(layout) ? layout : 'split';
    document.body.dataset.layout = next;
    for (const button of elements.layoutButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.layout === next));
    }
    closeSelectMenu(false);
    if (remember) {
      try {
        window.localStorage.setItem(LAYOUT_KEY, next);
      } catch {
        // The layout choice is not critical. Carry on if the browser blocks storage.
      }
    }
  }

  function updateSearchClear() {
    elements.searchClear.hidden = elements.searchInput.value.length === 0;
  }

  function clearSearch(focusInput) {
    elements.searchInput.value = '';
    searchQuery = '';
    updateSearchClear();
    renderList();
    if (focusInput) elements.searchInput.focus();
  }

  function renderList() {
    const total = state.accounts.length;
    elements.accountCount.textContent = String(total);
    elements.accountCount.setAttribute('aria-label', `${total} saved account${total === 1 ? '' : 's'}`);
    elements.folderBtn.hidden = total === 0;
    elements.folderBtn.setAttribute('aria-expanded', String(folderOpen));
    elements.folderCount.textContent = String(total);

    const query = searchQuery.toLowerCase();
    const filtered = !query
      ? state.accounts
      : state.accounts.filter((account) => SEARCH_FIELDS.some((field) => account[field].toLowerCase().includes(query)));

    if (total === 0) {
      elements.accountList.hidden = false;
      elements.accountList.innerHTML = emptyStateMarkup('empty');
      return;
    }

    if (!folderOpen) {
      elements.accountList.hidden = true;
      elements.accountList.innerHTML = '';
      return;
    }

    elements.accountList.hidden = false;

    if (filtered.length === 0) {
      elements.accountList.innerHTML = emptyStateMarkup('no-match');
      return;
    }

    elements.accountList.innerHTML = filtered.map(renderAccountItem).join('');
  }

  function emptyStateMarkup(kind) {
    if (kind === 'no-match') {
      return `
        <div class="empty-state">
          <div class="empty-icon" aria-hidden="true">${ICONS.search}</div>
          <h3>No matches found</h3>
          <p>Nothing matches “${escapeHTML(searchQuery)}”. Try another word.</p>
          <button class="text-btn" type="button" data-action="clear-search">Clear search</button>
        </div>`;
    }

    return `
      <div class="empty-state">
        <div class="empty-icon" aria-hidden="true">${ICONS.notebook}</div>
        <h3>Your list is empty</h3>
        <p>Start typing in the form. Your first account will appear here automatically.</p>
      </div>`;
  }

  function renderAccountItem(account) {
    const active = account.id === state.activeId;
    const title = primaryName(account);
    const secondary = secondaryText(account, title);
    const activeLabel = isLocked ? 'Viewing' : 'Editing';
    const when = active
      ? `<span class="editing-chip">${activeLabel}</span>`
      : `<span class="account-time">${escapeHTML(formatWhen(account.updatedAt))}</span>`;

    return `
      <article class="account-item${active ? ' is-active' : ''}">
        <button class="account-select" type="button" data-action="select" data-id="${escapeHTML(account.id)}" aria-label="${active ? activeLabel : 'View'} account for ${escapeHTML(title)}"${active ? ' aria-current="true"' : ''}>
          <span class="avatar tone-${toneFor(account.id)}" aria-hidden="true">${escapeHTML(getInitials(account))}</span>
          <span class="account-body">
            <span class="account-name">${escapeHTML(title)}</span>
            <span class="account-meta">${escapeHTML(secondary)}</span>
          </span>
          <span class="account-when">${when}</span>
        </button>
        <button class="delete-btn" type="button" data-action="delete" data-id="${escapeHTML(account.id)}" aria-label="Delete account for ${escapeHTML(title)}" title="Delete account">${ICONS.trash}</button>
      </article>`;
  }

  const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
  }

  function fullName(account) {
    return [account.firstName, account.lastName]
      .map((part) => String(part || '').trim())
      .filter(Boolean)
      .join(' ');
  }

  function primaryName(account) {
    return account.screenName.trim() || fullName(account) || account.email.trim() || 'Untitled account';
  }

  function secondaryText(account, title) {
    const parts = [];
    const screenName = account.screenName.trim();
    const name = fullName(account);
    const email = account.email.trim();

    if (screenName && name) parts.push(name);
    if (email && email !== title) parts.push(email);

    if (parts.length === 0) {
      const location = [account.address.trim(), account.state.trim(), account.country.trim(), account.zipCode.trim()].filter(Boolean).join(', ');
      if (location) parts.push(location);
    }

    const comment = account.comment.trim().replace(/\s+/g, ' ');
    if (comment) {
      parts.push(comment.length > 60 ? `${comment.slice(0, 60)}…` : comment);
    }

    return parts.join(' · ') || 'No extra details';
  }

  function getInitials(account) {
    const source = (account.screenName || fullName(account) || account.email || 'A').trim();
    const words = source.replace(/[._-]+/g, ' ').split(/\s+/).filter(Boolean);

    if (words.length >= 2) {
      return (Array.from(words[0])[0] + Array.from(words[1])[0]).toUpperCase();
    }
    return Array.from(words[0] || 'A').slice(0, 2).join('').toUpperCase();
  }

  function toneFor(id) {
    let hash = 0;
    for (let index = 0; index < id.length; index += 1) {
      hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
    }
    return hash % 6;
  }

  function formatClock(timestamp) {
    return new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function formatWhen(timestamp) {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return '';

    const now = new Date();
    const sameYear = date.getFullYear() === now.getFullYear();
    const datePart = date.toLocaleDateString([], sameYear
      ? { month: 'short', day: 'numeric' }
      : { year: 'numeric', month: 'short', day: 'numeric' });
    const timePart = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return `${datePart}, ${timePart}`;
  }

  function handleListClick(event) {
    if (!(event.target instanceof Element)) return;
    const actionElement = event.target.closest('[data-action]');
    if (!actionElement || !elements.accountList.contains(actionElement)) return;

    const { action, id } = actionElement.dataset;

    if (action === 'select' && id) {
      handleSelect(id, true);
    } else if (action === 'delete' && id) {
      if (deleteLocked) {
        showToast('Delete is locked. Click “Delete locked” to unlock it.');
      } else {
        openConfirm(id);
      }
    } else if (action === 'clear-search') {
      clearSearch(true);
    }
  }

  function handleSelect(id, refocus) {
    const account = state.accounts.find((item) => item.id === id);
    if (!account) return;

    state.activeId = id;
    clearTimeout(saveTimer);
    isLocked = true;
    editSnapshot = null;
    fillForm(account);
    setFormLocked(true);
    if (persistState()) setSaveState('locked', `Saved ${formatWhen(account.updatedAt)}`);

    renderList();
    renderEditorMeta();
    updateNewButton();

    if (narrowQuery.matches) {
      elements.editorCard.scrollIntoView({
        behavior: reduceMotionQuery.matches ? 'auto' : 'smooth',
        block: 'start',
      });
      elements.editorTitle.focus({ preventScroll: true });
    } else if (refocus) {
      focusAccountButton(id);
    }
  }

  function focusAccountButton(id) {
    const button = Array.from(elements.accountList.querySelectorAll('[data-action="select"]'))
      .find((item) => item.dataset.id === id);
    if (!button) return false;
    button.focus({ preventScroll: true });
    return true;
  }

  function renderDeleteLockUI() {
    elements.deleteLockBtn.classList.toggle('is-unlocked', !deleteLocked);
    elements.deleteLockBtn.setAttribute('aria-pressed', String(deleteLocked));
    elements.deleteLockBtn.setAttribute('aria-label', deleteLocked
      ? 'Delete is locked. Click to unlock delete.'
      : 'Delete is unlocked. Click to lock delete.');
    elements.deleteLockBtn.title = deleteLocked ? 'Delete is locked. Click to unlock.' : 'Delete is unlocked. Click to lock.';
    elements.deleteLockText.textContent = deleteLocked ? 'Delete locked' : 'Delete unlocked';
    elements.accountList.classList.toggle('is-delete-locked', deleteLocked);
  }

  function handleDeleteLockToggle() {
    deleteLocked = !deleteLocked;
    renderDeleteLockUI();
    if (deleteLocked) showToast('Delete is locked.');
    else showToast('Delete is unlocked. Each delete asks Yes or No.');
  }

  function openConfirm(id) {
    const account = state.accounts.find((item) => item.id === id);
    if (!account) return;
    pendingDeleteId = id;
    lastDeleteFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    elements.confirmName.textContent = `“${primaryName(account)}”`;
    elements.confirmDialog.hidden = false;
    elements.confirmNo.focus({ preventScroll: true });
  }

  function closeConfirm(restoreFocus) {
    if (elements.confirmDialog.hidden) return;
    elements.confirmDialog.hidden = true;
    pendingDeleteId = null;
    if (restoreFocus && lastDeleteFocus && document.contains(lastDeleteFocus)) {
      lastDeleteFocus.focus({ preventScroll: true });
    }
    lastDeleteFocus = null;
  }

  function confirmDelete() {
    const id = pendingDeleteId;
    closeConfirm(false);
    if (id) handleDelete(id, true);
  }

  function handleDelete(id, refocus) {
    const index = state.accounts.findIndex((item) => item.id === id);
    if (index === -1) return;

    const [removed] = state.accounts.splice(index, 1);
    const wasActive = state.activeId === id;

    if (wasActive) {
      state.activeId = null;
      isLocked = false;
      editSnapshot = null;
      clearForm();
      setFormLocked(false);
    }

    clearTimeout(saveTimer);
    const saved = persistState();
    if (saved && wasActive) setSaveState('idle', TEXT.idle);

    renderList();
    renderEditorMeta();
    updateNewButton();

    showToast(`Deleted “${primaryName(removed)}”.`, {
      actionLabel: 'Undo',
      onAction: () => undoDelete(removed, index, wasActive),
      duration: 6500,
    });

    if (refocus) {
      const buttons = Array.from(elements.accountList.querySelectorAll('[data-action="select"]'));
      const next = buttons[Math.min(index, buttons.length - 1)];
      if (next) next.focus({ preventScroll: true });
      else elements.searchInput.focus({ preventScroll: true });
    }
  }

  function undoDelete(account, index, wasActive) {
    if (!state.accounts.some((item) => item.id === account.id)) {
      const insertAt = Math.max(0, Math.min(index, state.accounts.length));
      state.accounts.splice(insertAt, 0, account);
    }

    clearTimeout(saveTimer);
    const restoredActive = wasActive && state.activeId === null;
    if (restoredActive) {
      state.activeId = account.id;
      isLocked = true;
      editSnapshot = null;
      fillForm(account);
      setFormLocked(true);
    }
    if (persistState() && restoredActive) setSaveState('locked', `Saved ${formatWhen(account.updatedAt)}`);

    renderList();
    renderEditorMeta();
    updateNewButton();

    if (!focusAccountButton(account.id)) {
      elements.searchInput.focus({ preventScroll: true });
    }
  }

  function handleNewAccount() {
    if (!getActiveAccount()) {
      const firstField = getField('screenName');
      if (firstField) firstField.focus();
      return;
    }

    state.activeId = null;
    clearTimeout(saveTimer);
    isLocked = false;
    editSnapshot = null;
    clearForm();
    setFormLocked(false);
    searchQuery = '';
    elements.searchInput.value = '';
    updateSearchClear();

    if (persistState()) setSaveState('idle', TEXT.idle);

    renderList();
    renderEditorMeta();
    updateNewButton();

    const firstField = getField('screenName');
    if (firstField) firstField.focus();
  }

  function buildBackup() {
    return {
      app: 'Account Storage',
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      accounts: state.accounts.map((account) => ({ ...account })),
    };
  }

  function backupFileName() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    return `account-storage-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.txt`;
  }

  function handleBackup() {
    const total = state.accounts.length;
    if (total === 0) {
      showToast('There are no saved accounts to back up.');
      return;
    }

    const blob = new Blob([JSON.stringify(buildBackup(), null, 2)], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName();
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Backed up ${total} account${total === 1 ? '' : 's'} to a file.`, { duration: 5000 });
  }

  async function handleBackupFile(event) {
    const input = event.currentTarget;
    const file = input.files && input.files[0];
    if (!file) return;

    try {
      let parsed;
      try {
        parsed = JSON.parse(await file.text());
      } catch {
        showToast('This is not a valid backup file.');
        return;
      }

      const rawList = Array.isArray(parsed)
        ? parsed
        : (parsed && Array.isArray(parsed.accounts) ? parsed.accounts : null);
      if (!rawList) {
        showToast('This file does not contain any accounts.');
        return;
      }

      const imported = [];
      const seen = new Set();
      for (const item of rawList) {
        const account = normalizeAccount(item);
        if (account && !seen.has(account.id)) {
          seen.add(account.id);
          imported.push(account);
        }
      }
      if (imported.length === 0) {
        showToast('No accounts found in this file.');
        return;
      }

      clearTimeout(saveTimer);
      let added = 0;
      let updated = 0;
      for (const account of imported) {
        const index = state.accounts.findIndex((item) => item.id === account.id);
        if (index === -1) {
          state.accounts.unshift(account);
          added += 1;
        } else {
          state.accounts[index] = account;
          updated += 1;
        }
      }

      const active = getActiveAccount();
      if (active) {
        isLocked = true;
        editSnapshot = null;
        fillForm(active);
        setFormLocked(true);
      }

      if (persistState()) {
        if (active) {
          setSaveState('locked', `Saved ${formatWhen(active.updatedAt)}`);
        } else if (elements.saveState.dataset.state === 'saving' || elements.saveState.dataset.state === 'saved') {
          setSaveState('idle', TEXT.idle);
        }
      }

      renderList();
      renderEditorMeta();
      updateNewButton();

      const changes = [];
      if (added) changes.push(`added ${added}`);
      if (updated) changes.push(`updated ${updated}`);
      showToast(`Loaded ${imported.length} account${imported.length === 1 ? '' : 's'} from the file (${changes.join(', ')}).`, { duration: 6000 });
    } catch {
      showToast('Could not read this file.');
    } finally {
      input.value = '';
    }
  }

  function showToast(message, options = {}) {
    const { actionLabel = null, onAction = null, duration = 5000 } = options;
    clearTimeout(toastTimer);
    elements.toastText.textContent = message;

    if (actionLabel && onAction) {
      elements.toastAction.hidden = false;
      elements.toastAction.textContent = actionLabel;
      elements.toast.classList.remove('no-action');
      toastActionHandler = onAction;
    } else {
      elements.toastAction.hidden = true;
      elements.toast.classList.add('no-action');
      toastActionHandler = null;
    }

    elements.toast.classList.add('is-visible');
    toastTimer = window.setTimeout(hideToast, duration);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastTimer = null;
    elements.toast.classList.remove('is-visible');
    toastActionHandler = null;
  }

})();
