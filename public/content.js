(() => {
  const DEFAULT_SETTINGS = {
    enabled: true,
    size: 180,
    left: 18,
    top: 18,
  };

  const SCROLL_PER_DEGREE = 3.2;
  const SLIP_DEGREES_PER_FRAME = 2.5; // How much the crank turns per slip frame (counterclockwise)
  const SLIP_PER_FRAME = 8;
  const MIN_SIZE = 120;
  const MAX_SIZE = 320;

  const BLOCKED_SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar']);

  const state = {
    settings: { ...DEFAULT_SETTINGS },
    host: null,
    shadow: null,
    root: null,
    panel: null,
    crank: null,
    angleRing: null,
    header: null,
    grabber: null,
    status: null,
    dragMode: null,
    pointerId: null,
    lastAngle: 0,
    wheelAngle: 0,
    slipFrame: 0,
    slipTimeoutId: null,
    isSpinning: false,
    isMovingPanel: false,
    isResizingPanel: false,
    dragOffsetX: 0,
    dragOffsetY: 0,
    sizeStart: 0,
    sizePointerStartX: 0,
    sizePointerStartY: 0,
    nativeStyles: null,
    skipSlipThisFrame: false,
  };

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function degreesBetween(event, element) {
    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return (Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180) / Math.PI;
  }

  function normalizeDelta(nextAngle, previousAngle) {
    let delta = nextAngle - previousAngle;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    return delta;
  }

  function getViewport() {
    return {
      width: window.innerWidth,
      height: window.innerHeight,
    };
  }

  function settingsToPixels(settings) {
    const viewport = getViewport();
    const size = clamp(settings.size, MIN_SIZE, MAX_SIZE);
    const maxLeft = Math.max(0, viewport.width - size - 12);
    const maxTop = Math.max(0, viewport.height - size - 12);
    return {
      size,
      left: clamp((settings.left / 100) * viewport.width, 12, maxLeft),
      top: clamp((settings.top / 100) * viewport.height, 12, maxTop),
    };
  }

  function pixelsToSettings(pixels) {
    const viewport = getViewport();
    return {
      enabled: state.settings.enabled,
      size: clamp(Math.round(pixels.size), MIN_SIZE, MAX_SIZE),
      left: clamp(Math.round((pixels.left / viewport.width) * 100), 0, 100),
      top: clamp(Math.round((pixels.top / viewport.height) * 100), 0, 100),
    };
  }

  function stopSlip() {
    cancelAnimationFrame(state.slipFrame);
    state.slipFrame = 0;
    clearTimeout(state.slipTimeoutId);
    state.slipTimeoutId = null;
  }

  function lockNativeScroll() {
    if (state.nativeStyles) {
      return;
    }

    state.nativeStyles = {
      html: {
        overflow: document.documentElement.style.overflow,
        overscrollBehavior: document.documentElement.style.overscrollBehavior,
        scrollbarWidth: document.documentElement.style.scrollbarWidth,
      },
      body: {
        overflow: document.body.style.overflow,
        overscrollBehavior: document.body.style.overscrollBehavior,
      },
    };

    document.documentElement.style.overscrollBehavior = 'none';
    document.documentElement.style.scrollbarWidth = 'none';
    document.body.style.overscrollBehavior = 'none';
  }

  function restoreNativeScroll() {
    if (!state.nativeStyles) {
      return;
    }

    document.documentElement.style.overflow = state.nativeStyles.html.overflow;
    document.documentElement.style.overscrollBehavior = state.nativeStyles.html.overscrollBehavior;
    document.documentElement.style.scrollbarWidth = state.nativeStyles.html.scrollbarWidth;
    document.body.style.overflow = state.nativeStyles.body.overflow;
    document.body.style.overscrollBehavior = state.nativeStyles.body.overscrollBehavior;
  }

  function blockNativeScroll(event) {
    if (!state.settings.enabled) {
      return;
    }

    event.preventDefault();
  }

  function handleKeydown(event) {
    if (!state.settings.enabled) {
      return;
    }

    if (BLOCKED_SCROLL_KEYS.has(event.key)) {
      event.preventDefault();
    }
  }

  function startSlip() {
    stopSlip();

    const step = () => {
      if (state.isMovingPanel || state.isResizingPanel) {
        state.slipFrame = requestAnimationFrame(step);
        return;
      }

      // Only override slip for frames with actual user crank movement
      if (state.skipSlipThisFrame) {
        state.slipFrame = requestAnimationFrame(step);
        state.skipSlipThisFrame = false; // Reset after skipping one frame
        return;
      }

      // Always animate crank counterclockwise (slip), even if crank is being held
      state.wheelAngle -= SLIP_DEGREES_PER_FRAME;
      if (state.angleRing) {
        state.angleRing.style.transform = `rotate(${state.wheelAngle}deg)`;
      }

      // Always slip the page up, even if crank is being held
      const nextY = Math.max(0, window.scrollY - SLIP_PER_FRAME);
      if (nextY === window.scrollY) {
        state.slipFrame = 0;
        if (state.settings.enabled) {
          state.slipTimeoutId = setTimeout(() => {
            state.slipTimeoutId = null;
            if (state.slipFrame === 0 && state.settings.enabled) {
              startSlip();
            }
          }, 500);
        }
        return;
      }

      window.scrollTo({ top: nextY, behavior: 'auto' });
      state.status.textContent = 'slipping';
      state.slipFrame = requestAnimationFrame(step);
    };

    state.slipFrame = requestAnimationFrame(step);
  }

  function updateStatus() {
    if (!state.status) {
      return;
    }

    if (!state.settings.enabled) {
      state.status.textContent = 'disabled';
      return;
    }

    if (state.isMovingPanel) {
      state.status.textContent = 'moving';
      return;
    }

    if (state.isResizingPanel) {
      state.status.textContent = 'resizing';
      return;
    }

    if (state.isSpinning) {
      state.status.textContent = 'cranking';
      return;
    }

    state.status.textContent = window.scrollY > 0 ? 'slipping' : 'ready';
  }

  function applyPanelPosition(settings) {
    const pixels = settingsToPixels(settings);
    state.panel.style.width = `${pixels.size}px`;
    state.panel.style.height = `${pixels.size}px`;
    state.panel.style.left = `${pixels.left}px`;
    state.panel.style.top = `${pixels.top}px`;
    state.panel.dataset.enabled = String(Boolean(settings.enabled));
    state.settings = { ...settings };
    updateStatus();
  }

  function persistSettings(overrides = {}) {
    const pixels = {
      size: parseFloat(state.panel.style.width),
      left: parseFloat(state.panel.style.left),
      top: parseFloat(state.panel.style.top),
    };
    const next = {
      ...state.settings,
      ...pixelsToSettings(pixels),
      ...overrides,
    };

    chrome.storage.local.set(next);
    state.settings = next;
    updateStatus();
    return next;
  }

  function setPanelPosition(left, top) {
    const size = parseFloat(state.panel.style.width) || state.settings.size;
    const viewport = getViewport();
    const maxLeft = Math.max(12, viewport.width - size - 12);
    const maxTop = Math.max(12, viewport.height - size - 12);

    state.panel.style.left = `${clamp(left, 12, maxLeft)}px`;
    state.panel.style.top = `${clamp(top, 12, maxTop)}px`;
  }

  function setPanelSize(size) {
    const nextSize = clamp(size, MIN_SIZE, MAX_SIZE);
    const viewport = getViewport();
    const left = clamp(parseFloat(state.panel.style.left) || 12, 12, Math.max(12, viewport.width - nextSize - 12));
    const top = clamp(parseFloat(state.panel.style.top) || 12, 12, Math.max(12, viewport.height - nextSize - 12));
    state.panel.style.width = `${nextSize}px`;
    state.panel.style.height = `${nextSize}px`;
    state.panel.style.left = `${left}px`;
    state.panel.style.top = `${top}px`;
  }

  function beginPanelMove(event) {
    if (!state.settings.enabled) return;

    state.isMovingPanel = true;
    state.pointerId = event.pointerId;
    const rect = state.panel.getBoundingClientRect();
    state.dragOffsetX = event.clientX - rect.left;
    state.dragOffsetY = event.clientY - rect.top;
    state.header.setPointerCapture(event.pointerId);
    updateStatus();
  }

  function movePanel(event) {
    if (!state.isMovingPanel || event.pointerId !== state.pointerId) return;
    setPanelPosition(event.clientX - state.dragOffsetX, event.clientY - state.dragOffsetY);
  }

  function endPanelMove(event) {
    if (event.pointerId !== state.pointerId) return;
    state.isMovingPanel = false;
    state.pointerId = null;
    persistSettings();
    updateStatus();
    startSlip(); // Always resume slip after moving
  }

  function beginResize(event) {
    if (!state.settings.enabled) return;

    state.isResizingPanel = true;
    state.pointerId = event.pointerId;
    state.sizeStart = parseFloat(state.panel.style.width) || state.settings.size;
    state.sizePointerStartX = event.clientX;
    state.sizePointerStartY = event.clientY;
    state.grabber.setPointerCapture(event.pointerId);
    updateStatus();
  }

  function resizePanel(event) {
    if (!state.isResizingPanel || event.pointerId !== state.pointerId) return;

    const delta = Math.max(event.clientX - state.sizePointerStartX, event.clientY - state.sizePointerStartY);
    setPanelSize(state.sizeStart + delta);
  }

  function endResize(event) {
    if (event.pointerId !== state.pointerId) return;
    state.isResizingPanel = false;
    state.pointerId = null;
    persistSettings();
    updateStatus();
    startSlip(); // Always resume slip after resizing
  }

  function beginCrank(event) {
    if (!state.settings.enabled) return;

    event.preventDefault();
    state.isSpinning = true;
    state.pointerId = event.pointerId;
    state.lastAngle = degreesBetween(event, state.crank);
    state.crank.setPointerCapture(event.pointerId);
    // Do NOT stop slip here; slip should always run unless moving/resizing panel
    updateStatus();
  }

  function crankMove(event) {
    if (!state.isSpinning || event.pointerId !== state.pointerId) return;

    const nextAngle = degreesBetween(event, state.crank);
    const delta = normalizeDelta(nextAngle, state.lastAngle);
    state.lastAngle = nextAngle;

    // If user turns clockwise (delta > 0), override slip for this frame
    if (delta > 0.01) {
      state.wheelAngle += delta;
      if (state.angleRing) {
        state.angleRing.style.transform = `rotate(${state.wheelAngle}deg)`;
      }
      window.scrollBy({ top: delta * SCROLL_PER_DEGREE, behavior: 'auto' });
      state.status.textContent = 'cranking';
      state.skipSlipThisFrame = true;
    } else if (delta < -0.01) {
      // If user turns counterclockwise, combine with slip
      state.wheelAngle += delta - SLIP_DEGREES_PER_FRAME;
      if (state.angleRing) {
        state.angleRing.style.transform = `rotate(${state.wheelAngle}deg)`;
      }
      window.scrollBy({ top: delta * SCROLL_PER_DEGREE - SLIP_PER_FRAME, behavior: 'auto' });
      state.status.textContent = 'cranking';
      state.skipSlipThisFrame = true;
    } else {
      // No movement, let slip run as normal
    }
  }

  function finishCrank() {
    if (!state.isSpinning) {
      return;
    }

    const activePointerId = state.pointerId;
    state.isSpinning = false;
    state.pointerId = null;

    if (activePointerId !== null) {
      try {
        state.crank.releasePointerCapture(activePointerId);
      } catch {
        // Pointer capture may already be released.
      }
    }

    updateStatus();
    startSlip();
  }

  function endCrank(event) {
    if (!state.isSpinning) {
      return;
    }

    if (event?.pointerId !== undefined && state.pointerId !== null && event.pointerId !== state.pointerId) {
      return;
    }

    finishCrank();
  }

  function handleGlobalCrankRelease(event) {
    if (!state.isSpinning || state.pointerId === null) {
      return;
    }

    if (event.pointerId === state.pointerId) {
      finishCrank();
    }
  }

  function createUI() {
    state.host = document.createElement('div');
    state.host.id = 'hand-cranked-scrolling-host';
    state.host.style.all = 'initial';
    state.host.style.position = 'fixed';
    state.host.style.inset = '0';
    state.host.style.zIndex = '2147483647';
    state.host.style.pointerEvents = 'none';

    state.shadow = state.host.attachShadow({ mode: 'open' });
    state.shadow.innerHTML = `
      <style>
        :host, * { box-sizing: border-box; }
        .panel {
          position: fixed;
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 180px;
          height: 180px;
          padding: 10px 10px 8px;
          border-radius: 26px;
          border: 1px solid rgba(255, 228, 171, 0.16);
          background:
            radial-gradient(ellipse at 50% 0%, rgba(255, 188, 66, 0.07), transparent 60%),
            linear-gradient(180deg, rgba(58, 40, 22, 0.96) 0%, rgba(14, 10, 6, 0.97) 100%);
          box-shadow:
            0 28px 90px rgba(0, 0, 0, 0.55),
            0 2px 0 rgba(255, 228, 171, 0.06) inset,
            0 0 0 1px rgba(0, 0, 0, 0.4);
          color: #f5efe4;
          pointer-events: auto;
          touch-action: none;
          user-select: none;
        }
        .panel[data-enabled='false'] { display: none; }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          padding: 2px 5px 0;
          cursor: move;
          font-family: 'Trebuchet MS', 'Gill Sans', sans-serif;
          font-size: 10px;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: rgba(255, 228, 171, 0.55);
        }
        .header-title {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .status {
          letter-spacing: 0.1em;
          color: rgba(255, 228, 171, 0.45);
          white-space: nowrap;
          transition: color 200ms;
        }
        .status::before {
          content: '';
          display: inline-block;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: rgba(255, 228, 171, 0.35);
          margin-right: 4px;
          vertical-align: middle;
          margin-bottom: 1px;
          transition: background 200ms, box-shadow 200ms;
        }
        .crank {
          position: relative;
          flex: 1;
          border: 0;
          border-radius: 50%;
          background:
            radial-gradient(circle at 50% 38%, rgba(255, 220, 140, 0.1), transparent 62%),
            radial-gradient(circle at 50% 50%, rgba(24, 17, 10, 0.95), rgba(10, 7, 4, 0.98));
          display: grid;
          place-items: center;
          padding: 0;
          cursor: grab;
          touch-action: none;
          transition: background 200ms;
        }
        .crank:active { cursor: grabbing; }
        .crank:hover {
          background:
            radial-gradient(circle at 50% 38%, rgba(255, 220, 140, 0.14), transparent 62%),
            radial-gradient(circle at 50% 50%, rgba(28, 20, 12, 0.95), rgba(10, 7, 4, 0.98));
        }
        .ring {
          position: relative;
          width: 76%;
          height: 76%;
          border-radius: 50%;
          border: 1.5px solid rgba(255, 228, 171, 0.2);
          box-shadow:
            inset 0 0 28px rgba(255, 186, 66, 0.07),
            0 0 0 1px rgba(0, 0, 0, 0.3);
          transition: transform 40ms linear;
        }
        .ring::before {
          content: '';
          position: absolute;
          inset: -5px;
          border-radius: 50%;
          background: repeating-conic-gradient(
            rgba(255, 228, 171, 0.18) 0deg 2deg,
            transparent 2deg 30deg
          );
          pointer-events: none;
        }
        .spoke {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 38%;
          height: 6px;
          border-radius: 999px;
          background: linear-gradient(90deg, rgba(247, 209, 140, 0.9), rgba(100, 58, 18, 0.7));
          transform-origin: 0 50%;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
        }
        .top    { transform: translate(0, -50%) rotate(0deg); }
        .right  { transform: translate(0, -50%) rotate(90deg); }
        .bottom { transform: translate(0, -50%) rotate(180deg); }
        .left   { transform: translate(0, -50%) rotate(270deg); }
        .core {
          position: absolute;
          inset: 50%;
          width: 58px;
          height: 58px;
          margin: -29px;
          border-radius: 50%;
          background: radial-gradient(circle at 40% 34%, rgba(255, 244, 218, 0.92), rgba(172, 116, 32, 0.95));
          box-shadow:
            0 0 0 4px rgba(255, 229, 170, 0.1),
            0 0 0 7px rgba(255, 229, 170, 0.05),
            0 3px 10px rgba(0, 0, 0, 0.5);
          color: rgba(30, 18, 6, 0.85);
          display: grid;
          place-items: center;
          font-size: 20px;
        }
        .resize {
          position: absolute;
          right: 7px;
          bottom: 7px;
          width: 20px;
          height: 20px;
          border-radius: 7px;
          background: rgba(255, 229, 170, 0.08);
          border: 1px solid rgba(255, 229, 170, 0.2);
          cursor: nwse-resize;
          display: grid;
          place-items: center;
          color: rgba(255, 229, 170, 0.55);
          font-size: 11px;
          line-height: 1;
          transition: background 160ms, border-color 160ms;
        }
        .resize:hover {
          background: rgba(255, 229, 170, 0.15);
          border-color: rgba(255, 229, 170, 0.38);
        }
        .hint {
          font-family: 'Trebuchet MS', 'Gill Sans', sans-serif;
          font-size: 10px;
          letter-spacing: 0.04em;
          color: rgba(245, 239, 228, 0.35);
          text-align: center;
          line-height: 1.4;
        }
      </style>
      <div class="panel">
        <div class="header">
          <span class="header-title">Hand-cranked</span>
          <span class="status">ready</span>
        </div>
        <button class="crank" type="button" aria-label="Crank the page">
          <div class="ring">
            <span class="spoke top"></span>
            <span class="spoke right"></span>
            <span class="spoke bottom"></span>
            <span class="spoke left"></span>
            <div class="core">↻</div>
          </div>
        </button>
        <div class="hint">Drag header · drag corner to resize</div>
        <div class="resize" aria-label="Resize crank" role="presentation">⤡</div>
      </div>
    `;

    document.documentElement.appendChild(state.host);
    state.root = state.shadow.querySelector('.panel');
    state.panel = state.root;
    state.crank = state.shadow.querySelector('.crank');
    state.angleRing = state.shadow.querySelector('.ring');
    state.header = state.shadow.querySelector('.header');
    state.grabber = state.shadow.querySelector('.resize');
    state.status = state.shadow.querySelector('.status');

    state.header.addEventListener('pointerdown', beginPanelMove);
    window.addEventListener('pointermove', movePanel, true);
    window.addEventListener('pointerup', endPanelMove, true);
    window.addEventListener('pointercancel', endPanelMove, true);

    state.grabber.addEventListener('pointerdown', beginResize);
    window.addEventListener('pointermove', resizePanel, true);
    window.addEventListener('pointerup', endResize, true);
    window.addEventListener('pointercancel', endResize, true);

    state.crank.addEventListener('pointerdown', beginCrank);
    state.crank.addEventListener('pointermove', crankMove);
    state.crank.addEventListener('pointerup', endCrank);
    state.crank.addEventListener('pointercancel', endCrank);
    state.crank.addEventListener('lostpointercapture', endCrank);
    window.addEventListener('pointerup', handleGlobalCrankRelease, true);
    window.addEventListener('pointercancel', handleGlobalCrankRelease, true);
    window.addEventListener('blur', finishCrank);

    window.addEventListener('wheel', blockNativeScroll, { passive: false, capture: true });
    window.addEventListener('touchmove', blockNativeScroll, { passive: false, capture: true });
    window.addEventListener('keydown', handleKeydown, true);
    // Always start slip loop after UI creation
    startSlip();
  }

  function applySettings(settings) {
    state.settings = { ...DEFAULT_SETTINGS, ...settings };
    applyPanelPosition(state.settings);
    if (state.settings.enabled) {
      lockNativeScroll();
      startSlip();
    } else {
      stopSlip();
      restoreNativeScroll();
    }
    updateStatus();
  }

  function init() {
    if (document.getElementById('hand-cranked-scrolling-host')) {
      return;
    }

    createUI();

    chrome.storage.local.get(DEFAULT_SETTINGS, (stored) => {
      applySettings({ ...DEFAULT_SETTINGS, ...stored });
    });

    chrome.runtime.onMessage.addListener((message) => {
      if (message?.type === 'hcf:update-settings' && message.settings) {
        applySettings(message.settings);
      }
    });

    function handleResize() {
      const pixels = settingsToPixels(state.settings);
      state.panel.style.width = `${pixels.size}px`;
      state.panel.style.height = `${pixels.size}px`;
      setPanelPosition(parseFloat(state.panel.style.left) || pixels.left, parseFloat(state.panel.style.top) || pixels.top);
    }

    window.addEventListener('resize', handleResize);

    window.addEventListener('beforeunload', () => {
      restoreNativeScroll();
      window.removeEventListener('resize', handleResize);
    });
  }

  init();
})();
