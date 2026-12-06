'use strict';
(() => {
  const root = document.documentElement;
  const STORAGE_KEY = 'waveform-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const readPreference = () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored === 'light' || stored === 'dark' ? stored : null;
    } catch { return null; }
  };
  const preferred = () => readPreference() || (system.matches ? 'dark' : 'light');
  const updateMetadata = theme => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#11151c' : '#f8fafb');
  };
  const render = theme => {
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    updateMetadata(theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      const dark = theme === 'dark';
      button.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
      button.setAttribute('title', `Switch to ${dark ? 'light' : 'dark'} mode`);
      button.setAttribute('aria-pressed', String(dark));
      button.querySelector('.theme-toggle-icon').textContent = dark ? '☀' : '☾';
      button.querySelector('.theme-toggle-text').textContent = dark ? 'Light' : 'Dark';
    });
  };
  const installToggle = () => {
    const header = document.querySelector('.top');
    if (!header || header.querySelector('[data-theme-toggle]')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.dataset.themeToggle = '';
    const icon = document.createElement('span');
    icon.className = 'theme-toggle-icon'; icon.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.className = 'theme-toggle-text';
    button.append(icon, text);
    const tag = header.querySelector('.tag');
    if (tag) header.insertBefore(button, tag); else header.append(button);
    button.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(STORAGE_KEY, next); } catch { /* storage unavailable */ }
      render(next);
    });
  };
  installToggle();
  render(preferred());
  const onSystemChange = () => { if (!readPreference()) render(preferred()); };
  if (system.addEventListener) system.addEventListener('change', onSystemChange);
  else if (system.addListener) system.addListener(onSystemChange);
})();
