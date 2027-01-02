// Firebase sign-in. The app works fully without it, so nothing here may block the stories.
(() => {
  'use strict';

  const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
  const config = window.LAMBFOLD_FIREBASE || {};
  const enabled = Boolean(config.apiKey && config.authDomain);
  let sdk = null;
  let auth = null;
  let loading = null;
  let app = null;
  let store = null;

  const api = window.LambAuth = { enabled, status: enabled ? 'loading' : 'off', user: null };
  const announce = () => window.dispatchEvent(new Event('lambfold-auth'));

  function load() {
    if (!enabled || auth) return Promise.resolve();
    return loading ||= (async () => {
      try {
        const [appSdk, authSdk] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]);
        sdk = authSdk;
        app = appSdk.initializeApp(config);
        auth = sdk.getAuth(app);
        auth.languageCode = document.documentElement.lang.startsWith('zh') ? 'zh-TW' : 'en'; // Language of the emails it sends.
        sdk.onAuthStateChanged(auth, user => {
          api.user = user && { uid: user.uid, name: user.displayName || '', email: user.email || '', photo: user.photoURL || '', verified: user.emailVerified };
          api.status = 'ready';
          announce();
        });
      } catch (_) {
        api.status = 'offline';
        announce();
      } finally { loading = null; }
    })();
  }

  // [English, 中文]
  const MESSAGES = {
    'invalid-credential': ['That email and password don’t match. If you usually use Google, tap Continue with Google.', '電子郵件或密碼不正確。如果你平常用 Google 登入，請點「使用 Google 繼續」。'],
    'email-already-in-use': ['That email already has an account. Try signing in instead.', '這個電子郵件已經有帳號了，請直接登入。'],
    'invalid-email': ['Please check your email address.', '請檢查你的電子郵件地址。'],
    'weak-password': ['Please use at least 6 characters.', '密碼至少要 6 個字元。'],
    'password-does-not-meet-requirements': ['Please choose a stronger password.', '請換一個更安全的密碼。'],
    'too-many-requests': ['Too many tries. Wait a few minutes, then try again.', '嘗試太多次了，請過幾分鐘再試。'],
    'user-disabled': ['This account has been turned off.', '這個帳號已經停用。'],
    'network-request-failed': ['You seem to be offline. Please try again.', '你好像沒有連上網路，請再試一次。'],
    'popup-blocked': ['Your browser blocked the Google window. Allow pop-ups, then try again.', '瀏覽器擋住了 Google 視窗，請允許彈出視窗後再試。'],
    'unauthorized-domain': ['Sign-in isn’t set up for this web address yet.', '這個網址還沒有設定登入功能。'],
    'operation-not-allowed': ['This way of signing in isn’t turned on yet.', '這種登入方式還沒有開啟。'],
    other: ['Something went wrong. Please try again.', '出了點問題，請再試一次。']
  };
  MESSAGES['wrong-password'] = MESSAGES['user-not-found'] = MESSAGES['invalid-credential'];
  const problem = code => Object.assign(new Error(code), { say: MESSAGES[code] || MESSAGES.other });

  // Turns Firebase errors into something a person can act on. Closing the Google window is not an error.
  async function attempt(work) {
    if (!auth) throw problem('network-request-failed');
    try { await work(); return true; }
    catch (e) {
      const code = String(e?.code || '').replace('auth/', '');
      if (code === 'popup-closed-by-user' || code === 'cancelled-popup-request') return false;
      throw problem(code);
    }
  }

  // A popup, not a redirect: redirects lose the sign-in on Safari when the app is not on Firebase Hosting.
  api.google = () => attempt(() => {
    const provider = new sdk.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return sdk.signInWithPopup(auth, provider);
  });
  api.signIn = (email, password) => attempt(() => sdk.signInWithEmailAndPassword(auth, email, password));
  api.signUp = (email, password) => attempt(() => sdk.createUserWithEmailAndPassword(auth, email, password));
  api.reset = email => attempt(async () => {
    try { await sdk.sendPasswordResetEmail(auth, email); }
    catch (e) { if (e?.code !== 'auth/user-not-found') throw e; } // Never reveal who has an account.
  });
  api.token = () => auth.currentUser.getIdToken();
  api.signOut = () => attempt(() => sdk.signOut(auth));

  // Reads this family's Lambfold data, lets merge() decide what to store, and writes it in one step.
  // It lives at users/{uid} in the field "lambfold". Cedar, Altar and Deeper use other fields of the same record, so only that field is written.
  // What it holds is locked on this device first (see lock.js).
  api.exchange = async (uid, merge) => {
    const fs = await import(SDK + 'firebase-firestore-lite.js');
    store ||= fs.getFirestore(app);
    const ref = fs.doc(store, 'users', uid);
    if (!VLock.isOpen) await VLock.check();
    if (!VLock.isOpen) throw Object.assign(new Error('locked'), { code: 'locked' });
    await fs.runTransaction(store, async tx => {
      if (auth.currentUser?.uid !== uid) throw new Error('signed out');
      const kept = (await tx.get(ref)).data()?.lambfold, stored = await VLock.unpack('lambfold', kept) ?? undefined;
      const next = merge(stored) || (kept && !kept.e ? stored : null); // Anything still readable is locked now.
      if (next) tx.set(ref, { lambfold: await VLock.pack('lambfold', next, fs.Bytes) }, { mergeFields: ['lambfold'] });
    });
  };

  // Loaded when the Grown-ups or sign-in screen opens, or at once for someone already signed in, so the rest of the app starts faster.
  let wanted = false;
  api.load = () => {
    wanted = true;
    if (auth) auth.languageCode = document.documentElement.lang.startsWith('zh') ? 'zh-TW' : 'en';
    return load();
  };
  window.addEventListener('online', () => { if (wanted) load(); });
})();
