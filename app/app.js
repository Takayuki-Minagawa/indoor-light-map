(function (root) {
  'use strict';

  var limitsMod = (typeof module !== 'undefined' && module.exports)
    ? require('./limits.js')
    : (root.LumiLimits || {});
  var analysisMod = (typeof module !== 'undefined' && module.exports)
    ? require('./analysis.js')
    : (root.LumiAnalysis || {});
  var sensorMod = (typeof module !== 'undefined' && module.exports)
    ? require('./sensor.js')
    : (root.LumiSensor || {});
  var wakeLockMod = (typeof module !== 'undefined' && module.exports)
    ? require('./wake-lock.js')
    : (root.LumiWakeLock || {});
  var exportMod = (typeof module !== 'undefined' && module.exports)
    ? require('./export.js')
    : (root.LumiExport || {});
  var importMod = (typeof module !== 'undefined' && module.exports)
    ? require('./import.js')
    : (root.LumiImport || {});

  var LIMITS = limitsMod.LIMITS || {
    DEFAULT_ANALYSIS_SIDE: 320,
    FRAME_INTERVAL_MS: 80,
    DEFAULT_PALETTE: 'inferno',
    DEFAULT_GLARE_THRESHOLD_PCT: 90,
    DEFAULT_DARK_THRESHOLD_PCT: 10,
    DEFAULT_BLEND_PCT: 80,
    HISTOGRAM_BINS: 32,
    PROFILE_SAMPLES: 100,
    DEMO_WIDTH: 320,
    DEMO_HEIGHT: 240,
    STORAGE_KEYS: {
      THEME: 'lumimap_theme',
      LANG: 'lumimap_lang'
    }
  };

  var I18N = {
    ja: {
      appTitle: '室内明暗・グレアマップ',
      langBtn: 'EN',
      statusIdle: '待機中（カメラ・写真・デモを選択）',
      statusLive: 'カメラ計測中 (LIVE)',
      statusHold: 'HOLD中（静止画解析）',
      statusPhoto: '写真解析モード',
      statusDemo: 'デモ画像解析中',
      statusJson: 'JSONレポート閲覧中',
      statusPausedBg: 'バックグラウンド移行のためカメラを安全停止しました',
      statusCamStarting: '背面カメラを起動中...',
      statusCamErrorDenied: 'カメラ権限が拒否されました（写真/デモをご利用ください）',
      statusCamErrorNotFound: 'カメラが見つかりません（写真/デモをご利用ください）',
      statusCamErrorInUse: 'カメラが他アプリで使用中です',
      statusCamErrorGeneric: 'カメラ起動に失敗しました（写真/デモをご利用ください）',
      statusExportDone: 'ファイルを保存しました',
      statusShareUnsupported: 'このブラウザはファイル共有非対応のためPNG保存を実行しました',
      statusImportError: 'ファイルの読み込みに失敗しました',
      viewportPrompt: 'カメラを開始するか、写真・デモ画像を読み込んでください',
      dragHint: '画面ドラッグで断面移動',
      legendDark: '0% (暗)',
      legendBright: '100% (相対高輝度)',
      btnStartCamera: 'カメラ開始',
      btnStopCamera: 'カメラ停止',
      btnHold: 'HOLD（静止）',
      btnResume: 'HOLD解除',
      btnLoadPhoto: '写真読込',
      btnDemo: 'デモ画像で試す',
      btnDemoShort: 'デモ画像',
      btnPinBefore: '比較ピン留め',
      btnRepinBefore: '基準を更新',
      btnClear: '解除',
      kpiMean: '平均相対輝度',
      kpiContrast: '明暗比 (P95 / P05)',
      kpiGlare: 'グレア面積率',
      kpiDark: '暗部面積率',
      compareTitle: 'Before / After 差分（現在 − 基準）',
      controlsTitle: 'カラーマップ・断面設定',
      palInferno: 'Inferno',
      palJet: 'サーモ (Jet)',
      palGlare: 'グレア強調',
      lineH: '水平断面',
      lineV: '垂直断面',
      lineCustom: '任意ライン',
      lblLinePos: '断面位置',
      lblLineCustom: '任意ライン (画面ドラッグ)',
      lblGlareThreshold: 'グレア閾値',
      lblBlend: 'ヒートマップ合成率',
      lblLinearGamma: '線形相対輝度 (sRGB逆補正)',
      lblHatch: 'グレア斜線表示（色覚配慮）',
      tabProfile: '断面輝度プロファイル',
      tabHistogram: '輝度ヒストグラム',
      chartProfileDataset: '断面相対輝度 (%)',
      chartGlareLine: 'グレア閾値 (%)',
      chartHistDataset: '画素割合 (%)',
      chartAxisPos: 'ライン位置 (%)',
      chartAxisLum: '相対輝度 (%)',
      chartAxisBin: '輝度帯 (%)',
      chartAxisRatio: '面積比 (%)',
      exportTitle: '保存・エクスポート・JSON読込',
      memoPlaceholder: 'メモ（例：南窓ブラインド開・デスク面）',
      btnExportPng: 'PNG画像保存',
      btnExportCsv: '断面CSV保存',
      btnExportJson: 'JSON保存',
      btnExportZip: 'ZIP一括保存',
      btnShare: '共有 (Web Share)',
      btnImportJson: 'JSON読込（閲覧）',
      disclaimerShort: '※ ブラウザカメラは自動露出（AE）が動作するため、絶対照度（lx）・絶対輝度（cd/m²）ではなく「1画面内の相対的な明暗分布・グレア傾向」を示す参考値です。',
      helpTitle: '使い方・簡易マニュアル',
      helpBodyHtml:
        '<h3>1. 基本的な使い方</h3>' +
        '<ol>' +
        '<li><strong>カメラ開始</strong>：背面カメラ映像をリアルタイムで相対輝度ヒートマップ化します。PCや撮影済み画像を使う場合は<strong>写真読込</strong>、動作確認は<strong>デモ画像</strong>を押してください。</li>' +
        '<li><strong>HOLD（静止）</strong>：気になる瞬間を静止画固定し、カラーマップ・グレア閾値・断面ラインをじっくり変更して分析できます。</li>' +
        '<li><strong>断面プロファイル操作</strong>：水平・垂直・任意ラインを選び、スライダーまたはヒートマップ画面を直接ドラッグすると、ライン上の明るさ分布が下のグラフに反映されます。</li>' +
        '<li><strong>Before / After比較</strong>：「比較ピン留め」を押すと現在のKPIを基準保存し、ブラインド開閉や照明ON/OFF前後の差分（ΔMean / ΔRatio / ΔGlare）を確認できます。</li>' +
        '</ol>' +
        '<h3>2. カラーマップと指標の見方</h3>' +
        '<ul>' +
        '<li><strong>Inferno（既定）</strong>：暗部（黒〜紫）から明部（橙〜黄白）まで知覚均等に表現します。</li>' +
        '<li><strong>サーモ (Jet)</strong>：青〜緑〜黄〜赤のサーモグラフィ風表示です。</li>' +
        '<li><strong>グレア強調</strong>：元映像をグレースケール化し、設定したグレア閾値以上をマゼンタ＋斜線で強調します。</li>' +
        '<li><strong>明暗比 (P95/P05)</strong>：上位5%輝度と下位5%輝度の比。値が大きいほど画面内の明暗差（コントラスト）が激しいことを示します。</li>' +
        '<li><strong>線形相対輝度 (sRGB逆補正)</strong>：ONにするとディスプレイ用ガンマ（約2.2）を逆補正し、光量比に近い参考値を算出します。</li>' +
        '</ul>' +
        '<h3>3. 保存・プライバシー</h3>' +
        '<p>PNG画像・断面CSV・サマリーJSON・ZIP一括保存に対応しています。映像・画像解析はすべてブラウザ内（オンデバイス）で完結し、外部サーバーへ送信されません。</p>' +
        '<div class="modal-disclaimer">' +
        '<strong>重要な免責（絶対照度計ではありません）：</strong><br>' +
        'スマートフォンやPCのカメラは自動露出（AE）・自動ホワイトバランス（AWB）が動作するため、本アプリは<strong>絶対照度（lx）や絶対輝度（cd/m²）を測る校正済み計測器ではありません</strong>。' +
        '1画面内の相対的な明暗バランス・昼光減衰・白飛び（グレア）箇所の把握を目的とした参考ツールとしてご利用ください。また、太陽など強烈な光源にカメラを直接向けないでください。' +
        '</div>'
    },
    en: {
      appTitle: 'Room Luminance Map',
      langBtn: '日本語',
      statusIdle: 'Idle (Start camera, load photo, or try demo)',
      statusLive: 'Live Camera Analysis',
      statusHold: 'HOLD (Frozen Frame)',
      statusPhoto: 'Photo Analysis Mode',
      statusDemo: 'Demo Room Analysis',
      statusJson: 'Viewing Imported JSON Report',
      statusPausedBg: 'Camera stopped safely because tab went to background',
      statusCamStarting: 'Starting rear camera...',
      statusCamErrorDenied: 'Camera permission denied (use Photo or Demo mode)',
      statusCamErrorNotFound: 'No camera found (use Photo or Demo mode)',
      statusCamErrorInUse: 'Camera is currently in use by another app',
      statusCamErrorGeneric: 'Unable to start camera (use Photo or Demo mode)',
      statusExportDone: 'File exported',
      statusShareUnsupported: 'Web Share files unsupported here; downloaded PNG instead',
      statusImportError: 'Failed to load file',
      viewportPrompt: 'Start camera, upload a room photo, or try the built-in Demo Room',
      dragHint: 'Drag on canvas to move line',
      legendDark: '0% (Dark)',
      legendBright: '100% (Rel. Bright)',
      btnStartCamera: 'Start Camera',
      btnStopCamera: 'Stop Camera',
      btnHold: 'HOLD (Freeze)',
      btnResume: 'Resume Live',
      btnLoadPhoto: 'Load Photo',
      btnDemo: 'Try Demo Room',
      btnDemoShort: 'Demo Room',
      btnPinBefore: 'Pin Baseline',
      btnRepinBefore: 'Update Pin',
      btnClear: 'Clear',
      kpiMean: 'Mean Rel. Luminance',
      kpiContrast: 'Contrast (P95 / P05)',
      kpiGlare: 'Glare Area',
      kpiDark: 'Dark Area',
      compareTitle: 'Before / After Delta (Current − Baseline)',
      controlsTitle: 'Colormap & Cross-Section Settings',
      palInferno: 'Inferno',
      palJet: 'Thermo (Jet)',
      palGlare: 'Glare Focus',
      lineH: 'Horizontal',
      lineV: 'Vertical',
      lineCustom: 'Custom Line',
      lblLinePos: 'Section Position',
      lblLineCustom: 'Custom Line (Drag on Canvas)',
      lblGlareThreshold: 'Glare Threshold',
      lblBlend: 'Heatmap Blend',
      lblLinearGamma: 'Linear Luminance (sRGB Decode)',
      lblHatch: 'Glare Hatching (Color-Vision Aid)',
      tabProfile: 'Cross-Section Profile',
      tabHistogram: 'Luminance Histogram',
      chartProfileDataset: 'Cross-Section Luminance (%)',
      chartGlareLine: 'Glare Threshold (%)',
      chartHistDataset: 'Pixel Area (%)',
      chartAxisPos: 'Line Position (%)',
      chartAxisLum: 'Relative Luminance (%)',
      chartAxisBin: 'Luminance Bin (%)',
      chartAxisRatio: 'Area Ratio (%)',
      exportTitle: 'Export & JSON Import',
      memoPlaceholder: 'Memo (e.g. South window blinds open, desk level)',
      btnExportPng: 'Save PNG',
      btnExportCsv: 'Save CSV',
      btnExportJson: 'Save JSON',
      btnExportZip: 'Save ZIP Bundle',
      btnShare: 'Share (Web Share)',
      btnImportJson: 'Import JSON',
      disclaimerShort: '* Browser cameras apply automatic exposure (AE). Values indicate relative luminance distribution and glare patterns within a single frame—not calibrated lux or cd/m².',
      helpTitle: 'Quick Manual & Disclaimer',
      helpBodyHtml:
        '<h3>1. How to Use</h3>' +
        '<ol>' +
        '<li><strong>Start Camera / Photo / Demo</strong>: Tap <em>Start Camera</em> for live rear-camera analysis, <em>Load Photo</em> to analyze an existing room photo on PC/mobile, or <em>Demo Room</em> to test immediately.</li>' +
        '<li><strong>HOLD (Freeze)</strong>: Freeze the current frame so you can adjust colormaps, glare threshold, and cross-section lines without holding the phone steady.</li>' +
        '<li><strong>Cross-Section Profile</strong>: Choose Horizontal, Vertical, or Custom Line, then move the slider or drag directly on the heatmap to inspect daylight falloff in the profile chart.</li>' +
        '<li><strong>Before / After Compare</strong>: Tap <em>Pin Baseline</em> before opening/closing blinds or toggling lights to see live KPI deltas (ΔMean / ΔRatio / ΔGlare).</li>' +
        '</ol>' +
        '<h3>2. Colormaps & Metrics</h3>' +
        '<ul>' +
        '<li><strong>Inferno (Default)</strong>: Perceptually uniform dark-to-bright scale (black → purple → orange → pale yellow).</li>' +
        '<li><strong>Thermo (Jet)</strong>: Classic thermal-style blue → green → yellow → red palette.</li>' +
        '<li><strong>Glare Focus</strong>: Grayscale base with regions above the glare threshold highlighted in magenta + diagonal hatching.</li>' +
        '<li><strong>Contrast (P95 / P05)</strong>: Ratio of the 95th to 5th luminance percentiles; higher values indicate stronger brightness imbalance.</li>' +
        '<li><strong>Linear Luminance</strong>: Applies inverse sRGB gamma decoding for a more physically linear contrast estimate.</li>' +
        '</ul>' +
        '<h3>3. Export & Privacy</h3>' +
        '<p>Export annotated PNGs, cross-section CSVs, JSON summaries, or a complete ZIP bundle. All image processing runs 100% locally in your browser; nothing is uploaded.</p>' +
        '<div class="modal-disclaimer">' +
        '<strong>Important Disclaimer (Not an Absolute Photometer):</strong><br>' +
        'Because smartphone and webcam browsers automatically adjust exposure (AE) and white balance (AWB), this app <strong>does NOT measure absolute illuminance (lux) or luminance (cd/m²)</strong>. ' +
        'Use it strictly as a visual reference for relative brightness balance and glare hotspots. Never point a camera directly at the sun or high-power lasers.' +
        '</div>'
    }
  };

  /**
   * Pure-ish lifecycle controller usable in both browser and Node.js unit tests.
   */
  function createLifecycleController(deps) {
    var d = deps || {};
    var sensor = d.sensor;
    var wakeLock = d.wakeLock;
    var cancelLoop = typeof d.cancelLoop === 'function' ? d.cancelLoop : function () {};
    var onStateChange = typeof d.onStateChange === 'function' ? d.onStateChange : function () {};

    var mode = 'idle'; // 'idle' | 'live' | 'hold' | 'photo' | 'demo' | 'json'
    var frozenFrame = null;

    function setMode(nextMode, info) {
      mode = nextMode;
      onStateChange({ mode: mode, info: info || null });
    }

    function enterLive() {
      setMode('live');
    }

    function enterHold(frame) {
      if (frame) frozenFrame = frame;
      cancelLoop();
      if (sensor && typeof sensor.stop === 'function') {
        sensor.stop();
      }
      if (wakeLock && typeof wakeLock.release === 'function') {
        wakeLock.release();
      }
      setMode('hold');
    }

    function enterPhoto(frame) {
      frozenFrame = frame || null;
      cancelLoop();
      if (sensor && typeof sensor.stop === 'function') {
        sensor.stop();
      }
      if (wakeLock && typeof wakeLock.release === 'function') {
        wakeLock.release();
      }
      setMode('photo');
    }

    function enterDemo(frame) {
      frozenFrame = frame || null;
      cancelLoop();
      if (sensor && typeof sensor.stop === 'function') {
        sensor.stop();
      }
      if (wakeLock && typeof wakeLock.release === 'function') {
        wakeLock.release();
      }
      setMode('demo');
    }

    function enterJsonView() {
      frozenFrame = null;
      cancelLoop();
      if (sensor && typeof sensor.stop === 'function') {
        sensor.stop();
      }
      if (wakeLock && typeof wakeLock.release === 'function') {
        wakeLock.release();
      }
      setMode('json');
    }

    function stopCameraToIdle() {
      cancelLoop();
      if (sensor && typeof sensor.stop === 'function') {
        sensor.stop();
      }
      if (wakeLock && typeof wakeLock.release === 'function') {
        wakeLock.release();
      }
      setMode(frozenFrame ? 'hold' : 'idle');
    }

    function handlePageHidden(reason) {
      cancelLoop();
      if (sensor && typeof sensor.stop === 'function') {
        sensor.stop();
      }
      if (wakeLock && typeof wakeLock.release === 'function') {
        wakeLock.release();
      }
      // Preserve HOLD / Photo / Demo / JSON state; only transition active live camera
      if (mode === 'live') {
        setMode(frozenFrame ? 'hold' : 'idle', { pausedBy: reason || 'hidden' });
      }
    }

    return {
      getMode: function () { return mode; },
      getFrozenFrame: function () { return frozenFrame; },
      setFrozenFrame: function (f) { frozenFrame = f; },
      enterLive: enterLive,
      enterHold: enterHold,
      enterPhoto: enterPhoto,
      enterDemo: enterDemo,
      enterJsonView: enterJsonView,
      stopCameraToIdle: stopCameraToIdle,
      handlePageHidden: handlePageHidden
    };
  }

  function initApp() {
    if (typeof document === 'undefined') return;
    var canvas = document.getElementById('heatmapCanvas');
    if (!canvas) return;

    var ctx = canvas.getContext('2d');
    var offscreenCanvas = document.createElement('canvas');
    var videoEl = document.getElementById('cameraVideo');

    // UI elements
    var appShell = document.getElementById('appShell');
    var langToggle = document.getElementById('langToggle');
    var themeToggle = document.getElementById('themeToggle');
    var helpOpenBtn = document.getElementById('helpOpenBtn');
    var helpModal = document.getElementById('helpModal');
    var helpCloseBtn = document.getElementById('helpCloseBtn');
    var helpModalBody = document.getElementById('helpModalBody');

    var statusDot = document.getElementById('statusDot');
    var statusText = document.getElementById('statusText');
    var resPill = document.getElementById('resPill');
    var wakeLockPill = document.getElementById('wakeLockPill');
    var viewportEmpty = document.getElementById('viewportEmpty');
    var emptyDemoBtn = document.getElementById('emptyDemoBtn');
    var colorbarStrip = document.getElementById('colorbarStrip');

    var cameraToggleBtn = document.getElementById('cameraToggleBtn');
    var holdBtn = document.getElementById('holdBtn');
    var photoLoadBtn = document.getElementById('photoLoadBtn');
    var photoFileInput = document.getElementById('photoFileInput');
    var demoBtn = document.getElementById('demoBtn');
    var pinCompareBtn = document.getElementById('pinCompareBtn');
    var clearCompareBtn = document.getElementById('clearCompareBtn');
    var compareBanner = document.getElementById('compareBanner');

    var kpiMeanVal = document.getElementById('kpiMeanVal');
    var kpiMedianSub = document.getElementById('kpiMedianSub');
    var kpiContrastVal = document.getElementById('kpiContrastVal');
    var kpiRangeSub = document.getElementById('kpiRangeSub');
    var kpiGlareCard = document.getElementById('kpiGlareCard');
    var kpiGlareVal = document.getElementById('kpiGlareVal');
    var kpiGlareSub = document.getElementById('kpiGlareSub');
    var kpiDarkVal = document.getElementById('kpiDarkVal');
    var deltaMeanEl = document.getElementById('deltaMean');
    var deltaContrastEl = document.getElementById('deltaContrast');
    var deltaGlareEl = document.getElementById('deltaGlare');

    var paletteBtns = document.querySelectorAll('[data-palette]');
    var lineModeBtns = document.querySelectorAll('[data-linemode]');
    var linePosSlider = document.getElementById('linePosSlider');
    var linePosVal = document.getElementById('linePosVal');
    var linePosRow = document.getElementById('linePosRow');
    var glareSlider = document.getElementById('glareSlider');
    var glareSliderVal = document.getElementById('glareSliderVal');
    var blendSlider = document.getElementById('blendSlider');
    var blendSliderVal = document.getElementById('blendSliderVal');
    var linearToggle = document.getElementById('linearToggle');
    var hatchToggle = document.getElementById('hatchToggle');

    var tabProfile = document.getElementById('tabProfile');
    var tabHistogram = document.getElementById('tabHistogram');
    var profileChartWrap = document.getElementById('profileChartWrap');
    var histogramChartWrap = document.getElementById('histogramChartWrap');

    var memoInput = document.getElementById('memoInput');
    var exportPngBtn = document.getElementById('exportPngBtn');
    var exportCsvBtn = document.getElementById('exportCsvBtn');
    var exportJsonBtn = document.getElementById('exportJsonBtn');
    var exportZipBtn = document.getElementById('exportZipBtn');
    var shareBtn = document.getElementById('shareBtn');
    var importJsonBtn = document.getElementById('importJsonBtn');
    var jsonFileInput = document.getElementById('jsonFileInput');

    // App State
    var lang = localStorage.getItem(LIMITS.STORAGE_KEYS.LANG) === 'en' ? 'en' : 'ja';
    var theme = localStorage.getItem(LIMITS.STORAGE_KEYS.THEME) === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('lang', lang);

    var settings = {
      palette: LIMITS.DEFAULT_PALETTE,
      glareThresholdPct: LIMITS.DEFAULT_GLARE_THRESHOLD_PCT,
      darkThresholdPct: LIMITS.DEFAULT_DARK_THRESHOLD_PCT,
      blendPct: LIMITS.DEFAULT_BLEND_PCT,
      linear: false,
      hatchGlare: true,
      line: {
        mode: 'horizontal',
        pos: 0.5,
        x0: 0.1,
        y0: 0.5,
        x1: 0.9,
        y1: 0.5
      }
    };

    var currentSource = 'idle';
    var currentFileName = null;
    var lastAnalysis = null;
    var baselineStats = null;
    var rafId = null;
    var lastFrameTs = 0;
    var activeTab = 'profile';
    var profileChart = null;
    var histogramChart = null;
    var isDraggingLine = false;
    var lastFocusedBeforeModal = null;

    var sensor = sensorMod.createCameraSensor();
    var wakeLock = wakeLockMod.createWakeLockManager({
      onStatusChange: function (st) {
        if (wakeLockPill) {
          wakeLockPill.classList.toggle('active', Boolean(st.active));
          wakeLockPill.title = st.active ? 'Wake Lock Active' : 'Wake Lock Inactive';
        }
      }
    });
    wakeLock.attach();

    function cancelLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    var lifecycle = createLifecycleController({
      sensor: sensor,
      wakeLock: wakeLock,
      cancelLoop: cancelLoop,
      onStateChange: function (evt) {
        updateButtonsForMode(evt.mode);
        if (evt.info && evt.info.pausedBy) {
          setStatus('hold', t('statusPausedBg'));
        }
      }
    });

    function t(key) {
      return (I18N[lang] && I18N[lang][key]) || I18N.ja[key] || key;
    }

    function setStatus(dotKind, message) {
      statusDot.className = 'status-dot ' + (dotKind || '');
      statusText.textContent = message;
    }

    function updateButtonsForMode(mode) {
      var isLive = mode === 'live';
      var isHold = mode === 'hold';
      var hasAnalysis = Boolean(lastAnalysis);

      cameraToggleBtn.textContent = isLive ? t('btnStopCamera') : t('btnStartCamera');
      cameraToggleBtn.classList.toggle('btn-danger', isLive);
      cameraToggleBtn.classList.toggle('btn-primary', !isLive);

      holdBtn.disabled = !(isLive || (isHold && lifecycle.getFrozenFrame()));
      holdBtn.textContent = isHold ? t('btnResume') : t('btnHold');
      holdBtn.classList.toggle('btn-warn', isHold);

      pinCompareBtn.disabled = !hasAnalysis;
      pinCompareBtn.textContent = baselineStats ? t('btnRepinBefore') : t('btnPinBefore');

      exportPngBtn.disabled = !(hasAnalysis && mode !== 'json');
      exportCsvBtn.disabled = !hasAnalysis;
      exportJsonBtn.disabled = !hasAnalysis;
      exportZipBtn.disabled = !hasAnalysis;
      shareBtn.disabled = !(hasAnalysis && mode !== 'json');
    }

    function getChartPalette() {
      var isLight = theme === 'light';
      return {
        text: isLight ? '#0f172a' : '#cbd5e1',
        grid: isLight ? 'rgba(15, 23, 42, 0.10)' : 'rgba(203, 213, 225, 0.14)',
        accent: isLight ? '#007ea7' : '#00b4d8',
        accentFill: isLight ? 'rgba(0, 126, 167, 0.16)' : 'rgba(0, 180, 216, 0.18)',
        danger: '#e63946',
        warn: '#e9c46a',
        darkBar: isLight ? '#475569' : '#64748b'
      };
    }

    function initCharts() {
      if (typeof root.Chart === 'undefined') return;
      var c = getChartPalette();

      var pCanvas = document.getElementById('profileChart');
      if (pCanvas && !profileChart) {
        profileChart = new root.Chart(pCanvas.getContext('2d'), {
          type: 'line',
          data: {
            labels: [],
            datasets: [
              {
                label: t('chartProfileDataset'),
                data: [],
                borderColor: c.accent,
                backgroundColor: c.accentFill,
                borderWidth: 2,
                pointRadius: 0,
                fill: true,
                tension: 0.18
              },
              {
                label: t('chartGlareLine'),
                data: [],
                borderColor: c.danger,
                borderWidth: 1.5,
                borderDash: [6, 4],
                pointRadius: 0,
                fill: false
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
              legend: {
                display: true,
                labels: { color: c.text, boxWidth: 14, font: { size: 11 } }
              }
            },
            scales: {
              x: {
                title: { display: true, text: t('chartAxisPos'), color: c.text, font: { size: 11 } },
                ticks: { color: c.text, maxTicksLimit: 6, font: { size: 10 } },
                grid: { color: c.grid }
              },
              y: {
                min: 0,
                max: 100,
                title: { display: true, text: t('chartAxisLum'), color: c.text, font: { size: 11 } },
                ticks: { color: c.text, stepSize: 20, font: { size: 10 } },
                grid: { color: c.grid }
              }
            }
          }
        });
      }

      var hCanvas = document.getElementById('histogramChart');
      if (hCanvas && !histogramChart) {
        histogramChart = new root.Chart(hCanvas.getContext('2d'), {
          type: 'bar',
          data: {
            labels: [],
            datasets: [
              {
                label: t('chartHistDataset'),
                data: [],
                backgroundColor: [],
                borderWidth: 0,
                borderRadius: 2
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            plugins: {
              legend: { display: false }
            },
            scales: {
              x: {
                title: { display: true, text: t('chartAxisBin'), color: c.text, font: { size: 11 } },
                ticks: { color: c.text, maxTicksLimit: 6, font: { size: 10 } },
                grid: { display: false }
              },
              y: {
                beginAtZero: true,
                title: { display: true, text: t('chartAxisRatio'), color: c.text, font: { size: 11 } },
                ticks: { color: c.text, font: { size: 10 } },
                grid: { color: c.grid }
              }
            }
          }
        });
      }
    }

    function applyChartThemeAndLabels() {
      var c = getChartPalette();
      if (profileChart) {
        profileChart.data.datasets[0].label = t('chartProfileDataset');
        profileChart.data.datasets[0].borderColor = c.accent;
        profileChart.data.datasets[0].backgroundColor = c.accentFill;
        profileChart.data.datasets[1].label = t('chartGlareLine');
        profileChart.options.plugins.legend.labels.color = c.text;
        profileChart.options.scales.x.title.text = t('chartAxisPos');
        profileChart.options.scales.x.title.color = c.text;
        profileChart.options.scales.x.ticks.color = c.text;
        profileChart.options.scales.x.grid.color = c.grid;
        profileChart.options.scales.y.title.text = t('chartAxisLum');
        profileChart.options.scales.y.title.color = c.text;
        profileChart.options.scales.y.ticks.color = c.text;
        profileChart.options.scales.y.grid.color = c.grid;
        profileChart.update('none');
      }
      if (histogramChart) {
        histogramChart.data.datasets[0].label = t('chartHistDataset');
        histogramChart.options.scales.x.title.text = t('chartAxisBin');
        histogramChart.options.scales.x.title.color = c.text;
        histogramChart.options.scales.x.ticks.color = c.text;
        histogramChart.options.scales.y.title.text = t('chartAxisRatio');
        histogramChart.options.scales.y.title.color = c.text;
        histogramChart.options.scales.y.ticks.color = c.text;
        histogramChart.options.scales.y.grid.color = c.grid;
        if (lastAnalysis) {
          updateCharts(lastAnalysis);
        } else {
          histogramChart.update('none');
        }
      }
    }

    function updateCharts(analysis) {
      if (!analysis) return;
      initCharts();
      var c = getChartPalette();

      if (profileChart && analysis.profile && analysis.profile.points) {
        var pts = analysis.profile.points;
        var labels = new Array(pts.length);
        var values = new Array(pts.length);
        var thresh = new Array(pts.length);
        var thr = analysis.stats.glareThresholdPct;
        for (var i = 0; i < pts.length; i++) {
          labels[i] = Math.round(pts[i].posPct) + '%';
          values[i] = pts[i].lumPct;
          thresh[i] = thr;
        }
        profileChart.data.labels = labels;
        profileChart.data.datasets[0].data = values;
        profileChart.data.datasets[1].data = thresh;
        profileChart.update('none');
      }

      if (histogramChart && analysis.histogram) {
        var hist = analysis.histogram;
        var hLabels = new Array(hist.bins);
        var hColors = new Array(hist.bins);
        var thrPct = analysis.stats.glareThresholdPct;
        var darkPct = analysis.stats.darkThresholdPct;
        for (var b = 0; b < hist.bins; b++) {
          var mid = (hist.edges[b] + hist.edges[b + 1]) * 0.5;
          hLabels[b] = Math.round(hist.edges[b]) + '%';
          if (mid >= thrPct) {
            hColors[b] = c.danger;
          } else if (mid < darkPct) {
            hColors[b] = c.darkBar;
          } else {
            hColors[b] = c.accent;
          }
        }
        histogramChart.data.labels = hLabels;
        histogramChart.data.datasets[0].data = hist.ratios;
        histogramChart.data.datasets[0].backgroundColor = hColors;
        histogramChart.update('none');
      }
    }

    function drawCrossSectionOverlay(analysis) {
      if (!analysis || !analysis.profile) return;
      var w = canvas.width;
      var h = canvas.height;
      var p = analysis.profile;
      var x0 = p.x0 * (w - 1);
      var y0 = p.y0 * (h - 1);
      var x1 = p.x1 * (w - 1);
      var y1 = p.y1 * (h - 1);

      ctx.save();
      // High-contrast dual stroke (dark shadow + bright cyan dashed line)
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#00e5ff';
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);

      // Endpoints A and B
      var endpoints = [
        { x: x0, y: y0, label: 'A' },
        { x: x1, y: y1, label: 'B' }
      ];
      ctx.font = 'bold 11px sans-serif';
      for (var i = 0; i < endpoints.length; i++) {
        var ep = endpoints[i];
        ctx.fillStyle = '#0f1923';
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ep.label, ep.x, ep.y + 0.5);
      }
      ctx.restore();
    }

    function updateKpis(analysis) {
      if (!analysis || !analysis.stats) return;
      var s = analysis.stats;
      kpiMeanVal.textContent = s.meanPct.toFixed(1) + '%';
      kpiMedianSub.textContent = 'P50: ' + s.p50Pct.toFixed(1) + '%  (σ ' + s.stdPct.toFixed(1) + ')';
      kpiContrastVal.textContent = s.contrastRatio.toFixed(1) + ' : 1';
      kpiRangeSub.textContent = 'P05–P95: ' + s.p05Pct.toFixed(0) + '–' + s.p95Pct.toFixed(0) + '%';
      kpiGlareVal.textContent = s.glareAreaPct.toFixed(1) + '%';
      kpiGlareSub.textContent = '≧ ' + Math.round(s.glareThresholdPct) + '%';
      kpiDarkVal.textContent = s.darkAreaPct.toFixed(1) + '%';

      kpiGlareCard.classList.remove('glare-warn', 'glare-danger');
      if (s.glareAreaPct >= 10) {
        kpiGlareCard.classList.add('glare-danger');
      } else if (s.glareAreaPct >= 3) {
        kpiGlareCard.classList.add('glare-warn');
      }

      updateCompareBanner(s);
    }

    function formatSigned(val, suffix) {
      var sign = val > 0 ? '+' : '';
      return sign + val.toFixed(1) + (suffix || '');
    }

    function updateCompareBanner(currentStats) {
      if (!baselineStats || !currentStats) {
        compareBanner.classList.add('hidden');
        return;
      }
      compareBanner.classList.remove('hidden');
      deltaMeanEl.textContent = 'ΔMean: ' + formatSigned(currentStats.meanPct - baselineStats.meanPct, ' pt');
      deltaContrastEl.textContent = 'ΔRatio: ' + formatSigned(currentStats.contrastRatio - baselineStats.contrastRatio, 'x');
      deltaGlareEl.textContent = 'ΔGlare: ' + formatSigned(currentStats.glareAreaPct - baselineStats.glareAreaPct, ' pt');
    }

    function processAndRenderFrame(frame) {
      if (!frame || !frame.rgba || !frame.width || !frame.height) return;
      var result = analysisMod.analyzeFrame(frame.rgba, frame.width, frame.height, {
        palette: settings.palette,
        glareThresholdPct: settings.glareThresholdPct,
        darkThresholdPct: settings.darkThresholdPct,
        blendPct: settings.blendPct,
        linear: settings.linear,
        hatchGlare: settings.hatchGlare,
        line: settings.line,
        bins: LIMITS.HISTOGRAM_BINS,
        samples: LIMITS.PROFILE_SAMPLES
      });

      if (!result.valid) return;
      lastAnalysis = result;
      viewportEmpty.classList.add('hidden');

      if (canvas.width !== result.width || canvas.height !== result.height) {
        canvas.width = result.width;
        canvas.height = result.height;
      }
      var imgData = new ImageData(result.pseudocolor, result.width, result.height);
      ctx.putImageData(imgData, 0, 0);
      drawCrossSectionOverlay(result);

      resPill.textContent = result.width + '×' + result.height;
      updateKpis(result);
      updateCharts(result);
      updateButtonsForMode(lifecycle.getMode());
    }

    function reprocessFrozenIfAny() {
      var f = lifecycle.getFrozenFrame();
      if (f && lifecycle.getMode() !== 'live') {
        processAndRenderFrame(f);
      }
    }

    function renderLoop(ts) {
      if (lifecycle.getMode() !== 'live') {
        rafId = null;
        return;
      }
      if (!lastFrameTs || ts - lastFrameTs >= LIMITS.FRAME_INTERVAL_MS) {
        lastFrameTs = ts;
        var frame = sensor.captureFrame(offscreenCanvas, LIMITS.DEFAULT_ANALYSIS_SIDE);
        if (frame) {
          lifecycle.setFrozenFrame(frame);
          processAndRenderFrame(frame);
        }
      }
      rafId = requestAnimationFrame(renderLoop);
    }

    async function startLiveCamera() {
      setStatus('', t('statusCamStarting'));
      cameraToggleBtn.disabled = true;
      var res = await sensor.start(videoEl);
      cameraToggleBtn.disabled = false;

      if (!res.ok) {
        var code = res.error && res.error.code;
        var msgKey = code === 'denied' ? 'statusCamErrorDenied'
          : code === 'not_found' ? 'statusCamErrorNotFound'
          : code === 'in_use' ? 'statusCamErrorInUse'
          : 'statusCamErrorGeneric';
        setStatus('error', t(msgKey));
        updateButtonsForMode(lifecycle.getMode());
        return false;
      }

      currentSource = 'camera';
      currentFileName = null;
      lifecycle.enterLive();
      wakeLock.acquire();
      setStatus('live', t('statusLive'));
      lastFrameTs = 0;
      rafId = requestAnimationFrame(renderLoop);
      return true;
    }

    function loadDemoRoom() {
      var demo = analysisMod.generateDemoRoomRgba(LIMITS.DEMO_WIDTH, LIMITS.DEMO_HEIGHT);
      currentSource = 'demo';
      currentFileName = 'demo_room';
      lifecycle.enterDemo(demo);
      setStatus('photo', t('statusDemo'));
      processAndRenderFrame(demo);
    }

    async function handlePhotoUpload(file) {
      if (!file) return;
      try {
        var decoded = await importMod.loadImageFileToRgba(file, LIMITS.HIGH_ANALYSIS_SIDE);
        currentSource = 'photo';
        currentFileName = decoded.fileName;
        lifecycle.enterPhoto(decoded);
        setStatus('photo', t('statusPhoto') + ': ' + decoded.fileName);
        processAndRenderFrame(decoded);
      } catch (_err) {
        setStatus('error', t('statusImportError'));
      }
    }

    function handleJsonUpload(file) {
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var parsed = importMod.parseSummaryJson(String(reader.result || ''));
        if (!parsed.ok) {
          setStatus('error', t('statusImportError'));
          return;
        }
        var d = parsed.data;
        currentSource = 'json';
        currentFileName = file.name;
        lastAnalysis = {
          valid: true,
          width: d.source && d.source.width ? d.source.width : 0,
          height: d.source && d.source.height ? d.source.height : 0,
          stats: d.stats,
          histogram: d.histogram,
          profile: d.profile,
          settings: d.settings || settings
        };
        lifecycle.enterJsonView();
        viewportEmpty.classList.remove('hidden');
        resPill.textContent = (lastAnalysis.width || '—') + '×' + (lastAnalysis.height || '—');
        if (d.source && d.source.memo) {
          memoInput.value = d.source.memo;
        }
        updateKpis(lastAnalysis);
        updateCharts(lastAnalysis);
        updateButtonsForMode('json');
        setStatus('photo', t('statusJson') + ': ' + file.name);
      };
      reader.readAsText(file);
    }

    function updateColorbarClass() {
      colorbarStrip.className = 'colorbar-strip';
      if (settings.palette === 'jet') colorbarStrip.classList.add('palette-jet');
      if (settings.palette === 'glare') colorbarStrip.classList.add('palette-glare');
    }

    function updateLineControlUi() {
      if (settings.line.mode === 'custom') {
        linePosRow.classList.add('hidden');
      } else {
        linePosRow.classList.remove('hidden');
        var pct = Math.round(settings.line.pos * 100);
        linePosSlider.value = String(pct);
        linePosVal.textContent = pct + '%';
      }
    }

    // Pointer drag on heatmapCanvas to adjust cross-section line
    function getNormalizedPointer(evt) {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0.5, y: 0.5 };
      var nx = Math.max(0, Math.min(1, (evt.clientX - rect.left) / rect.width));
      var ny = Math.max(0, Math.min(1, (evt.clientY - rect.top) / rect.height));
      return { x: nx, y: ny };
    }

    canvas.addEventListener('pointerdown', function (evt) {
      if (!lastAnalysis || lifecycle.getMode() === 'json') return;
      isDraggingLine = true;
      if (typeof canvas.setPointerCapture === 'function') {
        canvas.setPointerCapture(evt.pointerId);
      }
      var pt = getNormalizedPointer(evt);
      if (settings.line.mode === 'horizontal') {
        settings.line.pos = pt.y;
      } else if (settings.line.mode === 'vertical') {
        settings.line.pos = pt.x;
      } else {
        settings.line.x0 = pt.x;
        settings.line.y0 = pt.y;
        settings.line.x1 = pt.x;
        settings.line.y1 = pt.y;
      }
      updateLineControlUi();
      reprocessFrozenIfAny();
    });

    canvas.addEventListener('pointermove', function (evt) {
      if (!isDraggingLine) return;
      var pt = getNormalizedPointer(evt);
      if (settings.line.mode === 'horizontal') {
        settings.line.pos = pt.y;
      } else if (settings.line.mode === 'vertical') {
        settings.line.pos = pt.x;
      } else {
        settings.line.x1 = pt.x;
        settings.line.y1 = pt.y;
      }
      updateLineControlUi();
      reprocessFrozenIfAny();
    });

    function endDrag(evt) {
      if (!isDraggingLine) return;
      isDraggingLine = false;
      if (typeof canvas.releasePointerCapture === 'function' && evt && evt.pointerId != null) {
        try { canvas.releasePointerCapture(evt.pointerId); } catch (_e) {}
      }
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // Control listeners
    cameraToggleBtn.addEventListener('click', function () {
      if (lifecycle.getMode() === 'live') {
        lifecycle.stopCameraToIdle();
        setStatus(lifecycle.getFrozenFrame() ? 'hold' : '', lifecycle.getFrozenFrame() ? t('statusHold') : t('statusIdle'));
      } else {
        startLiveCamera();
      }
    });

    holdBtn.addEventListener('click', function () {
      if (lifecycle.getMode() === 'live') {
        lifecycle.enterHold(lifecycle.getFrozenFrame());
        setStatus('hold', t('statusHold'));
      } else if (lifecycle.getMode() === 'hold') {
        startLiveCamera();
      }
    });

    photoLoadBtn.addEventListener('click', function () {
      photoFileInput.value = '';
      photoFileInput.click();
    });

    photoFileInput.addEventListener('change', function () {
      if (photoFileInput.files && photoFileInput.files[0]) {
        handlePhotoUpload(photoFileInput.files[0]);
      }
    });

    demoBtn.addEventListener('click', loadDemoRoom);
    if (emptyDemoBtn) emptyDemoBtn.addEventListener('click', loadDemoRoom);

    pinCompareBtn.addEventListener('click', function () {
      if (!lastAnalysis || !lastAnalysis.stats) return;
      baselineStats = Object.assign({}, lastAnalysis.stats);
      updateCompareBanner(lastAnalysis.stats);
      updateButtonsForMode(lifecycle.getMode());
    });

    clearCompareBtn.addEventListener('click', function () {
      baselineStats = null;
      compareBanner.classList.add('hidden');
      updateButtonsForMode(lifecycle.getMode());
    });

    for (var pi = 0; pi < paletteBtns.length; pi++) {
      paletteBtns[pi].addEventListener('click', function () {
        settings.palette = this.getAttribute('data-palette');
        for (var j = 0; j < paletteBtns.length; j++) {
          paletteBtns[j].classList.toggle('active', paletteBtns[j] === this);
        }
        updateColorbarClass();
        reprocessFrozenIfAny();
      });
    }

    for (var li = 0; li < lineModeBtns.length; li++) {
      lineModeBtns[li].addEventListener('click', function () {
        settings.line.mode = this.getAttribute('data-linemode');
        for (var j = 0; j < lineModeBtns.length; j++) {
          lineModeBtns[j].classList.toggle('active', lineModeBtns[j] === this);
        }
        updateLineControlUi();
        reprocessFrozenIfAny();
      });
    }

    linePosSlider.addEventListener('input', function () {
      settings.line.pos = Number(this.value) / 100;
      linePosVal.textContent = this.value + '%';
      reprocessFrozenIfAny();
    });

    glareSlider.addEventListener('input', function () {
      settings.glareThresholdPct = Number(this.value);
      glareSliderVal.textContent = this.value + '%';
      reprocessFrozenIfAny();
    });

    blendSlider.addEventListener('input', function () {
      settings.blendPct = Number(this.value);
      blendSliderVal.textContent = this.value + '%';
      reprocessFrozenIfAny();
    });

    linearToggle.addEventListener('change', function () {
      settings.linear = this.checked;
      reprocessFrozenIfAny();
    });

    hatchToggle.addEventListener('change', function () {
      settings.hatchGlare = this.checked;
      reprocessFrozenIfAny();
    });

    // Chart tabs
    function switchTab(next) {
      activeTab = next;
      var isProfile = activeTab === 'profile';
      tabProfile.classList.toggle('active', isProfile);
      tabProfile.setAttribute('aria-selected', isProfile ? 'true' : 'false');
      tabHistogram.classList.toggle('active', !isProfile);
      tabHistogram.setAttribute('aria-selected', !isProfile ? 'true' : 'false');
      profileChartWrap.classList.toggle('hidden', !isProfile);
      histogramChartWrap.classList.toggle('hidden', isProfile);
      if (isProfile && profileChart) profileChart.resize();
      if (!isProfile && histogramChart) histogramChart.resize();
    }
    tabProfile.addEventListener('click', function () { switchTab('profile'); });
    tabHistogram.addEventListener('click', function () { switchTab('histogram'); });

    // Export / Import handlers
    function getExportMeta() {
      return {
        timestamp: new Date().toISOString(),
        source: currentSource,
        fileName: currentFileName,
        memo: (memoInput.value || '').trim(),
        baseline: baselineStats
      };
    }

    function createPngBlob() {
      return new Promise(function (resolve) {
        var meta = getExportMeta();
        var exportCanvas = exportMod.renderExportCanvas(canvas, lastAnalysis, {
          title: t('appTitle'),
          timestamp: meta.timestamp.replace('T', ' ').slice(0, 19),
          memo: meta.memo
        });
        if (!exportCanvas || typeof exportCanvas.toBlob !== 'function') {
          resolve(null);
          return;
        }
        exportCanvas.toBlob(function (blob) {
          resolve(blob);
        }, 'image/png');
      });
    }

    exportPngBtn.addEventListener('click', async function () {
      if (!lastAnalysis) return;
      var blob = await createPngBlob();
      if (blob) {
        exportMod.downloadBlob(blob, 'lumimap_' + exportMod.formatTimestampForFile() + '.png');
        setStatus('photo', t('statusExportDone'));
      }
    });

    exportCsvBtn.addEventListener('click', function () {
      if (!lastAnalysis) return;
      var csv = '\uFEFF' + exportMod.buildProfileCsv(lastAnalysis, getExportMeta());
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      exportMod.downloadBlob(blob, 'lumimap_profile_' + exportMod.formatTimestampForFile() + '.csv');
      setStatus('photo', t('statusExportDone'));
    });

    exportJsonBtn.addEventListener('click', function () {
      if (!lastAnalysis) return;
      var summary = exportMod.buildSummaryJson(lastAnalysis, getExportMeta());
      var blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
      exportMod.downloadBlob(blob, 'lumimap_summary_' + exportMod.formatTimestampForFile() + '.json');
      setStatus('photo', t('statusExportDone'));
    });

    exportZipBtn.addEventListener('click', async function () {
      if (!lastAnalysis) return;
      var stamp = exportMod.formatTimestampForFile();
      var meta = getExportMeta();
      var files = {};
      files['lumimap_profile_' + stamp + '.csv'] = '\uFEFF' + exportMod.buildProfileCsv(lastAnalysis, meta);
      files['lumimap_histogram_' + stamp + '.csv'] = '\uFEFF' + exportMod.buildHistogramCsv(lastAnalysis, meta);
      files['lumimap_summary_' + stamp + '.json'] = JSON.stringify(exportMod.buildSummaryJson(lastAnalysis, meta), null, 2);
      if (lifecycle.getMode() !== 'json') {
        var pngBlob = await createPngBlob();
        if (pngBlob) {
          files['lumimap_heatmap_' + stamp + '.png'] = pngBlob;
        }
      }
      try {
        var zipBlob = await exportMod.createZipBlob(files);
        exportMod.downloadBlob(zipBlob, 'lumimap_bundle_' + stamp + '.zip');
        setStatus('photo', t('statusExportDone'));
      } catch (_err) {
        setStatus('error', t('statusImportError'));
      }
    });

    shareBtn.addEventListener('click', async function () {
      if (!lastAnalysis) return;
      var blob = await createPngBlob();
      if (!blob) return;
      var fname = 'lumimap_' + exportMod.formatTimestampForFile() + '.png';
      var res = await exportMod.shareFile(blob, fname, t('appTitle'));
      if (!res.ok && res.reason !== 'aborted') {
        exportMod.downloadBlob(blob, fname);
        setStatus('photo', t('statusShareUnsupported'));
      }
    });

    importJsonBtn.addEventListener('click', function () {
      jsonFileInput.value = '';
      jsonFileInput.click();
    });

    jsonFileInput.addEventListener('change', function () {
      if (jsonFileInput.files && jsonFileInput.files[0]) {
        handleJsonUpload(jsonFileInput.files[0]);
      }
    });

    // Help Modal with `inert` management
    function openHelpModal() {
      lastFocusedBeforeModal = document.activeElement;
      helpModalBody.innerHTML = t('helpBodyHtml');
      helpModal.classList.remove('hidden');
      if (appShell) appShell.inert = true;
      helpCloseBtn.focus();
    }

    function closeHelpModal() {
      helpModal.classList.add('hidden');
      if (appShell) appShell.inert = false;
      if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
        lastFocusedBeforeModal.focus();
      }
    }

    helpOpenBtn.addEventListener('click', openHelpModal);
    helpCloseBtn.addEventListener('click', closeHelpModal);
    helpModal.addEventListener('click', function (evt) {
      if (evt.target === helpModal) closeHelpModal();
    });
    document.addEventListener('keydown', function (evt) {
      if (evt.key === 'Escape' && !helpModal.classList.contains('hidden')) {
        closeHelpModal();
      }
    });

    // Theme & Language toggles
    function applyTranslations() {
      document.documentElement.setAttribute('lang', lang);
      var nodes = document.querySelectorAll('[data-i18n]');
      for (var i = 0; i < nodes.length; i++) {
        var key = nodes[i].getAttribute('data-i18n');
        nodes[i].textContent = t(key);
      }
      var phNodes = document.querySelectorAll('[data-i18n-placeholder]');
      for (var p = 0; p < phNodes.length; p++) {
        var pKey = phNodes[p].getAttribute('data-i18n-placeholder');
        phNodes[p].setAttribute('placeholder', t(pKey));
      }
      langToggle.textContent = t('langBtn');
      themeToggle.textContent = theme === 'light' ? '🌙' : '☀️';
      helpModalBody.innerHTML = t('helpBodyHtml');
      updateButtonsForMode(lifecycle.getMode());
      applyChartThemeAndLabels();
    }

    themeToggle.addEventListener('click', function () {
      theme = theme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem(LIMITS.STORAGE_KEYS.THEME, theme);
      themeToggle.textContent = theme === 'light' ? '🌙' : '☀️';
      applyChartThemeAndLabels();
    });

    langToggle.addEventListener('click', function () {
      lang = lang === 'ja' ? 'en' : 'ja';
      localStorage.setItem(LIMITS.STORAGE_KEYS.LANG, lang);
      applyTranslations();
    });

    // Page lifecycle cleanup
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        lifecycle.handlePageHidden('visibilitychange');
      }
    });

    window.addEventListener('pagehide', function () {
      lifecycle.handlePageHidden('pagehide');
    });

    // Initial UI setup & query param auto-start
    applyTranslations();
    updateColorbarClass();
    updateLineControlUi();
    initCharts();
    updateButtonsForMode('idle');

    var params = new URLSearchParams(window.location.search || '');
    var requestedMode = params.get('mode');
    if (requestedMode === 'demo') {
      loadDemoRoom();
    } else if (requestedMode === 'camera') {
      startLiveCamera();
    } else if (requestedMode === 'photo') {
      setStatus('photo', t('statusPhoto'));
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }
  }

  var api = {
    I18N: I18N,
    createLifecycleController: createLifecycleController
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LumiApp = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
