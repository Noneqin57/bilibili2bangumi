// ===== UI 模块 =====
BS.UI = (function () {
  // HTML 转义，防止 XSS
  function escHTML(str) {
    if (!str && str !== 0) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 样式
  var STYLES = [
    // 悬浮球位置由 JS 驱动：垂直用内联 top，水平方向与半埋/展开由侧边类控制。
    // 容器高 80px（球 40 + 上下各 20 热区），左右各有一条 40px 热区伸向页面中心。
    // 注意：展开只对球体做 translate，命中盒绝不动 —— 命中盒一挪，展开会把盒子
    // 从指针下移走，触发「mouseleave 收起 → mouseenter 展开」的往复震荡。
    '#bgm-floating-container{position:fixed;z-index:2147483647;transition:top 0.2s ease-out}',
    // 注意：这里绝不能带负外边距。旧版用 bottom 锚定时 margin-bottom:-20px 是
    // 「下探热区不移位」的技巧；改用内联 top 定位后，margin-top:-20px 会把容器
    // 整体上顶 20px，导致默认位置/记忆位置/拖动落点全部系统性偏高（运行态实测发现）。
    // 命中盒完全由 padding 定义：上下各 20px、朝页面中心 40px。
    '#bgm-floating-container.bgm-side-right{right:-20px;padding:20px 0 20px 40px}',
    '#bgm-floating-container.bgm-side-left{left:-20px;padding:20px 40px 20px 0}',
    '#bgm-floating-container.bgm-dragging{transition:none}',
    '#bgm-floating-container.bgm-dragging #bgm-floating-ball{cursor:grabbing;transform:scale(1.05)}',
    '#bgm-floating-container.bgm-hidden{transform:translateX(calc(100% + 20px))}',
    '#bgm-floating-container.bgm-fullscreen-hidden{opacity:0;pointer-events:none;transition:opacity 0.3s}',

    '#bgm-floating-ball{width:40px;height:40px;background:rgba(251,114,153,0.95);backdrop-filter:blur(10px);border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 20px rgba(251,114,153,0.4),0 0 0 1px rgba(255,255,255,0.2) inset;transition:transform 0.3s cubic-bezier(0.4, 0, 0.2, 1),box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1),background 0.3s cubic-bezier(0.4, 0, 0.2, 1);position:relative;touch-action:none;-webkit-user-select:none;user-select:none}',
    '#bgm-floating-container.bgm-side-right.bgm-expanded #bgm-floating-ball{transform:translateX(-40px) scale(1.1) rotate(5deg);box-shadow:0 6px 24px rgba(251,114,153,0.5),0 0 0 1px rgba(255,255,255,0.3) inset}',
    '#bgm-floating-container.bgm-side-left.bgm-expanded #bgm-floating-ball{transform:translateX(40px) scale(1.1) rotate(5deg);box-shadow:0 6px 24px rgba(251,114,153,0.5),0 0 0 1px rgba(255,255,255,0.3) inset}',
    '#bgm-floating-ball:active{transform:scale(0.95)}',
    '#bgm-floating-ball .bgm-logo{width:28px;height:28px}',

    '@keyframes bgm-pulse{0%,100%{box-shadow:0 4px 20px rgba(251,114,153,0.4),0 0 0 1px rgba(255,255,255,0.2) inset}50%{box-shadow:0 4px 30px rgba(251,114,153,0.6),0 0 0 1px rgba(255,255,255,0.3) inset,0 0 20px rgba(251,114,153,0.3)}}',
    '#bgm-floating-ball.bgm-pulse{animation:bgm-pulse 2s infinite}',
    '#bgm-floating-ball.bgm-state-searching{animation:bgm-pulse 1.5s infinite}',
    '#bgm-floating-ball.bgm-state-matched{background:rgba(82,196,26,0.95);box-shadow:0 4px 20px rgba(82,196,26,0.4)}',
    '#bgm-floating-ball.bgm-state-no-match{background:rgba(153,153,153,0.95);box-shadow:0 4px 20px rgba(153,153,153,0.4)}',
    '#bgm-floating-ball.bgm-state-error{background:rgba(255,77,79,0.95);box-shadow:0 4px 20px rgba(255,77,79,0.4)}',
    '#bgm-floating-ball .bgm-badge{position:absolute;top:-4px;right:-4px;background:#52c41a;color:#fff;font-size:11px;padding:2px 6px;border-radius:10px;min-width:16px;text-align:center;font-weight:600}',

    // 菜单位置由 positionMenuNearBall() 按悬浮球当前位置计算（left/top 内联）
    '#bgm-floating-menu{position:fixed;width:180px;background:rgba(255,255,255,0.98);backdrop-filter:blur(10px);border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,0.15);z-index:2147483646;overflow:hidden;border:1px solid rgba(0,0,0,0.05);animation:bgm-menu-in 0.2s cubic-bezier(0.4, 0, 0.2, 1)}',
    '@keyframes bgm-menu-in{from{opacity:0;transform:scale(0.9)}to{opacity:1;transform:scale(1)}}',
    '#bgm-floating-menu .bgm-menu-item{padding:12px 16px;cursor:pointer;transition:all 0.2s;font-size:14px;display:flex;align-items:center;gap:10px;color:#333}',
    '#bgm-floating-menu .bgm-menu-item:hover{background:linear-gradient(90deg, rgba(251,114,153,0.1), transparent);color:#fb7299}',
    '#bgm-floating-menu .bgm-menu-item:not(:last-child){border-bottom:1px solid rgba(0,0,0,0.05)}',

    '#bgm-sync-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:100000}',
    '#bgm-sync-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,0.25);z-index:100001;overflow:hidden;max-height:80vh}',
    '#bgm-sync-toast{position:fixed;top:80px;right:20px;z-index:2147483647;padding:12px 16px;border-radius:8px;color:#fff;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,0.2)}',
    '#bgm-sync-toast.info{background:#1890ff}',
    '#bgm-sync-toast.success{background:#52c41a}',
    '#bgm-sync-toast.error{background:#ff4d4f}',

    '.bgm-data-section{padding:12px;background:#f9f9f9;border-radius:8px;margin-bottom:12px}',
    '.bgm-data-section-title{font-size:13px;color:#666;margin-bottom:8px;font-weight:500}',
    '.bgm-data-section-btn{display:inline-block;padding:6px 12px;border:1px solid #ddd;border-radius:4px;background:#fff;cursor:pointer;font-size:13px;margin-right:8px;transition:all 0.2s}',
    '.bgm-data-section-btn:hover{background:#fb7299;color:#fff;border-color:#fb7299}',
    '.bgm-data-section-btn.danger{color:#ff4d4f;border-color:#ff4d4f}',
    '.bgm-data-section-btn.danger:hover{background:#ff4d4f;color:#fff}'
  ].join('');

  BS.Platform.addStyles(STYLES);

  function showToast(message, type, duration) {
    type = type || 'info';
    duration = duration || 3000;
    var existing = document.getElementById('bgm-sync-toast');
    if (existing) existing.remove();

    var toast = document.createElement('div');
    toast.id = 'bgm-sync-toast';
    toast.className = type;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(function() {
      toast.remove();
    }, duration);
  }

  function updateFloatingBallState(state, badgeCount) {
    var ball = document.getElementById('bgm-floating-ball');
    if (!ball) return;

    ball.classList.remove('bgm-state-searching', 'bgm-state-matched', 'bgm-state-no-match', 'bgm-state-error');

    var existingBadge = ball.querySelector('.bgm-badge');
    if (existingBadge) existingBadge.remove();

    if (state === 'searching') {
      ball.classList.add('bgm-state-searching');
    } else if (state === 'matched') {
      ball.classList.add('bgm-state-matched');
      if (badgeCount && badgeCount > 0) {
        var badge = document.createElement('span');
        badge.className = 'bgm-badge';
        badge.textContent = badgeCount > 99 ? '99+' : String(badgeCount);
        ball.appendChild(badge);
      }
    } else if (state === 'no_match') {
      ball.classList.add('bgm-state-no-match');
    } else if (state === 'error') {
      ball.classList.add('bgm-state-error');
    }
  }

  function closeOverlay() {
    var overlay = document.getElementById('bgm-sync-overlay');
    var panel = document.getElementById('bgm-sync-panel');
    if (overlay) overlay.remove();
    if (panel) panel.remove();
  }

  function isBiliPlayerWide() {
    if (!!document.fullscreenElement ||
        !!document.webkitFullscreenElement ||
        !!document.mozFullScreenElement ||
        !!document.msFullscreenElement) {
      return true;
    }

    var playerSelectors = ['.bpx-player-container', '#bilibili-player', '.player-container', '#playerWrap', '[class*="player"]'];
    var player = null;
    for (var i = 0; i < playerSelectors.length; i++) {
      player = document.querySelector(playerSelectors[i]);
      if (player) break;
    }

    if (player) {
      var className = player.className || '';
      var wideClasses = [
        'bpx-state-wide',
        'bpx-state-web-fullscreen',
        'bpx-state-fullscreen',
        'mode-web-fullscreen',
        'mode-fullscreen',
        'web-fullscreen',
        'fullscreen',
        'wide'
      ];
      for (var j = 0; j < wideClasses.length; j++) {
        if (className.indexOf(wideClasses[j]) !== -1) {
          return true;
        }
      }
    }

    var bodyClass = document.body ? (document.body.className || '') : '';
    var htmlClass = document.documentElement ? (document.documentElement.className || '') : '';
    var bodyHtmlClasses = ['player-fullscreen', 'player-wide', 'fullscreen', 'wide'];
    for (var k = 0; k < bodyHtmlClasses.length; k++) {
      if (bodyClass.indexOf(bodyHtmlClasses[k]) !== -1 || htmlClass.indexOf(bodyHtmlClasses[k]) !== -1) {
        return true;
      }
    }

    var video = document.querySelector('video');
    if (video) {
      var rect = video.getBoundingClientRect();
      var viewportArea = window.innerWidth * window.innerHeight;
      var videoArea = rect.width * rect.height;
      if (videoArea > viewportArea * 0.6) {
        return true;
      }
    }

    return false;
  }

  function initFullscreenDetection() {
    var container = document.getElementById('bgm-floating-container');
    if (!container) return;

    function handleFullscreenChange() {
      if (!BS.Config.getHideOnWide()) {
        BS.Logger.debug('宽屏隐藏功能已关闭');
        return;
      }

      var isWide = isBiliPlayerWide();
      BS.Logger.debug('宽屏检测: ' + isWide);

      if (isWide) {
        container.classList.add('bgm-fullscreen-hidden');
        BS.Logger.debug('已隐藏悬浮球');
      } else {
        container.classList.remove('bgm-fullscreen-hidden');
        BS.Logger.debug('已显示悬浮球');
      }
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    document.addEventListener('click', function(e) {
      var target = e.target;
      if (target) {
        var className = target.className || '';
        var title = target.getAttribute('title') || '';
        if (className.indexOf('fullscreen') !== -1 ||
            className.indexOf('wide') !== -1 ||
            title.indexOf('全屏') !== -1 ||
            title.indexOf('宽屏') !== -1) {
          BS.Logger.debug('检测到全屏/宽屏按钮点击');
          setTimeout(handleFullscreenChange, 300);
          setTimeout(handleFullscreenChange, 600);
        }
      }
    });

    var player = document.querySelector('.bpx-player-container, #bilibili-player, .player-container');
    if (player) {
      var observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
          if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
            BS.Logger.debug('播放器类名变化: ' + player.className);
            handleFullscreenChange();
          }
        });
      });
      observer.observe(player, { attributes: true, attributeFilter: ['class'] });
      BS.Logger.debug('已监听播放器类名变化');
    }

    setTimeout(handleFullscreenChange, 500);
  }

  var BGM_LOGO_SVG = '<svg class="bgm-logo" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M25 25 L20 10 M75 25 L80 10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<rect x="10" y="25" width="80" height="55" rx="12" ry="12" fill="#fff"/>' +
    '<path d="M45 75 L40 88 L55 75" fill="#fff"/>' +
    '<path d="M32 42 L42 48 L32 54" stroke="#fb7299" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M68 42 L58 48 L68 54" stroke="#fb7299" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M38 62 Q42 58 46 62 Q50 66 54 62 Q58 58 62 62" stroke="#fb7299" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    '</svg>';

  // 悬浮球位置：{ side: 'left'|'right', ratio: 球心纵坐标/视口高 }，持久化在 Config。
  // 容器盒高 80px（球 40 + 上下各 20 热区），球心即容器垂直中心。
  var BALL_BOX_HALF = 40;

  function clampBallCenterY(centerY) {
    var h = window.innerHeight;
    if (centerY < BALL_BOX_HALF) return BALL_BOX_HALF;
    if (centerY > h - BALL_BOX_HALF) return h - BALL_BOX_HALF;
    return centerY;
  }

  // 菜单跟随悬浮球：水平放在球朝向页面中心的一侧，垂直与球心对齐并钳制在视口内
  function positionMenuNearBall(menu) {
    var ball = document.getElementById('bgm-floating-ball');
    if (!ball) return;
    var b = ball.getBoundingClientRect();
    var mw = menu.offsetWidth;
    var mh = menu.offsetHeight;
    var onLeft = (b.left + b.width / 2) < window.innerWidth / 2;
    var left = onLeft ? (b.right + 12) : (b.left - mw - 12);
    if (left < 8) left = 8;
    if (left > window.innerWidth - mw - 8) left = window.innerWidth - mw - 8;
    var top = b.top + b.height / 2 - mh / 2;
    if (top < 8) top = 8;
    if (top > window.innerHeight - mh - 8) top = window.innerHeight - mh - 8;
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    menu.style.transformOrigin = onLeft ? 'left center' : 'right center';
  }

  function createFloatingBall() {
    if (document.getElementById('bgm-floating-container')) return;

    var container = document.createElement('div');
    container.id = 'bgm-floating-container';

    var ball = document.createElement('div');
    ball.id = 'bgm-floating-ball';
    ball.innerHTML = BGM_LOGO_SVG;
    ball.title = 'Bangumi Sync（可拖动）';

    // 位置状态：读取持久化值，应用侧边类与垂直位置
    var pos = BS.Config.getFloatBallPos();

    function applyPosition() {
      container.classList.toggle('bgm-side-left', pos.side === 'left');
      container.classList.toggle('bgm-side-right', pos.side !== 'left');
      container.style.top = (clampBallCenterY(pos.ratio * window.innerHeight) - BALL_BOX_HALF) + 'px';
    }
    applyPosition();

    // 视口高度变化（窗口缩放、移动端旋转）时按比例重新定位并钳制；resize 事件同样合帧
    var resizeRafId = null;
    window.addEventListener('resize', function() {
      if (resizeRafId !== null) return;
      resizeRafId = requestAnimationFrame(function() {
        resizeRafId = null;
        applyPosition();
      });
    });

    var suppressClick = false;

    ball.addEventListener('click', function(e) {
      e.stopPropagation();

      // 拖拽结束的抬起会连带触发一次 click，必须吞掉，否则拖完球就弹菜单
      if (suppressClick) {
        suppressClick = false;
        return;
      }

      if (typeof BS.BangumiWatcher !== 'undefined' && BS.BangumiWatcher.isBangumiPage()) {
        var autoSyncState = (typeof BS.AutoSync !== 'undefined') ? BS.AutoSync.getState() : null;
        if (autoSyncState) {
          if (autoSyncState.searching) {
            showToast('搜索中，请稍候', 'info');
            return;
          }
          if (autoSyncState.matched && autoSyncState.candidates.length > 0) {
            var info = autoSyncState.videoInfo || BS.BangumiWatcher.extractBangumiInfo();
            showSearchResults(autoSyncState.candidates, info);
            return;
          }
          if (autoSyncState.searched && !autoSyncState.matched) {
            manualSearch();
            return;
          }
        }
        showBangumiMenu();
        return;
      }

      var autoSyncState = (typeof BS.AutoSync !== 'undefined') ? BS.AutoSync.getState() : null;
      var mode = BS.Config.getAutoSyncMode();

      if (mode === 'assist' && autoSyncState) {
        if (autoSyncState.searching) {
          showToast('搜索中，请稍候', 'info');
          return;
        }
        if (autoSyncState.matched && autoSyncState.candidates.length > 0) {
          var info = autoSyncState.videoInfo || BS.BiliWatcher.extractVideoInfo();
          showSearchResults(autoSyncState.candidates, info);
          return;
        }
        if (autoSyncState.searched && !autoSyncState.matched) {
          manualSearch();
          return;
        }
      }

      showFloatingMenu();
    });

    container.appendChild(ball);
    document.body.appendChild(container);

    var hoverDelay = 200;
    var hoverTimer = null;

    // ===== 拖动 =====
    // Pointer Events 统一鼠标/触摸；5px 位移阈值区分点击与拖动；
    // setPointerCapture 保证指针移出球体甚至窗口后仍能收到 pointerup。
    // pointermove 只记录最新坐标，样式写入合并到单个 requestAnimationFrame，
    // 避免 120Hz+ 指针设备一个显示帧内多次触发 reflow。
    var dragState = null;
    var dragRafId = null;
    var lastPointer = null;

    ball.addEventListener('pointerdown', function(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // pointercancel 路径不会派发 click，上一次拖拽的吞点击标记可能残留，按下时清零
      suppressClick = false;
      var rect = container.getBoundingClientRect();
      dragState = {
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        moved: false
      };
      if (ball.setPointerCapture) {
        try { ball.setPointerCapture(e.pointerId); } catch (err) { /* 忽略无效 pointerId */ }
      }
    });

    ball.addEventListener('pointermove', function(e) {
      if (!dragState) return;
      if (!dragState.moved) {
        if (Math.abs(e.clientX - dragState.startX) < 5 && Math.abs(e.clientY - dragState.startY) < 5) return;
        dragState.moved = true;
        container.classList.add('bgm-dragging');
        container.classList.remove('bgm-expanded');
        // 一次性状态：拖动期间水平定位改由内联 left 驱动，侧边类的 right 失效
        container.style.right = 'auto';
        if (hoverTimer) {
          clearTimeout(hoverTimer);
          hoverTimer = null;
        }
        closeFloatingMenu();
      }
      // 只记录最新坐标；样式写入与视口尺寸读取合并进单帧回调
      lastPointer = { x: e.clientX, y: e.clientY };
      if (dragRafId === null) {
        dragRafId = requestAnimationFrame(function() {
          dragRafId = null;
          if (!dragState || !lastPointer) return;
          var left = lastPointer.x - dragState.offsetX;
          var top = lastPointer.y - dragState.offsetY;
          var w = window.innerWidth;
          var h = window.innerHeight;
          // 容器盒 80 宽 80 高，限制在视口内（允许贴边各 20px 的半埋量）
          if (left < -20) left = -20;
          if (left > w - 60) left = w - 60;
          if (top < 0) top = 0;
          if (top > h - 80) top = h - 80;
          container.style.left = left + 'px';
          container.style.top = top + 'px';
        });
      }
    });

    function endDrag(e) {
      if (!dragState) return;
      var wasMoved = dragState.moved;
      dragState = null;
      // 丢弃未执行的帧回调，防止它在吸附定位后再次覆写内联样式
      if (dragRafId !== null) {
        cancelAnimationFrame(dragRafId);
        dragRafId = null;
      }
      lastPointer = null;
      if (!wasMoved) return;
      suppressClick = true;
      container.classList.remove('bgm-dragging');

      // 吸附：按球心横坐标决定靠左还是靠右；垂直位置钳制后按比例持久化
      var b = ball.getBoundingClientRect();
      var centerX = b.left + b.width / 2;
      var centerY = clampBallCenterY(b.top + b.height / 2);
      pos.side = centerX < window.innerWidth / 2 ? 'left' : 'right';
      pos.ratio = centerY / window.innerHeight;
      BS.Config.setFloatBallPos(pos);

      // 清掉拖动时的水平内联样式，交还给侧边类（恢复半埋 + 悬停展开）
      container.style.left = '';
      container.style.right = '';
      applyPosition();

      // 落点处指针仍悬在容器上则保持展开，交给随后的 mouseleave 半埋，与悬停语义一致
      if (e && typeof e.clientX === 'number') {
        var r = container.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          container.classList.add('bgm-expanded');
        }
      }
    }

    ball.addEventListener('pointerup', endDrag);
    ball.addEventListener('pointercancel', endDrag);

    container.addEventListener('mouseenter', function() {
      if (hoverTimer) clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function() {
        if (dragState && dragState.moved) return;
        container.classList.add('bgm-expanded');
      }, hoverDelay);
    });

    container.addEventListener('mouseleave', function() {
      if (hoverTimer) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
      }
      container.classList.remove('bgm-expanded');
    });

    initFullscreenDetection();
  }

  // ===== 菜单生命周期唯一收口 =====
  // 节点移除、document 点击监听注销、延迟注册定时器清理三者必须同进同退。
  // 此前切换菜单/点菜单项/拖动开始只 menu.remove() 不注销 closeMenu，
  // 残留闭包会让已移除的菜单 DOM 一直可达（条件性内存泄露）。
  var floatingMenuState = { menu: null, closeHandler: null, registerTimer: null };

  function closeFloatingMenu() {
    var s = floatingMenuState;
    if (s.registerTimer) {
      clearTimeout(s.registerTimer);
      s.registerTimer = null;
    }
    if (s.closeHandler) {
      document.removeEventListener('click', s.closeHandler);
      s.closeHandler = null;
    }
    if (s.menu) {
      s.menu.remove();
      s.menu = null;
    }
  }

  // 菜单 append 到 DOM 后调用：登记生命周期，并延迟注册 outside-click 关闭。
  // 延迟 100ms 是为了跳过打开菜单的那次 click 事件本身。
  function trackFloatingMenu(menu) {
    closeFloatingMenu();
    floatingMenuState.menu = menu;
    floatingMenuState.registerTimer = setTimeout(function() {
      floatingMenuState.registerTimer = null;
      floatingMenuState.closeHandler = function() { closeFloatingMenu(); };
      document.addEventListener('click', floatingMenuState.closeHandler);
    }, 100);
  }

  function showFloatingMenu() {
    if (document.getElementById('bgm-floating-menu')) {
      closeFloatingMenu();
      return;
    }

    var menu = document.createElement('div');
    menu.id = 'bgm-floating-menu';

    var items = [
      { icon: '🔍', text: '搜索并同步', action: searchAndSync },
      { icon: '✏️', text: '手动搜索', action: manualSearch },
      { icon: '➕', text: '添加当前 UP', action: addCurrentUp },
      { icon: '⭐', text: '番剧评分', action: rateSubject },
      { icon: '⚙️', text: '设置', action: showSettingsPanel }
    ];

    items.forEach(function(item) {
      var div = document.createElement('div');
      div.className = 'bgm-menu-item';
      div.innerHTML = item.icon + ' ' + item.text;
      div.addEventListener('click', function(e) {
        e.stopPropagation();
        closeFloatingMenu();
        item.action();
      });
      menu.appendChild(div);
    });

    document.body.appendChild(menu);
    positionMenuNearBall(menu);
    trackFloatingMenu(menu);
  }

  function showBangumiMenu() {
    if (document.getElementById('bgm-floating-menu')) {
      closeFloatingMenu();
      return;
    }

    var menu = document.createElement('div');
    menu.id = 'bgm-floating-menu';

    var items = [
      { icon: '🔍', text: '搜索并同步', action: searchAndSync },
      { icon: '✏️', text: '手动搜索', action: manualSearch },
      { icon: '⚙️', text: '设置', action: showSettingsPanel }
    ];

    items.forEach(function(item) {
      var div = document.createElement('div');
      div.className = 'bgm-menu-item';
      div.innerHTML = item.icon + ' ' + item.text;
      div.addEventListener('click', function(e) {
        e.stopPropagation();
        closeFloatingMenu();
        item.action();
      });
      menu.appendChild(div);
    });

    document.body.appendChild(menu);
    positionMenuNearBall(menu);
    trackFloatingMenu(menu);
  }

  function searchAndSync() {
    var isBangumi = typeof BS.BangumiWatcher !== 'undefined' && BS.BangumiWatcher.isBangumiPage();

    if (isBangumi) {
      var bgmInfo = BS.BangumiWatcher.extractBangumiInfo();
      if (!bgmInfo.title) {
        showToast('无法获取番剧信息', 'error');
        return;
      }
      showToast('正在搜索: ' + bgmInfo.title, 'info');
      BS.BangumiAPI.searchSubjects(bgmInfo.title, { limit: 10 })
        .then(function(res) {
          var candidates = res && res.data ? res.data : [];
          if (!candidates.length) {
            showToast('未找到匹配条目', 'error');
            return;
          }
          showSearchResults(candidates, { title: bgmInfo.title, ep: bgmInfo.ep, episodeTitle: bgmInfo.episodeTitle, url: bgmInfo.url, pageType: 'bangumi' });
        })
        .catch(function(err) {
          showToast('搜索失败: ' + err.message, 'error');
        });
      return;
    }

    var info = BS.BiliWatcher.extractVideoInfo();
    if (!info.upName) {
      showToast('无法识别 UP 信息', 'error');
      return;
    }

    var upConfig = BS.Config.getUpConfig(info.upName) || (info.uid && BS.Config.getUpConfig(info.uid));
    if (!upConfig) {
      showToast('当前 UP 不在白名单中', 'error');
      return;
    }

    var searchTitle = BS.Matcher.extractAnimeTitle(info.title);
    showToast('正在搜索: ' + searchTitle, 'info');

    BS.BangumiAPI.searchSubjects(searchTitle, { limit: 10 })
      .then(function(res) {
        var candidates = res && res.data ? res.data : [];
        if (!candidates.length) {
          showToast('未找到匹配条目', 'error');
          return;
        }
        showSearchResults(candidates, info);
      })
      .catch(function(err) {
        showToast('搜索失败: ' + err.message, 'error');
      });
  }

  function tmplSearchResults(candidates) {
    var itemsHtml = candidates.map(function(item, idx) {
      var name = item.name_cn || item.name || '未知';
      var origName = item.name || '';
      var score = item.score ? '评分: ' + item.score : '';
      var date = item.date || '';
      return [
        '<div class="bgm-result-item" data-index="' + idx + '" data-id="' + escHTML(String(item.id)) + '" style="padding:12px 16px;border-bottom:1px solid #eee;cursor:pointer;transition:background 0.2s">',
        '<div style="font-weight:600;font-size:15px">' + escHTML(name) + '</div>',
        origName ? '<div style="font-size:12px;color:#666;margin-top:2px">' + escHTML(origName) + '</div>' : '',
        '<div style="font-size:12px;color:#999;margin-top:4px">' + escHTML(score) + (score && date ? ' | ' : '') + escHTML(date) + '</div>',
        '</div>'
      ].join('');
    }).join('');

    return [
      '<div style="padding:14px 16px;background:#fb7299;color:#fff;font-weight:600;display:flex;justify-content:space-between;align-items:center">',
      '<span>搜索结果</span>',
      '<span id="bgm-close" style="cursor:pointer;font-size:20px">×</span>',
      '</div>',
      '<div style="max-height:60vh;overflow:auto">' + itemsHtml + '</div>',
      '<div style="padding:10px 16px;text-align:center;border-top:1px solid #eee">',
      '<button id="bgm-manual-search" style="padding:6px 12px;border:1px solid #ddd;border-radius:4px;background:#fff;cursor:pointer">没有我要的，手动输入搜索</button>',
      '</div>'
    ].join('');
  }

  function showSearchResults(candidates, videoInfo) {
    closeOverlay();

    var panel = document.createElement('div');
    panel.id = 'bgm-sync-panel';
    panel.style.width = '500px';
    panel.innerHTML = tmplSearchResults(candidates);

    document.body.appendChild(panel);

    document.getElementById('bgm-close').addEventListener('click', closeOverlay);
    document.getElementById('bgm-manual-search').addEventListener('click', function() {
      closeOverlay();
      manualSearch();
    });

    var items = panel.querySelectorAll('.bgm-result-item');
    for (var i = 0; i < items.length; i++) {
      (function(item) {
      item.addEventListener('mouseenter', function() {
        this.style.background = '#f5f5f5';
      });
      item.addEventListener('mouseleave', function() {
        this.style.background = 'transparent';
      });
      item.addEventListener('click', function() {
        var idx = parseInt(this.getAttribute('data-index'), 10);
        var subjectId = parseInt(this.getAttribute('data-id'), 10);
        closeOverlay();
        showEpisodeInput(candidates[idx], videoInfo);
      });
      })(items[i]);
    }
  }

  function tmplEpisodeInput(subject, videoInfo, detectedEp) {
    var subjectName = subject.name_cn || subject.name || '未知番剧';
    var detectedText = detectedEp ? '识别到集数: 第 ' + detectedEp + ' 话' : '未识别到集数，请手动输入';

    return [
      '<div style="padding:14px 16px;background:#fb7299;color:#fff;font-weight:600;display:flex;justify-content:space-between;align-items:center">',
      '<span>同步到 Bangumi</span>',
      '<span id="bgm-close" style="cursor:pointer;font-size:20px">×</span>',
      '</div>',
      '<div style="padding:20px">',
      '<div style="margin-bottom:16px">',
      '<div style="font-size:13px;color:#666;margin-bottom:4px">番剧</div>',
      '<div style="font-weight:600">' + escHTML(subjectName) + '</div>',
      '</div>',
      '<div style="margin-bottom:16px">',
      '<div style="font-size:13px;color:#666;margin-bottom:4px">视频标题</div>',
      '<div style="font-size:13px;color:#333;background:#f5f5f5;padding:8px;border-radius:4px">' + escHTML(videoInfo.title) + '</div>',
      '</div>',
      '<div style="margin-bottom:20px">',
      '<div style="font-size:13px;color:#666;margin-bottom:4px">' + detectedText + '</div>',
      '<div style="display:flex;align-items:center;gap:8px">',
      '<span style="font-size:14px">第</span>',
      '<input id="bgm-ep-input" type="number" value="' + (detectedEp || 1) + '" min="1" style="width:80px;padding:8px;border:1px solid #ddd;border-radius:6px;text-align:center;font-size:16px">',
      '<span style="font-size:14px">话</span>',
      '</div>',
      '</div>',
      '<div style="margin-bottom:16px;padding:10px 12px;background:#f9f9f9;border-radius:8px">',
      '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;color:#666">',
      '<input id="bgm-fill-previous" type="checkbox" style="width:16px;height:16px;cursor:pointer">',
      '<span>补全前面集数（将第 1~N 话一并标记为看过）</span>',
      '</label>',
      '</div>',
      '<div style="display:flex;justify-content:flex-end;gap:10px">',
      '<button id="bgm-cancel" style="padding:8px 16px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer">取消</button>',
      '<button id="bgm-confirm" style="padding:8px 16px;border:0;border-radius:6px;background:#fb7299;color:#fff;cursor:pointer">确认同步</button>',
      '</div>',
      '</div>'
    ].join('');
  }

  function showEpisodeInput(subject, videoInfo) {
    closeOverlay();

    var detectedEp = null;
    if (videoInfo && videoInfo.pageType === 'bangumi') {
      detectedEp = BS.BangumiWatcher.extractEpisode();
    } else {
      var epResult = BS.Matcher.extractEpisode(videoInfo.title);
      detectedEp = epResult ? epResult.ep : null;
    }

    var panel = document.createElement('div');
    panel.id = 'bgm-sync-panel';
    panel.style.width = '400px';
    panel.innerHTML = tmplEpisodeInput(subject, videoInfo, detectedEp);

    document.body.appendChild(panel);

    setTimeout(function() {
      var input = document.getElementById('bgm-ep-input');
      input.focus();
      input.select();
    }, 100);

    document.getElementById('bgm-close').addEventListener('click', closeOverlay);
    document.getElementById('bgm-cancel').addEventListener('click', closeOverlay);
    document.getElementById('bgm-confirm').addEventListener('click', function() {
      var ep = parseInt(document.getElementById('bgm-ep-input').value, 10);
      if (!ep || ep < 1) {
        showToast('请输入有效的集数', 'error');
        return;
      }
      var fillPrevious = document.getElementById('bgm-fill-previous').checked;
      closeOverlay();

      var mode = BS.Config.getAutoSyncMode();
      if (mode === 'assist' || mode === 'auto') {
        if (!videoInfo || videoInfo.pageType !== 'bangumi') {
          var cleanTitle = BS.Matcher.extractAnimeTitle(videoInfo.title);
          BS.Config.confirmSubject(videoInfo.upName, cleanTitle, subject.id);
        }
      }

      BS.Orchestrator.sync(subject.id, ep, { fillPrevious: fillPrevious, subjectName: subject.name_cn || subject.name || null })
        .then(function(synced) {
          // 手动确认同步成功后同样复位到原始状态；失败则保留状态便于重试
          if (synced && typeof BS.AutoSync !== 'undefined' && BS.AutoSync.reset) {
            BS.AutoSync.reset();
          }
        });
    });

    document.getElementById('bgm-ep-input').addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        document.getElementById('bgm-confirm').click();
      }
    });
  }

  function manualSearch() {
    closeOverlay();

    var panel = document.createElement('div');
    panel.id = 'bgm-sync-panel';
    panel.style.width = '400px';

    panel.innerHTML = [
      '<div style="padding:14px 16px;background:#fb7299;color:#fff;font-weight:600;display:flex;justify-content:space-between;align-items:center">',
      '<span>手动搜索</span>',
      '<span id="bgm-close" style="cursor:pointer;font-size:20px">×</span>',
      '</div>',
      '<div style="padding:20px">',
      '<div style="margin-bottom:16px">',
      '<div style="font-size:13px;color:#666;margin-bottom:8px">输入番剧名称搜索</div>',
      '<input id="bgm-search-input" type="text" placeholder="例如：葬送的芙莉莲" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;font-size:14px;box-sizing:border-box">',
      '</div>',
      '<div style="display:flex;justify-content:flex-end;gap:10px">',
      '<button id="bgm-cancel" style="padding:8px 16px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer">取消</button>',
      '<button id="bgm-search" style="padding:8px 16px;border:0;border-radius:6px;background:#fb7299;color:#fff;cursor:pointer">搜索</button>',
      '</div>',
      '</div>'
    ].join('');

    document.body.appendChild(panel);

    setTimeout(function() {
      document.getElementById('bgm-search-input').focus();
    }, 100);

    document.getElementById('bgm-close').addEventListener('click', closeOverlay);
    document.getElementById('bgm-cancel').addEventListener('click', closeOverlay);
    document.getElementById('bgm-search').addEventListener('click', function() {
      var keyword = document.getElementById('bgm-search-input').value.trim();
      if (!keyword) {
        showToast('请输入搜索关键词', 'error');
        return;
      }
      closeOverlay();

      var info = BS.BiliWatcher.extractVideoInfo();
      showToast('正在搜索: ' + keyword, 'info');

      BS.BangumiAPI.searchSubjects(keyword, { limit: 10 })
        .then(function(res) {
          var candidates = res && res.data ? res.data : [];
          if (!candidates.length) {
            showToast('未找到匹配条目', 'error');
            return;
          }
          showSearchResults(candidates, info);
        })
        .catch(function(err) {
          showToast('搜索失败: ' + err.message, 'error');
        });
    });

    document.getElementById('bgm-search-input').addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        document.getElementById('bgm-search').click();
      }
    });
  }

  var COLLECTION_TYPES = [
    { value: 1, label: '想看' },
    { value: 2, label: '看过' },
    { value: 3, label: '在看' },
    { value: 4, label: '搁置' },
    { value: 5, label: '抛弃' }
  ];

  function tmplRatePanel(subject, userCollection, overallRating) {
    var subjectName = subject.name_cn || subject.name || '未知番剧';
    var origName = subject.name || '';
    var score = overallRating ? overallRating.score : null;
    var ratingCount = overallRating ? overallRating.total : 0;
    var userRate = userCollection ? userCollection.rate : 0;
    var userType = userCollection ? userCollection.type : 0;

    var starsHtml = '';
    for (var s = 1; s <= 10; s++) {
      var filled = s <= userRate;
      starsHtml += '<span class="bgm-star" data-score="' + s + '" style="cursor:pointer;font-size:24px;color:' + (filled ? '#fadb14' : '#d9d9d9') + ';transition:color 0.15s">' + (filled ? '★' : '☆') + '</span>';
    }

    var typeOptions = COLLECTION_TYPES.map(function(t) {
      return '<option value="' + t.value + '"' + (t.value === userType ? ' selected' : '') + '>' + t.label + '</option>';
    }).join('');

    return [
      '<div style="padding:14px 16px;background:#fb7299;color:#fff;font-weight:600;display:flex;justify-content:space-between;align-items:center">',
      '<span>番剧评分</span>',
      '<span id="bgm-close" style="cursor:pointer;font-size:20px">×</span>',
      '</div>',
      '<div style="padding:20px">',
      '<div style="margin-bottom:16px">',
      '<div style="font-weight:600;font-size:16px">' + escHTML(subjectName) + '</div>',
      origName && origName !== subjectName ? '<div style="font-size:12px;color:#999;margin-top:2px">' + escHTML(origName) + '</div>' : '',
      '<a href="https://bgm.tv/subject/' + subject.id + '" target="_blank" style="font-size:12px;color:#fb7299;margin-top:4px;display:inline-block">在 Bangumi 中查看 →</a>',
      '</div>',
      '<div style="margin-bottom:16px;padding:10px 12px;background:#f9f9f9;border-radius:8px">',
      '<div style="font-size:13px;color:#666;margin-bottom:4px">Bangumi 评分</div>',
      score ? '<div style="font-size:24px;font-weight:700;color:#fb7299">' + score.toFixed(1) + '<span style="font-size:13px;color:#999;font-weight:400"> / 10</span></div>' +
              '<div style="font-size:12px;color:#999">' + ratingCount + ' 人评分</div>'
            : '<div style="font-size:14px;color:#999">暂无评分</div>',
      '</div>',
      '<div style="margin-bottom:16px">',
      '<div style="font-size:13px;color:#666;margin-bottom:8px">我的评分</div>',
      '<div id="bgm-stars" style="display:flex;gap:2px;margin-bottom:4px">' + starsHtml + '</div>',
      '<div id="bgm-rate-display" style="font-size:13px;color:#999">' + (userRate > 0 ? userRate + ' / 10' : '未评分') + '</div>',
      '</div>',
      '<div style="margin-bottom:20px">',
      '<div style="font-size:13px;color:#666;margin-bottom:8px">收藏状态</div>',
      '<select id="bgm-collection-type" style="width:100%;padding:8px 12px;border:1px solid #ddd;border-radius:6px;font-size:14px;cursor:pointer">' + typeOptions + '</select>',
      '</div>',
      '<div style="display:flex;justify-content:flex-end;gap:10px">',
      '<button id="bgm-cancel" style="padding:8px 16px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer">取消</button>',
      '<button id="bgm-submit-rate" style="padding:8px 16px;border:0;border-radius:6px;background:#fb7299;color:#fff;cursor:pointer">提交评分</button>',
      '</div>',
      '</div>'
    ].join('');
  }

  function rateSubject() {
    var token = BS.Config.getAccessToken();
    if (!token) {
      showToast('未配置 Bangumi Token', 'error');
      return;
    }

    var isBangumi = typeof BS.BangumiWatcher !== 'undefined' && BS.BangumiWatcher.isBangumiPage();

    if (isBangumi) {
      var bgmInfo = BS.BangumiWatcher.extractBangumiInfo();
      if (!bgmInfo.title) {
        showToast('无法获取番剧信息', 'error');
        return;
      }
      showToast('正在搜索: ' + bgmInfo.title, 'info');
      BS.BangumiAPI.searchSubjects(bgmInfo.title, { limit: 5 })
        .then(function(res) {
          var candidates = res && res.data ? res.data : [];
          if (!candidates.length) {
            showToast('未找到匹配条目', 'error');
            return;
          }
          openRatePanel(candidates[0]);
        })
        .catch(function(err) {
          showToast('搜索失败: ' + err.message, 'error');
        });
      return;
    }

    var info = BS.BiliWatcher.extractVideoInfo();
    if (!info.upName) {
      showToast('无法识别当前视频的 UP', 'error');
      return;
    }

    var upConfig = BS.Config.getUpConfig(info.upName) || (info.uid && BS.Config.getUpConfig(info.uid));
    if (!upConfig) {
      showToast('当前 UP 不在白名单中', 'error');
      return;
    }

    var cleanTitle = BS.Matcher.extractAnimeTitle(info.title);
    var confirmedId = BS.Config.getConfirmedSubjectId(info.upName, cleanTitle);

    if (confirmedId) {
      BS.BangumiAPI.getSubjectDetail(confirmedId)
        .then(function(subject) {
          if (subject) {
            openRatePanel(subject);
          } else {
            showToast('无法获取番剧信息', 'error');
          }
        })
        .catch(function() {
          showToast('无法获取番剧信息', 'error');
        });
      return;
    }

    showToast('正在搜索: ' + cleanTitle, 'info');
    BS.BangumiAPI.searchSubjects(cleanTitle, { limit: 5 })
      .then(function(res) {
        var candidates = res && res.data ? res.data : [];
        if (!candidates.length) {
          showToast('未找到匹配条目', 'error');
          return;
        }
        openRatePanel(candidates[0]);
      })
      .catch(function(err) {
        showToast('搜索失败: ' + err.message, 'error');
      });
  }

  function openRatePanel(subject) {
    closeOverlay();

    var subjectId = subject.id;
    var overallRating = subject.rating || null;

    showToast('正在获取评分信息...', 'info');

    BS.BangumiAPI.getUserCollection(subjectId)
      .then(function(userCol) {
        showRatePanelUI(subject, userCol, overallRating);
      })
      .catch(function() {
        showRatePanelUI(subject, null, overallRating);
      });
  }

  function showRatePanelUI(subject, userCollection, overallRating) {
    closeOverlay();

    var panel = document.createElement('div');
    panel.id = 'bgm-sync-panel';
    panel.style.width = '400px';
    panel.innerHTML = tmplRatePanel(subject, userCollection, overallRating);

    document.body.appendChild(panel);

    var currentRate = userCollection ? userCollection.rate : 0;

    var stars = panel.querySelectorAll('.bgm-star');
    for (var i = 0; i < stars.length; i++) {
      (function(star) {
        star.addEventListener('mouseenter', function() {
          var score = parseInt(this.getAttribute('data-score'), 10);
          for (var j = 0; j < stars.length; j++) {
            var s = parseInt(stars[j].getAttribute('data-score'), 10);
            stars[j].textContent = s <= score ? '★' : '☆';
            stars[j].style.color = s <= score ? '#fadb14' : '#d9d9d9';
          }
        });
        star.addEventListener('mouseleave', function() {
          for (var j = 0; j < stars.length; j++) {
            var s = parseInt(stars[j].getAttribute('data-score'), 10);
            stars[j].textContent = s <= currentRate ? '★' : '☆';
            stars[j].style.color = s <= currentRate ? '#fadb14' : '#d9d9d9';
          }
        });
        star.addEventListener('click', function() {
          var score = parseInt(this.getAttribute('data-score'), 10);
          if (currentRate === score) {
            currentRate = 0;
          } else {
            currentRate = score;
          }
          var display = document.getElementById('bgm-rate-display');
          if (display) display.textContent = currentRate > 0 ? currentRate + ' / 10' : '未评分';
          for (var j = 0; j < stars.length; j++) {
            var s = parseInt(stars[j].getAttribute('data-score'), 10);
            stars[j].textContent = s <= currentRate ? '★' : '☆';
            stars[j].style.color = s <= currentRate ? '#fadb14' : '#d9d9d9';
          }
        });
      })(stars[i]);
    }

    document.getElementById('bgm-close').addEventListener('click', closeOverlay);
    document.getElementById('bgm-cancel').addEventListener('click', closeOverlay);

    document.getElementById('bgm-submit-rate').addEventListener('click', function() {
      var typeVal = parseInt(document.getElementById('bgm-collection-type').value, 10);
      var payload = { type: typeVal };
      if (currentRate > 0) payload.rate = currentRate;

      showToast('正在提交评分...', 'info');

      BS.BangumiAPI.updateCollection(subject.id, payload)
        .then(function() {
          closeOverlay();
          var msg = currentRate > 0 ? '评分已提交: ' + currentRate + ' 分' : '收藏状态已更新';
          showToast(msg, 'success');
        })
        .catch(function(err) {
          showToast('提交失败: ' + err.message, 'error');
        });
    });
  }

  function addCurrentUp() {
    var info = BS.BiliWatcher.extractVideoInfo();
    if (!info.upName) {
      showToast('无法识别当前视频的 UP', 'error');
      return;
    }

    var added = BS.Config.addUp({
      upName: info.upName,
      uid: info.uid || null,
      matchMode: info.uid ? 'both' : 'name',
      enabled: true
    });

    if (!added) {
      showToast('UP 已在白名单中: ' + info.upName, 'info');
      return;
    }

    showToast('已添加 UP: ' + info.upName, 'success');
  }

  function tmplSettingsPanel(upList, configs) {
    var upHtml = upList.map(function(up, idx) {
      var isEnabled = up.enabled !== false;
      var toggleLabel = isEnabled ? '启用' : '已禁用';
      var toggleStyle = isEnabled
        ? 'padding:4px 10px;border:1px solid #52c41a;border-radius:4px;color:#52c41a;background:#fff;cursor:pointer;font-size:12px'
        : 'padding:4px 10px;border:1px solid #999;border-radius:4px;color:#999;background:#f5f5f5;cursor:pointer;font-size:12px';
      return [
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #eee">',
        '<div' + (isEnabled ? '' : ' style="opacity:0.5"') + '>',
        '<div style="font-weight:500">' + escHTML(up.upName || '未命名') + '</div>',
        up.uid ? '<div style="font-size:12px;color:#999">UID: ' + escHTML(String(up.uid)) + '</div>' : '',
        '</div>',
        '<div style="display:flex;gap:6px">',
        '<button class="bgm-toggle-up" data-index="' + idx + '" style="' + toggleStyle + '">' + toggleLabel + '</button>',
        '<button class="bgm-remove-up" data-index="' + idx + '" style="padding:4px 10px;border:1px solid #ff4d4f;border-radius:4px;color:#ff4d4f;background:#fff;cursor:pointer;font-size:12px">删除</button>',
        '</div>',
        '</div>'
      ].join('');
    }).join('');

    return [
      '<div style="padding:14px 16px;background:#fb7299;color:#fff;font-weight:600;display:flex;justify-content:space-between;align-items:center">',
      '<span>设置</span>',
      '<span id="bgm-close" style="cursor:pointer;font-size:20px">×</span>',
      '</div>',
      '<div style="padding:20px;max-height:60vh;overflow:auto">',
      '<div style="margin-bottom:20px">',
      '<div style="font-size:13px;color:#666;margin-bottom:8px">Access Token</div>',
      '<input id="bgm-token-input" type="text" value="' + escHTML(configs.token) + '" placeholder="在 next.bgm.tv/demo/access-token 生成" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;font-size:14px;box-sizing:border-box">',
      '<div style="font-size:12px;color:#999;margin-top:4px">Token 地址: <a href="https://next.bgm.tv/demo/access-token" target="_blank" style="color:#fb7299">next.bgm.tv/demo/access-token</a></div>',
      '</div>',
      '<div style="margin-bottom:20px">',
      '<div style="font-size:13px;color:#666;margin-bottom:8px">API 地址</div>',
      '<input id="bgm-api-base-input" type="text" value="' + escHTML(configs.apiBaseUrl) + '" placeholder="' + escHTML(configs.defaultApiBaseUrl) + '" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;font-size:14px;box-sizing:border-box">',
      '<div style="font-size:12px;color:#999;margin-top:4px">原站无法访问时可改为镜像/反代地址，留空恢复默认 ' + escHTML(configs.defaultApiBaseUrl) + '</div>',
      '<div style="font-size:12px;color:#e8a000;margin-top:4px">⚠️ Token 会随请求发送到此地址，请仅填写可信镜像；自建反代需开启 CORS（含 OPTIONS 预检与 Authorization 头）</div>',
      '</div>',
      '<div style="margin-bottom:20px">',
      '<div style="font-size:13px;color:#666;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">',
      '<span>UP 白名单</span>',
      '<button id="bgm-add-up-btn" style="padding:4px 12px;border:0;border-radius:4px;background:#1890ff;color:#fff;cursor:pointer;font-size:12px">+ 添加</button>',
      '</div>',
      '<div style="border:1px solid #eee;border-radius:8px;padding:0 12px;max-height:200px;overflow:auto">',
      upHtml || '<div style="padding:20px;text-align:center;color:#999;font-size:13px">暂无 UP，点击上方按钮添加</div>',
      '</div>',
      '</div>',
      '<div style="margin-bottom:20px;padding:12px;background:#f9f9f9;border-radius:8px">',
      '<div style="font-size:13px;color:#666;margin-bottom:8px;font-weight:500">自动同步模式</div>',
      '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px;margin-bottom:8px">',
      '<input name="bgm-auto-sync-mode" type="radio" value="off" ' + (configs.autoSyncMode === 'off' ? 'checked' : '') + ' style="width:16px;height:16px;cursor:pointer">',
      '<span>关闭 — 保持现有手动流程</span>',
      '</label>',
      '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px;margin-bottom:8px">',
      '<input name="bgm-auto-sync-mode" type="radio" value="assist" ' + (configs.autoSyncMode === 'assist' ? 'checked' : '') + ' style="width:16px;height:16px;cursor:pointer">',
      '<span>智能辅助 — 自动搜索，点击悬浮球快速同步</span>',
      '</label>',
      '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px">',
      '<input name="bgm-auto-sync-mode" type="radio" value="auto" ' + (configs.autoSyncMode === 'auto' ? 'checked' : '') + ' style="width:16px;height:16px;cursor:pointer">',
      '<span style="color:#ff4d4f">全自动（实验性）⚠️ — 播放后自动同步，无需操作</span>',
      '</label>',
      '</div>',
      '<div style="margin-bottom:16px;padding:12px;background:#f9f9f9;border-radius:8px">',
      '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px">',
      '<input id="bgm-hide-wide" type="checkbox" ' + (configs.hideOnWide ? 'checked' : '') + ' style="width:16px;height:16px;cursor:pointer">',
      '<span>视频宽屏/全屏时自动隐藏悬浮球</span>',
      '</label>',
      '<div style="font-size:12px;color:#999;margin-top:4px;margin-left:24px">避免遮挡视频画面</div>',
      '</div>',
      '<div style="margin-bottom:20px;padding:12px;background:#f9f9f9;border-radius:8px">',
      '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px">',
      '<input id="bgm-enable-dedup" type="checkbox" ' + (configs.enableDedup ? 'checked' : '') + ' style="width:16px;height:16px;cursor:pointer">',
      '<span>防重复同步</span>',
      '</label>',
      '<div style="display:flex;align-items:center;gap:8px;margin-top:8px;margin-left:24px">',
      '<span style="font-size:13px;color:#666">同一集在</span>',
      '<input id="bgm-dedup-hours" type="number" value="' + escHTML(String(configs.dedupHours)) + '" min="1" max="720" style="width:60px;padding:4px 8px;border:1px solid #ddd;border-radius:4px;text-align:center;font-size:14px">',
      '<span style="font-size:13px;color:#666">小时内不会重复同步</span>',
      '</div>',
      '</div>',
      '<div style="margin-bottom:20px;padding:12px;background:#f9f9f9;border-radius:8px">',
      '<div style="font-size:13px;color:#666;margin-bottom:8px;font-weight:500">数据管理</div>',
      '<div style="display:flex;flex-wrap:wrap;gap:8px">',
      '<button id="bgm-export-btn" class="bgm-data-section-btn">📤 导出数据</button>',
      '<button id="bgm-import-btn" class="bgm-data-section-btn">📥 导入数据</button>',
      '<button id="bgm-history-btn" class="bgm-data-section-btn">📋 同步历史</button>',
      '<button id="bgm-clear-all-btn" class="bgm-data-section-btn danger">🗑️ 清空数据</button>',
      '</div>',
      '</div>',
      '<div style="display:flex;justify-content:flex-end;gap:10px">',
      '<button id="bgm-cancel" style="padding:8px 16px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer">取消</button>',
      '<button id="bgm-save" style="padding:8px 16px;border:0;border-radius:6px;background:#fb7299;color:#fff;cursor:pointer">保存设置</button>',
      '</div>',
      '</div>'
    ].join('');
  }

  function showSettingsPanel() {
    closeOverlay();

    var upList = BS.Config.getUpWhitelist();

    var panel = document.createElement('div');
    panel.id = 'bgm-sync-panel';
    panel.style.width = '450px';

    var configs = {
      token: BS.Config.getAccessToken(),
      apiBaseUrl: BS.Config.getApiBaseUrl(),
      defaultApiBaseUrl: BS.Config.getDefaultApiBaseUrl(),
      hideOnWide: BS.Config.getHideOnWide(),
      enableDedup: BS.Config.getEnableDedup(),
      dedupHours: BS.Config.getDedupHours(),
      autoSyncMode: BS.Config.getAutoSyncMode()
    };

    panel.innerHTML = tmplSettingsPanel(upList, configs);

    document.body.appendChild(panel);

    document.getElementById('bgm-close').addEventListener('click', closeOverlay);
    document.getElementById('bgm-cancel').addEventListener('click', closeOverlay);

    document.getElementById('bgm-save').addEventListener('click', function() {
      var token = document.getElementById('bgm-token-input').value.trim();
      var apiBaseUrl = document.getElementById('bgm-api-base-input').value.trim();
      var hideWide = document.getElementById('bgm-hide-wide').checked;
      var enableDedup = document.getElementById('bgm-enable-dedup').checked;

      var autoSyncModeEls = document.getElementsByName('bgm-auto-sync-mode');
      var selectedMode = 'assist';
      for (var i = 0; i < autoSyncModeEls.length; i++) {
        if (autoSyncModeEls[i].checked) {
          selectedMode = autoSyncModeEls[i].value;
          break;
        }
      }

      BS.Config.setAccessToken(token);
      BS.Config.setApiBaseUrl(apiBaseUrl);
      BS.Config.setHideOnWide(hideWide);
      BS.Config.setEnableDedup(enableDedup);
      var dedupHours = parseInt(document.getElementById('bgm-dedup-hours').value, 10);
      BS.Config.setDedupHours(dedupHours);
      BS.Config.setAutoSyncMode(selectedMode);
      closeOverlay();
      showToast('设置已保存', 'success');
    });

    document.getElementById('bgm-add-up-btn').addEventListener('click', function() {
      var name = prompt('请输入 UP 名称:');
      if (!name) return;
      var uid = prompt('请输入 UID (可选):');

      var added = BS.Config.addUp({
        upName: name.trim(),
        uid: uid ? uid.trim() : null,
        matchMode: uid ? 'both' : 'name',
        enabled: true
      });

      if (!added) {
        showToast('UP 已在白名单中: ' + name, 'info');
        return;
      }

      closeOverlay();
      showSettingsPanel();
      showToast('已添加 UP: ' + name, 'success');
    });

    var removeBtns = panel.querySelectorAll('.bgm-remove-up');
    for (var j = 0; j < removeBtns.length; j++) {
      removeBtns[j].addEventListener('click', function() {
        var idx = parseInt(this.getAttribute('data-index'), 10);
        var upList = BS.Config.getUpWhitelist();
        if (confirm('确定删除 UP "' + upList[idx].upName + '" 吗？')) {
          BS.Config.removeUp(upList[idx].upName);
          closeOverlay();
          showSettingsPanel();
          showToast('已删除', 'success');
        }
      });
    }

    var toggleBtns = panel.querySelectorAll('.bgm-toggle-up');
    for (var k = 0; k < toggleBtns.length; k++) {
      toggleBtns[k].addEventListener('click', function() {
        var idx = parseInt(this.getAttribute('data-index'), 10);
        var upList = BS.Config.getUpWhitelist();
        BS.Config.toggleUpEnabled(upList[idx].upName);
        closeOverlay();
        showSettingsPanel();
      });
    }

    var exportBtn = document.getElementById('bgm-export-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function() {
        closeOverlay();
        BS.UI.exportData();
      });
    }

    var importBtn = document.getElementById('bgm-import-btn');
    if (importBtn) {
      importBtn.addEventListener('click', function() {
        closeOverlay();
        BS.UI.importData();
      });
    }

    var historyBtn = document.getElementById('bgm-history-btn');
    if (historyBtn) {
      historyBtn.addEventListener('click', function() {
        BS.UI.showSyncHistory();
      });
    }

    var clearAllBtn = document.getElementById('bgm-clear-all-btn');
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', function() {
        BS.UI.clearAllData();
      });
    }
  }

  function exportData() {
    var jsonStr = BS.Config.exportData();
    var blob = new Blob([jsonStr], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'bilibili2bangumi-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('数据已导出', 'success');
  }

  function importData() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.style.display = 'none';
    document.body.appendChild(input);

    // 幂等清理：change、cancel、读取完成、读取失败统一出口径。
    // 此前只在 change 相关回调里移除，用户取消文件选择时（浏览器派发
    // cancel 或不派发任何事件），隐藏 input 会永久留在 body 里累积。
    function cleanup() {
      input.remove();
    }

    input.addEventListener('cancel', cleanup);
    input.addEventListener('change', function(e) {
      var file = e.target.files[0];
      if (!file) {
        cleanup();
        return;
      }

      var reader = new FileReader();
      reader.onload = function(evt) {
        cleanup();
        var content = evt.target.result;
        var result = BS.Config.importData(content);
        if (result.success) {
          showToast('数据导入成功', 'success');
        } else {
          showToast('导入失败: ' + result.error, 'error');
        }
      };
      reader.onerror = function() {
        cleanup();
        showToast('读取文件失败', 'error');
      };
      reader.readAsText(file);
    });

    input.click();
  }

  function showSyncHistory() {
    closeOverlay();

    var history = BS.Config.getSyncHistory();
    var subjectNames = BS.Config.getSubjectNames();
    var entries = [];
    for (var key in history) {
      if (history.hasOwnProperty(key)) {
        var parts = key.split('_');
        var subjectId = parts.slice(0, -1).join('_');
        var ep = parseInt(parts[parts.length - 1], 10);
        var ts = history[key];
        var name = subjectNames[subjectId] || null;
        entries.push({ subjectId: subjectId, ep: ep, timestamp: ts, name: name });
      }
    }

    entries.sort(function(a, b) { return b.timestamp - a.timestamp; });

    var historyHtml = entries.length > 0
      ? entries.slice(0, 100).map(function(entry) {
          var date = new Date(entry.timestamp);
          var dateStr = date.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
          var label = entry.name
            ? escHTML(entry.name) + ' 第 ' + entry.ep + ' 话'
            : '条目 ' + entry.subjectId + ' 第 ' + entry.ep + ' 话';
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #eee;font-size:13px">' +
            '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:12px">' + label + '</span>' +
            '<span style="color:#999;flex-shrink:0">' + dateStr + '</span></div>';
        }).join('')
      : '<div style="padding:30px;text-align:center;color:#999">暂无同步记录</div>';

    var panel = document.createElement('div');
    panel.id = 'bgm-sync-panel';
    panel.style.width = '450px';
    panel.innerHTML = [
      '<div style="padding:14px 16px;background:#fb7299;color:#fff;font-weight:600;display:flex;justify-content:space-between;align-items:center">',
      '<span>同步历史</span>',
      '<span id="bgm-close" style="cursor:pointer;font-size:20px">×</span>',
      '</div>',
      '<div style="max-height:60vh;overflow:auto;padding:12px">',
      '<div style="font-size:12px;color:#999;margin-bottom:8px">最近 100 条记录</div>',
      historyHtml,
      '</div>',
      '<div style="padding:12px;border-top:1px solid #eee;display:flex;justify-content:flex-end">',
      '<button id="bgm-clear-history" class="bgm-data-section-btn danger">清空历史</button>',
      '</div>'
    ].join('');

    document.body.appendChild(panel);

    document.getElementById('bgm-close').addEventListener('click', closeOverlay);
    document.getElementById('bgm-clear-history').addEventListener('click', function() {
      if (confirm('确定清空所有同步历史记录吗？')) {
        BS.Platform.setValue('bgm_sync_history', {});
        showToast('历史已清空', 'success');
        closeOverlay();
      }
    });
  }

  function clearAllData() {
    if (confirm('确定要清空所有数据吗？包括：\n1. UP 白名单\n2. 同步历史\n3. 番剧匹配记录\n\n此操作不可恢复！')) {
      BS.Config.setUpWhitelist([]);
      BS.Platform.setValue('bgm_sync_history', {});
      BS.Config.setAutoSyncSubjectMap({});
      showToast('所有数据已清空', 'success');
      closeOverlay();
    }
  }

  return {
    showToast: showToast,
    createFloatingBall: createFloatingBall,
    closeOverlay: closeOverlay,
    updateFloatingBallState: updateFloatingBallState,
    showSettingsPanel: showSettingsPanel,
    searchAndSync: searchAndSync,
    addCurrentUp: addCurrentUp,
    rateSubject: rateSubject,
    exportData: exportData,
    importData: importData,
    showSyncHistory: showSyncHistory,
    clearAllData: clearAllData
  };
})();
