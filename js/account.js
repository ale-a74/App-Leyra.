(() => {
  const API_URL_KEY = 'aa_sublimaciones_account_api_url';
  const CLOUD_API_URL_KEY = 'aa_sublimaciones_cloud_url';
  const ACCOUNT_TOKEN_KEY = 'aa_sublimaciones_account_token';
  const DEFAULT_API_URL = 'https://leyra-seguridad-api.onrender.com';
  const accountButton = document.getElementById('account-menu-button');
  const accountMenu = document.getElementById('account-menu');
  const loginAction = document.getElementById('account-login-action');
  const logoutAction = document.getElementById('account-logout-action');
  const accountName = document.querySelector('[data-account-name]');
  const accountSubtitle = document.querySelector('[data-account-subtitle]');
  const accountDisplay = document.querySelector('[data-account-display]');
  if (!accountButton || !accountMenu || !loginAction || !logoutAction || !accountName || !accountSubtitle) return;

  const loginModal = document.createElement('div');
  loginModal.id = 'account-login-modal';
  loginModal.className = 'account-login-required fixed inset-0 items-center justify-center p-4 no-print';
  loginModal.setAttribute('aria-hidden', 'false');
  loginModal.innerHTML = `
    <section role="dialog" aria-modal="true" aria-labelledby="account-login-title" class="account-login-card w-full max-w-md rounded-2xl border border-slate-200 bg-slate-900 p-6 shadow-2xl">
      <div class="account-login-brand">
        <img src="assets/logo.png" alt="AA Sublimaciones">
      </div>
      <div class="mb-5 text-center">
        <div>
          <h2 id="account-login-title" class="text-xl font-bold text-slate-800">Iniciar sesión</h2>
          <p class="mt-2 text-sm text-slate-500">Ingresá a tu cuenta para continuar con AA Sublimaciones.</p>
        </div>
      </div>
      <form id="account-login-form" class="space-y-4">
        <label id="account-display-name-field" for="account-display-name" class="account-login-label hidden block text-sm font-medium text-slate-700">
          Nombre para mostrar
          <input id="account-display-name" type="text" maxlength="80" autocomplete="name" class="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none">
        </label>
        <label for="account-username" class="account-login-label block text-sm font-medium text-slate-700">
          Nombre de usuario
          <input id="account-username" type="text" required maxlength="64" autocomplete="username" class="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none">
        </label>
        <label for="account-password" class="account-login-label block text-sm font-medium text-slate-700">
          Contraseña
          <input id="account-password" type="password" required maxlength="1024" autocomplete="current-password" class="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none">
        </label>
        <div id="account-forgot-password-row" class="text-right">
          <button id="account-forgot-password" type="button" class="account-login-link">Olvidé mi contraseña</button>
        </div>
        <p id="account-recovery-message" class="hidden text-sm" role="status">Para recuperar el acceso, comunicate con la persona administradora de AA Sublimaciones.</p>
        <p id="account-login-error" class="hidden text-sm font-medium text-rose-700" role="alert"></p>
        <div class="border-t border-slate-200 pt-4">
          <button type="submit" class="account-login-submit w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-500 disabled:cursor-wait disabled:opacity-70">Iniciar sesión</button>
        </div>
      </form>
      <p class="account-login-switch mt-4 text-center text-sm">
        <span id="account-mode-prompt">¿No tenés una cuenta?</span>
        <button id="account-mode-switch" type="button" class="account-login-link">Registrate</button>
      </p>
      <p class="mt-4 text-center text-xs text-slate-500">Tu contraseña no se guarda en este dispositivo.</p>
    </section>`;
  document.body.append(loginModal);

  const loginForm = loginModal.querySelector('#account-login-form');
  const displayNameField = loginModal.querySelector('#account-display-name-field');
  const displayNameInput = loginModal.querySelector('#account-display-name');
  const usernameInput = loginModal.querySelector('#account-username');
  const passwordInput = loginModal.querySelector('#account-password');
  const loginError = loginModal.querySelector('#account-login-error');
  const recoveryMessage = loginModal.querySelector('#account-recovery-message');
  const forgotPasswordButton = loginModal.querySelector('#account-forgot-password');
  const modePrompt = loginModal.querySelector('#account-mode-prompt');
  const modeSwitchButton = loginModal.querySelector('#account-mode-switch');
  const title = loginModal.querySelector('#account-login-title');
  const submitButton = loginForm.querySelector('[type="submit"]');
  let isRegistering = false;
  usernameInput.focus();

  function setAuthMode(registering) {
    isRegistering = registering;
    title.textContent = registering ? 'Crear cuenta' : 'Iniciar sesión';
    displayNameField.classList.toggle('hidden', !registering);
    displayNameInput.required = registering;
    passwordInput.autocomplete = registering ? 'new-password' : 'current-password';
    passwordInput.minLength = registering ? 12 : 0;
    forgotPasswordButton.parentElement.classList.toggle('hidden', registering);
    modePrompt.textContent = registering ? '¿Ya tenés una cuenta?' : '¿No tenés una cuenta?';
    modeSwitchButton.textContent = registering ? 'Iniciá sesión' : 'Registrate';
    submitButton.textContent = registering ? 'Crear cuenta' : 'Iniciar sesión';
    loginError.classList.add('hidden');
    recoveryMessage.classList.add('hidden');
  }

  function setMenuOpen(open) {
    accountMenu.classList.toggle('hidden', !open);
    accountButton.setAttribute('aria-expanded', String(open));
  }

  function setProfile(user) {
    const profile = {
      id: typeof user.id === 'number' && Number.isFinite(user.id) ? String(user.id) : user.id,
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
    if (accountDisplay) accountDisplay.textContent = profile.nombre_mostrar;
    accountButton.setAttribute('aria-label', `${profile.nombre_mostrar}, cuenta iniciada`);
    loginAction.classList.add('hidden');
    logoutAction.classList.remove('hidden');
    logoutAction.classList.add('flex');
    window.AAAccount = profile;
    document.documentElement.dataset.accountTheme = /^[a-z0-9_-]{1,32}$/i.test(profile.tema_color)
      ? profile.tema_color
      : 'blue';
    window.dispatchEvent(new CustomEvent('aa:account-loaded', { detail: profile }));
    closeLoginModal(accountButton);
  }

  function clearProfile() {
    localStorage.removeItem(ACCOUNT_TOKEN_KEY);
    accountName.textContent = 'AA Sublimaciones';
    accountSubtitle.textContent = 'Sin iniciar sesión';
    if (accountDisplay) accountDisplay.textContent = 'Usuario Admin';
    accountButton.setAttribute('aria-label', 'AA Sublimaciones, iniciar sesión');
    loginAction.classList.remove('hidden');
    logoutAction.classList.add('hidden');
    logoutAction.classList.remove('flex');
    delete document.documentElement.dataset.accountTheme;
    window.AAAccount = null;
    window.dispatchEvent(new CustomEvent('aa:account-logout'));
    showLoginModal();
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

  function getApiUrl() {
    const savedUrl = localStorage.getItem(CLOUD_API_URL_KEY) ||
      localStorage.getItem(API_URL_KEY) ||
      (['http:', 'https:'].includes(window.location.protocol) ? window.location.origin : DEFAULT_API_URL);
    return normalizeApiUrl(savedUrl);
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

  function showLoginModal(message = '') {
    loginModal.classList.remove('hidden');
    loginModal.classList.add('flex');
    loginModal.setAttribute('aria-hidden', 'false');
    loginError.textContent = message;
    loginError.classList.toggle('hidden', !message);
    usernameInput.focus();
  }

  function closeLoginModal(returnFocus = loginAction) {
    loginModal.classList.add('hidden');
    loginModal.classList.remove('flex');
    loginModal.setAttribute('aria-hidden', 'true');
    returnFocus?.focus();
  }

  accountButton.addEventListener('click', () => {
    setMenuOpen(accountMenu.classList.contains('hidden'));
  });

  modeSwitchButton.addEventListener('click', () => {
    setAuthMode(!isRegistering);
    (isRegistering ? displayNameInput : usernameInput).focus();
  });

  forgotPasswordButton.addEventListener('click', () => {
    recoveryMessage.classList.toggle('hidden');
  });

  loginAction.addEventListener('click', () => {
    setMenuOpen(false);
    showLoginModal();
  });

  logoutAction.addEventListener('click', () => {
    clearProfile();
    setMenuOpen(false);
  });

  document.addEventListener('click', event => {
    if (!accountButton.contains(event.target) && !accountMenu.contains(event.target)) setMenuOpen(false);
  });

  loginModal.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.preventDefault();
    if (event.key !== 'Tab') return;
    const focusable = isRegistering
      ? [displayNameInput, usernameInput, passwordInput, modeSwitchButton, submitButton]
      : [usernameInput, passwordInput, forgotPasswordButton, modeSwitchButton, submitButton];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    submitButton.disabled = true;
    submitButton.textContent = isRegistering ? 'Creando cuenta…' : 'Ingresando…';
    loginError.textContent = '';
    loginError.classList.add('hidden');
    recoveryMessage.classList.add('hidden');
    const password = passwordInput.value;
    passwordInput.value = '';

    try {
      const apiUrl = getApiUrl();
      const username = usernameInput.value.trim();
      if (!username || !password) throw new Error('Ingresá tu nombre de usuario y contraseña.');
      if (isRegistering && password.length < 12) {
        throw new Error('La contraseña debe tener al menos 12 caracteres.');
      }

      const request = isRegistering
        ? fetch(`${apiUrl}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username,
            password,
            nombre_mostrar: displayNameInput.value.trim()
          })
        })
        : fetch(`${apiUrl}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
      const result = await readJsonResponse(await request);
      if (typeof result.token !== 'string' || !result.token) {
        throw new Error('El servidor no devolvió un token de sesión válido.');
      }

      const profile = await fetchProfile(apiUrl, result.token);
      localStorage.setItem(API_URL_KEY, apiUrl);
      localStorage.setItem(ACCOUNT_TOKEN_KEY, result.token);
      setProfile(profile);
    } catch (error) {
      console.error('No se pudo iniciar sesión en AA Sublimaciones:', error);
      loginError.textContent = error.message || 'No se pudo iniciar sesión.';
      loginError.classList.remove('hidden');
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = isRegistering ? 'Crear cuenta' : 'Iniciar sesión';
    }
  });

  async function restoreAccountSession() {
    const token = localStorage.getItem(ACCOUNT_TOKEN_KEY);
    if (!token) {
      showLoginModal();
      return;
    }
    try {
      const apiUrl = getApiUrl();
      setProfile(await fetchProfile(apiUrl, token));
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        clearProfile();
        showLoginModal('Tu sesión venció. Iniciá sesión nuevamente.');
        return;
      }
      console.error('No se pudo restaurar la sesión de usuario:', error);
      accountSubtitle.textContent = 'Sin conexión al servidor';
      showLoginModal('No se pudo validar la sesión guardada. Revisá tu conexión o volvé a iniciar sesión.');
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
