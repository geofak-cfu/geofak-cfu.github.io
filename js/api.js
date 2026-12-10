/**
 * Клиент API геофака → Google Apps Script
 * 1) Задеплойте GAS Web App
 * 2) Вставьте URL ниже
 * 3) Подключите: <script src="js/api.js"></script>
 */
(function (global) {
  const GAS_URL = 'https://script.google.com/macros/s/AKfycbyMIcTQl6ojVFi941nBbU-0abDHW4oB0os00nsb2hUkV-pWVyTJ8KDkIUkM0LjxFEsN/exec'; // <-- после деплоя

  const TOKEN_KEY = 'geofak_gas_token';

  function getToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (_) { return ''; }
  }
  function setToken(t) {
    try {
      if (t) sessionStorage.setItem(TOKEN_KEY, t);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch (_) {}
  }

  async function call(action, payload) {
    if (!GAS_URL || GAS_URL.indexOf('PASTE_') === 0) {
      throw new Error('Не задан URL Google Apps Script (js/api.js → GAS_URL)');
    }
    const body = Object.assign({ action: action }, payload || {});
    if (!body.token && getToken()) body.token = getToken();

    const res = await fetch(GAS_URL, {
      method: 'POST',
      // text/plain — проще для GAS, без preflight CORS в части случаев
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      throw new Error('HTTP ' + res.status);
    }
    const data = await res.json();
    if (!data || data.ok === false) {
      const err = new Error((data && data.message) || 'Ошибка API');
      err.code = data && data.error;
      throw err;
    }
    return data.data;
  }

  async function login(password) {
    const data = await call('auth.login', { password: password });
    setToken(data.token);
    return data;
  }

  function logout() {
    setToken('');
  }

  function isLoggedIn() {
    return !!getToken();
  }

  async function listAlbums() {
    const data = await call('albums.list');
    return (data && data.items) || [];
  }

  async function saveAlbum(album, media) {
    const data = await call('albums.save', { album: album, media: media || [] });
    return data;
  }

  async function deleteAlbum(id) {
    return call('albums.delete', { id: id });
  }

  /**
   * file — File/Blob из input
   */
  async function uploadAlbumPhoto(albumId, file, asCover) {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    const dataBase64 = btoa(binary);
    return call('media.upload', {
      albumId: albumId,
      filename: file.name || 'photo.jpg',
      mimeType: file.type || 'image/jpeg',
      dataBase64: dataBase64,
      asCover: !!asCover
    });
  }

  async function listContent(table) {
    const data = await call('content.list', { table: table });
    return (data && data.items) || [];
  }

  async function saveAllContent(table, items) {
    const data = await call('content.saveAll', { table: table, items: items });
    return (data && data.items) || [];
  }

  async function upsertContent(table, item) {
    return call('content.upsert', { table: table, item: item });
  }

  async function deleteContent(table, id) {
    return call('content.delete', { table: table, id: id });
  }

  global.GeofakAPI = {
    call: call,
    login: login,
    logout: logout,
    isLoggedIn: isLoggedIn,
    getToken: getToken,
    listAlbums: listAlbums,
    saveAlbum: saveAlbum,
    deleteAlbum: deleteAlbum,
    uploadAlbumPhoto: uploadAlbumPhoto,
    listContent: listContent,
    saveAllContent: saveAllContent,
    upsertContent: upsertContent,
    deleteContent: deleteContent,
    GAS_URL: GAS_URL
  };
})(window);
