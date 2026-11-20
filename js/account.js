(() => {
  const API_URL_KEY = 'aa_sublimaciones_account_api_url';
  const ACCOUNT_TOKEN_KEY = 'aa_sublimaciones_account_token';
  const accountButton = document.getElementById('account-menu-button');
  const accountMenu = document.getElementById('account-menu');
  const loginAction = document.getElementById('account-login-action');
  const logoutAction = document.getElementById('account-logout-action');
  const accountName = document.querySelector('[data-account-name]');
  const accountSubtitle = document.querySelector('[data-account-subtitle]');
  if (!accountButton || !accountMenu || !loginAction || !logoutAction || !accountName || !accountSubtitle) return;

  const loginModal = document.createElement('div');
  loginModal.id = 'account-login-modal';
  loginModal.className = 'fixed inset-0 z-[70] hidden items-center justify-center bg-black/70 p-4 no-print';
  loginModal.setAttribute('aria-hidden', 'true');
  loginModal.innerHTML = `
    <section role="dialog" aria-modal="true" aria-labelledby="account-login-title" class="w-full max-w-md rounded-2xl border border-slate-200 bg-slate-900 p-6 shadow-2xl">
      <div class="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 id="account-login-title" class="text-lg font-bold text-slate-800">Iniciar sesión</h2>
          <p class="mt-1 text-sm text-slate-500">Ingresá con tu nombre de usuario para cargar tu perfil y diseño personalizado.</p>
        </div>
        <button type="button" data-account-close aria-label="Cerrar" class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-400">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
      <p class="mb-5 rounded-xl border border-brand-100 bg-brand-50 p-3 text-sm text-brand-800" role="note">
        La contraseña se envía al servidor por HTTPS y no se guarda en este dispositivo.
      </p>
      <form id="account-login-form" class="space-y-4">
        <label for="account-api-url" class="block text-sm font-medium text-slate-700">
          URL del servidor
          <input id="account-api-url" type="url" required autocomplete="url" placeholder="https://tu-api-aa-sublimaciones.onrender.com" class="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none">
        </label>
        <label for="account-username" class="block text-sm font-medium text-slate-700">
          Nombre de usuario
          <input id="account-username" type="text" required maxlength="64" autocomplete="username" class="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none">
        </label>
        <label for="account-password" class="block text-sm font-medium text-slate-700">
          Contraseña
          <input id="account-password" type="password" required maxlength="1024" autocomplete="current-password" class="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none">
        </label>
        <p id="account-login-error" class="hidden text-sm font-medium text-rose-700" role="alert"></p>
        <div class="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" data-account-close class="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-400">Cancelar</button>
          <button type="submit" class="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-500 disabled:cursor-wait disabled:opacity-70">Iniciar sesión</button>
        </div>
      </form>
    </section>`;
  document.body.append(loginModal);

  const loginForm = loginModal.querySelector('#account-login-form');
  const apiUrlInput = loginModal.querySelector('#account-api-url');
  const usernameInput = loginModal.querySelector('#account-username');
  const passwordInput = loginModal.querySelector('#account-password');
  const loginError = loginModal.querySelector('#account-login-error');
  const submitButton = loginForm.querySelector('[type="submit"]');

  function setMenuOpen(open) {
    accountMenu.classList.toggle('hidden', !open);
    accountButton.setAttribute('aria-expanded', String(open));
  }

  function setProfile(user) {
    const profile = {
      id: user.id,
      username: user.username,
      nombre_mostrar: user.nombre_mostrar,
      subtitulo: typeof user.subtitulo === 'string' ? user.subtitulo : '',
      tema_color: typeof user.tema_color === 'string' ? user.tema_color : 'blue',
      layout_config: user.layout_config && typeof user.layout_config === 'object' && !Array.isArray(user.layout_config)
        ? user.layout_config
        : {}
    };
    if (typeof profile.id !== 'string' || typeof profile.username !== 'string' || typeof profile.nombre_mostrar !== 'string') {
      throw new Error('El servidor devolvió un perfil de usuario incompleto.');
    }

    accountName.textContent = profile.nombre_mostrar;
    accountSubtitle.textContent = profile.subtitulo || `@${profile.username}`;
    accountButton.setAttribute('aria-label', `${profile.nombre_mostrar}, cuenta iniciada`);
    loginAction.classList.add('hidden');
    logoutAction.classList.remove('hidden');
    logoutAction.classList.add('flex');
    window.AAAccount = profile;
    document.documentElement.dataset.accountTheme = /^[a-z0-9_-]{1,32}$/i.test(profile.tema_color)
      ? profile.tema_color
      : 'blue';
    window.dispatchEvent(new CustomEvent('aa:account-loaded', { detail: profile }));
  }

  function clearProfile() {
    localStorage.removeItem(ACCOUNT_TOKEN_KEY);
    accountName.textContent = 'AA Sublimaciones';
    accountSubtitle.textContent = 'Sin iniciar sesión';
    accountButton.setAttribute('aria-label', 'AA Sublimaciones, iniciar sesión');
    loginAction.classList.remove('hidden');
    logoutAction.classList.add('hidden');
    logoutAction.classList.remove('flex');
    delete document.documentElement.dataset.accountTheme;
    window.AAAccount = null;
    window.dispatchEvent(new CustomEvent('aa:account-logout'));
  }

  function normalizeApiUrl(value) {
    const rawUrl = value.trim();
    if (!rawUrl) throw new Error('Ingresá la URL de tu servidor.');
    let url;
    try {
      url = new URL(rawUrl);
    } catch {
      throw new Error('La URL del servidor no es válida.');
    }
    const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && localHost)) {
      throw new Error('Usá una URL HTTPS para proteger el acceso a tu cuenta.');
    }
    if (url.username || url.password || url.search || url.hash) {
      throw new Error('Ingresá solo la dirección base del servidor, sin credenciales ni parámetros.');
    }
    return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
  }

  async function readJsonResponse(response) {
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('El servidor devolvió una respuesta inválida.');
    }
    if (!response.ok) {
      const error = new Error(typeof result.error === 'string' ? result.error : 'No se pudo completar la solicitud.');
      error.status = response.status;
      throw error;
    }
    return result;
  }

  async function fetchProfile(apiUrl, token) {
    const response = await fetch(`${apiUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result = await readJsonResponse(response);
    return result.user;
  }

  function closeLoginModal(returnFocus = loginAction) {
    loginModal.classList.add('hidden');
    loginModal.classList.remove('flex');
    loginModal.setAttribute('aria-hidden', 'true');
    returnFocus.focus();
  }

  accountButton.addEventListener('click', () => {
    setMenuOpen(accountMenu.classList.contains('hidden'));
  });

  loginAction.addEventListener('click', () => {
    setMenuOpen(false);
    apiUrlInput.value = localStorage.getItem(API_URL_KEY) ||
      (['http:', 'https:'].includes(window.location.protocol) ? window.location.origin : '');
    loginError.textContent = '';
    loginError.classList.add('hidden');
    loginModal.classList.remove('hidden');
    loginModal.classList.add('flex');
    loginModal.setAttribute('aria-hidden', 'false');
    usernameInput.focus();
  });

  logoutAction.addEventListener('click', () => {
    clearProfile();
    setMenuOpen(false);
    accountButton.focus();
  });

  document.addEventListener('click', event => {
    if (!accountButton.contains(event.target) && !accountMenu.contains(event.target)) setMenuOpen(false);
  });

  loginModal.addEventListener('click', event => {
    if (event.target === loginModal || event.target.closest('[data-account-close]')) closeLoginModal();
  });

  loginModal.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeLoginModal();
  });

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    submitButton.disabled = true;
    submitButton.textContent = 'Ingresando…';
    loginError.textContent = '';
    loginError.classList.add('hidden');
    const password = passwordInput.value;
    passwordInput.value = '';

    try {
      const apiUrl = normalizeApiUrl(apiUrlInput.value);
      const username = usernameInput.value.trim();
      if (!username || !password) throw new Error('Ingresá tu nombre de usuario y contraseña.');

      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const result = await readJsonResponse(response);
      if (typeof result.token !== 'string' || !result.token) {
        throw new Error('El servidor no devolvió un token de sesión válido.');
      }

      const profile = await fetchProfile(apiUrl, result.token);
      localStorage.setItem(API_URL_KEY, apiUrl);
      localStorage.setItem(ACCOUNT_TOKEN_KEY, result.token);
      setProfile(profile);
      closeLoginModal(accountButton);
    } catch (error) {
      console.error('No se pudo iniciar sesión en AA Sublimaciones:', error);
      loginError.textContent = error.message || 'No se pudo iniciar sesión.';
      loginError.classList.remove('hidden');
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Iniciar sesión';
    }
  });

  async function restoreAccountSession() {
    const token = localStorage.getItem(ACCOUNT_TOKEN_KEY);
    if (!token) return;
    const apiUrl = localStorage.getItem(API_URL_KEY);
    if (!apiUrl) {
      accountSubtitle.textContent = 'Servidor sin configurar';
      return;
    }
    try {
      setProfile(await fetchProfile(apiUrl, token));
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        clearProfile();
        return;
      }
      console.error('No se pudo restaurar la sesión de usuario:', error);
      accountSubtitle.textContent = 'Sin conexión al servidor';
    }
  }

  accountMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      setMenuOpen(false);
      accountButton.focus();
    }
  });

  restoreAccountSession();
})();
