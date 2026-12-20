(function (root) {
  'use strict';

  var STORAGE_KEYS = {
    PROFILE: 'lumimap_profile',
    CONSENT: 'lumimap_consent_v1',
    THEME: 'lumimap_theme',
    LANG: 'lumimap_lang'
  };

  var I18N = {
    ja: {
      brandTitle: '室内明暗・グレア疑似カラーマップ',
      brandSub: 'Room Luminance Map v0.1.0',
      overviewTitle: '概要・用途',
      overviewDesc: 'カメラ映像や室内写真から、1画面内の相対輝度ヒートマップ・断面プロファイル・グレア（高輝度）面積率をブラウザ内だけで可視化します。',
      feat1: 'Inferno / サーモ(Jet) / グレア強調の疑似カラー表示',
      feat2: '水平・垂直・任意ライン上の輝度断面グラフとヒストグラム',
      feat3: '完全ローカル処理（映像や画像は外部へ一切送信されません）',
      disclaimerHtml: '<strong>注意（相対輝度ツール）：</strong>スマホのカメラは自動露出（AE）が働くため、絶対照度（lx）や絶対輝度（cd/m²）の測定器ではありません。1画面内の明暗バランス・コントラスト比・グレア傾向の参考可視化としてご利用ください。',
      consentTitle: '利用規約・プライバシー同意',
      termsLink: '利用規約を読む',
      privacyLink: 'プライバシーポリシーを読む',
      consentLabel: '利用規約（相対輝度参考ツールの免責）とプライバシーポリシーに同意します',
      startCheckBtn: 'カメラチェック開始',
      diagTitle: '環境・カメラ診断',
      stepHttps: 'HTTPS / セキュアコンテキスト',
      stepApi: 'カメラAPI（getUserMedia）',
      stepCamera: '背面カメラ起動・フレーム取得',
      badgeIdle: '未実行',
      badgeRunning: '確認中...',
      badgeOk: 'OK',
      badgeWarn: '注意',
      badgeFail: '不可',
      goLiveBtn: '計測画面へ進む（カメラモード）',
      goPhotoBtn: '写真解析モードで進む（PC・画像読込）',
      goDemoBtn: 'デモ画像ですぐ試す',
      statusWaiting: '利用規約に同意して「カメラチェック開始」を押すか、写真解析モードで開始できます。',
      statusRunning: 'カメラ権限と解像度を確認しています...',
      statusOk: '背面カメラの動作確認が完了しました。ストリームは安全に解放済みです。',
      statusNoCamera: 'カメラを利用できませんでした。写真解析モードまたはデモ画像で全解析機能を利用できます。',
      httpsOk: '安全な接続（HTTPS または localhost）',
      httpsFail: 'HTTP接続ではカメラAPIが制限されます（HTTPSまたはlocalhostが必要）',
      apiOk: 'navigator.mediaDevices.getUserMedia 利用可能',
      apiFail: 'このブラウザはカメラAPIに対応していません',
      errDenied: 'カメラ権限が拒否されました。ブラウザ設定で許可するか写真解析モードをご利用ください。',
      errNotFound: 'カメラが見つかりませんでした（PCなど）。写真解析モードをご利用ください。',
      errInUse: 'カメラが他のアプリで使用中です。他アプリを終了して再試行してください。',
      errGeneric: 'カメラの起動に失敗しました。写真解析モードをご利用ください。',
      langBtn: 'EN'
    },
    en: {
      brandTitle: 'Room Luminance Map',
      brandSub: 'Relative Luminance & Glare Analyzer v0.1.0',
      overviewTitle: 'Overview',
      overviewDesc: 'Visualize relative luminance heatmaps, cross-section profiles, and glare area ratios from your camera or room photos—100% locally in your browser.',
      feat1: 'Inferno, Jet (Thermo), and Glare-Highlight pseudocolor maps',
      feat2: 'Interactive horizontal, vertical, and custom line luminance profiles & histograms',
      feat3: '100% on-device processing (no video or photos are ever uploaded)',
      disclaimerHtml: '<strong>Notice (Relative Luminance Tool):</strong> Because browser cameras apply automatic exposure (AE), this tool does NOT measure absolute illuminance (lux) or luminance (cd/m²). Use it as a visual reference for contrast balance and glare distribution within a single frame.',
      consentTitle: 'Terms & Privacy Consent',
      termsLink: 'Read Terms of Use',
      privacyLink: 'Read Privacy Policy',
      consentLabel: 'I agree to the Terms of Use (relative luminance reference disclaimer) and Privacy Policy',
      startCheckBtn: 'Start Camera Check',
      diagTitle: 'Environment & Camera Diagnostics',
      stepHttps: 'HTTPS / Secure Context',
      stepApi: 'Camera API (getUserMedia)',
      stepCamera: 'Rear Camera & Frame Capture',
      badgeIdle: 'Idle',
      badgeRunning: 'Checking...',
      badgeOk: 'OK',
      badgeWarn: 'Warn',
      badgeFail: 'Fail',
      goLiveBtn: 'Open Measurement View (Camera)',
      goPhotoBtn: 'Open Photo Analysis Mode (PC / File)',
      goDemoBtn: 'Try Instantly with Demo Room',
      statusWaiting: 'Accept the terms and tap "Start Camera Check", or proceed directly in Photo / Demo mode.',
      statusRunning: 'Checking camera permission and resolution...',
      statusOk: 'Rear camera check succeeded. Camera stream has been cleanly released.',
      statusNoCamera: 'Camera is unavailable. You can still use Photo Analysis Mode or the built-in Demo Room.',
      httpsOk: 'Secure context (HTTPS or localhost)',
      httpsFail: 'Camera access requires HTTPS or localhost',
      apiOk: 'navigator.mediaDevices.getUserMedia is available',
      apiFail: 'Camera API is not supported in this browser',
      errDenied: 'Camera permission denied. Allow access in browser settings or use Photo Mode.',
      errNotFound: 'No camera device found. Use Photo Analysis Mode or Demo Room.',
      errInUse: 'Camera is busy in another app. Close other apps and retry.',
      errGeneric: 'Failed to start camera. Use Photo Analysis Mode instead.',
      langBtn: '日本語'
    }
  };

  function checkSecureContext(loc, isSecureContextFlag) {
    if (typeof isSecureContextFlag === 'boolean' && isSecureContextFlag) {
      return { ok: true, reason: 'secureContext' };
    }
    if (!loc) {
      return { ok: false, reason: 'noLocation' };
    }
    var proto = String(loc.protocol || '');
    var host = String(loc.hostname || '');
    var isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    if (proto === 'https:' || isLocal) {
      return { ok: true, reason: proto === 'https:' ? 'https' : 'localhost' };
    }
    return { ok: false, reason: 'insecureProtocol' };
  }

  function classifyCameraError(err) {
    var name = err && err.name ? String(err.name) : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      return { code: 'denied', messageKey: 'errDenied' };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
      return { code: 'not_found', messageKey: 'errNotFound' };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
      return { code: 'in_use', messageKey: 'errInUse' };
    }
    return { code: 'unknown', messageKey: 'errGeneric' };
  }

  function buildProfile(params) {
    var p = params || {};
    var width = Number(p.width) || 0;
    var height = Number(p.height) || 0;
    return {
      version: 1,
      checkedAt: p.checkedAt || new Date().toISOString(),
      secureContext: Boolean(p.secureContext),
      cameraSupported: Boolean(p.cameraSupported),
      cameraReady: Boolean(p.cameraReady),
      facingMode: p.facingMode || 'environment',
      width: width,
      height: height,
      aspectRatio: height > 0 ? Number((width / height).toFixed(3)) : null,
      deviceLabel: p.deviceLabel || '',
      errorCode: p.errorCode || null,
      recommendedMode: p.cameraReady ? 'camera' : 'photo'
    };
  }

  function saveProfile(profile, storage) {
    var store = storage || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    if (!store) return false;
    try {
      store.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function loadProfile(storage) {
    var store = storage || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    if (!store) return null;
    try {
      var raw = store.getItem(STORAGE_KEYS.PROFILE);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_e) {
      return null;
    }
  }

  function stopStreamTracks(stream) {
    if (!stream || typeof stream.getTracks !== 'function') return 0;
    var tracks = stream.getTracks();
    var count = 0;
    for (var i = 0; i < tracks.length; i++) {
      if (tracks[i] && typeof tracks[i].stop === 'function') {
        tracks[i].stop();
        count++;
      }
    }
    return count;
  }

  async function runCameraDiagnostics(deps) {
    var env = deps || {};
    var loc = env.location || (typeof window !== 'undefined' ? window.location : null);
    var isSecure = typeof env.isSecureContext === 'boolean'
      ? env.isSecureContext
      : (typeof window !== 'undefined' ? window.isSecureContext : false);
    var nav = env.navigator || (typeof navigator !== 'undefined' ? navigator : null);
    var storage = env.sessionStorage || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);

    var httpsResult = checkSecureContext(loc, isSecure);
    var hasApi = Boolean(nav && nav.mediaDevices && typeof nav.mediaDevices.getUserMedia === 'function');

    if (!httpsResult.ok || !hasApi) {
      var failProfile = buildProfile({
        secureContext: httpsResult.ok,
        cameraSupported: hasApi,
        cameraReady: false,
        errorCode: !httpsResult.ok ? 'insecure_context' : 'api_unsupported'
      });
      saveProfile(failProfile, storage);
      return {
        https: httpsResult,
        api: { ok: hasApi },
        camera: { ok: false, errorCode: failProfile.errorCode, messageKey: !httpsResult.ok ? 'httpsFail' : 'apiFail' },
        profile: failProfile
      };
    }

    var stream = null;
    try {
      stream = await nav.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      var videoTrack = typeof stream.getVideoTracks === 'function' ? stream.getVideoTracks()[0] : null;
      var settings = videoTrack && typeof videoTrack.getSettings === 'function' ? videoTrack.getSettings() : {};
      var width = Number(settings.width) || 0;
      var height = Number(settings.height) || 0;

      if ((!width || !height) && typeof env.probeVideoDimensions === 'function') {
        var probed = await env.probeVideoDimensions(stream);
        if (probed) {
          width = Number(probed.width) || width;
          height = Number(probed.height) || height;
        }
      }

      var okProfile = buildProfile({
        secureContext: true,
        cameraSupported: true,
        cameraReady: true,
        facingMode: settings.facingMode || 'environment',
        width: width,
        height: height,
        deviceLabel: videoTrack && videoTrack.label ? videoTrack.label : ''
      });
      saveProfile(okProfile, storage);

      return {
        https: httpsResult,
        api: { ok: true },
        camera: { ok: true, width: width, height: height, facingMode: okProfile.facingMode },
        profile: okProfile
      };
    } catch (err) {
      var classified = classifyCameraError(err);
      var errProfile = buildProfile({
        secureContext: true,
        cameraSupported: true,
        cameraReady: false,
        errorCode: classified.code
      });
      saveProfile(errProfile, storage);
      return {
        https: httpsResult,
        api: { ok: true },
        camera: { ok: false, errorCode: classified.code, messageKey: classified.messageKey },
        profile: errProfile
      };
    } finally {
      stopStreamTracks(stream);
    }
  }

  function initDom() {
    if (typeof document === 'undefined') return;
    var startBtn = document.getElementById('startDiagBtn');
    if (!startBtn) return;

    var lang = localStorage.getItem(STORAGE_KEYS.LANG) === 'en' ? 'en' : 'ja';
    var theme = localStorage.getItem(STORAGE_KEYS.THEME) === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('lang', lang);

    var consentBox = document.getElementById('consentCheckbox');
    var themeBtn = document.getElementById('themeToggle');
    var langBtn = document.getElementById('langToggle');
    var statusBanner = document.getElementById('diagStatus');
    var goLiveBtn = document.getElementById('goLiveBtn');
    var goPhotoBtn = document.getElementById('goPhotoBtn');
    var goDemoBtn = document.getElementById('goDemoBtn');

    var savedConsent = localStorage.getItem(STORAGE_KEYS.CONSENT) === 'true';
    consentBox.checked = savedConsent;

    function t(key) {
      return (I18N[lang] && I18N[lang][key]) || I18N.ja[key] || key;
    }

    function setBadge(id, kind, textKey) {
      var el = document.getElementById(id);
      if (!el) return;
      el.className = 'badge badge-' + kind;
      el.textContent = t(textKey);
    }

    function setDetail(id, text) {
      var el = document.getElementById(id);
      if (el) el.textContent = text;
    }

    function updateConsentState() {
      var agreed = consentBox.checked;
      startBtn.disabled = !agreed;
      goPhotoBtn.classList.toggle('disabled-link', !agreed);
      goPhotoBtn.setAttribute('aria-disabled', agreed ? 'false' : 'true');
      goDemoBtn.setAttribute('aria-disabled', agreed ? 'false' : 'true');
      if (!agreed) {
        goLiveBtn.classList.add('hidden');
      }
    }

    function applyTranslations() {
      document.documentElement.setAttribute('lang', lang);
      var nodes = document.querySelectorAll('[data-i18n]');
      for (var i = 0; i < nodes.length; i++) {
        var key = nodes[i].getAttribute('data-i18n');
        nodes[i].textContent = t(key);
      }
      var htmlNodes = document.querySelectorAll('[data-i18n-html]');
      for (var j = 0; j < htmlNodes.length; j++) {
        var hKey = htmlNodes[j].getAttribute('data-i18n-html');
        htmlNodes[j].innerHTML = t(hKey);
      }
      if (langBtn) langBtn.textContent = t('langBtn');
      if (themeBtn) themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
      if (statusBanner && !statusBanner.dataset.state) {
        statusBanner.textContent = t('statusWaiting');
      }
    }

    function probeVideoDimensions(stream) {
      return new Promise(function (resolve) {
        var video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.srcObject = stream;
        var done = false;
        var timer = setTimeout(function () {
          if (!done) {
            done = true;
            video.srcObject = null;
            resolve({ width: video.videoWidth || 0, height: video.videoHeight || 0 });
          }
        }, 1500);
        video.onloadedmetadata = function () {
          if (!done) {
            done = true;
            clearTimeout(timer);
            var res = { width: video.videoWidth || 0, height: video.videoHeight || 0 };
            video.srcObject = null;
            resolve(res);
          }
        };
        video.play().catch(function () {});
      });
    }

    consentBox.addEventListener('change', function () {
      localStorage.setItem(STORAGE_KEYS.CONSENT, consentBox.checked ? 'true' : 'false');
      updateConsentState();
    });

    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        theme = theme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(STORAGE_KEYS.THEME, theme);
        themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
      });
    }

    if (langBtn) {
      langBtn.addEventListener('click', function () {
        lang = lang === 'ja' ? 'en' : 'ja';
        localStorage.setItem(STORAGE_KEYS.LANG, lang);
        applyTranslations();
      });
    }

    function guardNavigation(e) {
      if (!consentBox.checked) {
        e.preventDefault();
        consentBox.focus();
        statusBanner.className = 'status-banner warn';
        statusBanner.textContent = t('statusWaiting');
      }
    }
    goPhotoBtn.addEventListener('click', guardNavigation);
    goDemoBtn.addEventListener('click', guardNavigation);
    goLiveBtn.addEventListener('click', guardNavigation);

    startBtn.addEventListener('click', async function () {
      if (!consentBox.checked) return;
      startBtn.disabled = true;
      setBadge('badgeHttps', 'idle', 'badgeRunning');
      setBadge('badgeApi', 'idle', 'badgeRunning');
      setBadge('badgeCamera', 'idle', 'badgeRunning');
      statusBanner.dataset.state = 'running';
      statusBanner.className = 'status-banner';
      statusBanner.textContent = t('statusRunning');

      var result = await runCameraDiagnostics({
        probeVideoDimensions: probeVideoDimensions
      });

      setBadge('badgeHttps', result.https.ok ? 'ok' : 'fail', result.https.ok ? 'badgeOk' : 'badgeFail');
      setDetail('detailHttps', result.https.ok ? t('httpsOk') : t('httpsFail'));

      setBadge('badgeApi', result.api.ok ? 'ok' : 'fail', result.api.ok ? 'badgeOk' : 'badgeFail');
      setDetail('detailApi', result.api.ok ? t('apiOk') : t('apiFail'));

      if (result.camera.ok) {
        setBadge('badgeCamera', 'ok', 'badgeOk');
        var dimText = result.camera.width && result.camera.height
          ? result.camera.width + ' × ' + result.camera.height + ' (' + result.camera.facingMode + ')'
          : result.camera.facingMode;
        setDetail('detailCamera', dimText);
        statusBanner.dataset.state = 'ok';
        statusBanner.className = 'status-banner ok';
        statusBanner.textContent = t('statusOk');
        goLiveBtn.classList.remove('hidden');
      } else {
        setBadge('badgeCamera', 'warn', 'badgeWarn');
        setDetail('detailCamera', t(result.camera.messageKey || 'errGeneric'));
        statusBanner.dataset.state = 'fail';
        statusBanner.className = 'status-banner warn';
        statusBanner.textContent = t('statusNoCamera');
        goLiveBtn.classList.add('hidden');
      }

      startBtn.disabled = !consentBox.checked;
    });

    applyTranslations();
    updateConsentState();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initDom);
    } else {
      initDom();
    }
  }

  var api = {
    STORAGE_KEYS: STORAGE_KEYS,
    I18N: I18N,
    checkSecureContext: checkSecureContext,
    classifyCameraError: classifyCameraError,
    buildProfile: buildProfile,
    saveProfile: saveProfile,
    loadProfile: loadProfile,
    stopStreamTracks: stopStreamTracks,
    runCameraDiagnostics: runCameraDiagnostics
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LumiDiagnostics = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
