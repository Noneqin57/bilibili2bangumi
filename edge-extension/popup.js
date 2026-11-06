function showToast(msg) {
  var el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(function() { el.classList.remove('show'); }, 2000);
}

document.addEventListener('DOMContentLoaded', function() {
  var versionEl = document.getElementById('extension-version');
  if (versionEl && chrome.runtime && chrome.runtime.getManifest) {
    versionEl.textContent = chrome.runtime.getManifest().version;
  }

  var tokenInput = document.getElementById('access-token');
  var apiBaseInput = document.getElementById('api-base-url');
  var autoSyncSelect = document.getElementById('auto-sync-mode');
  var dedupCheckbox = document.getElementById('enable-dedup');
  var dedupHoursInput = document.getElementById('dedup-hours');
  var hideOnWideCheckbox = document.getElementById('hide-on-wide');

  function loadSettings() {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      if (!tabs[0] || !tabs[0].url.includes('bilibili.com')) {
        return;
      }
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        world: 'MAIN',
        func: function() {
          var result = { ready: false };
          if (window.BangumiSync && window.BangumiSync.Config) {
            result.ready = true;
            result.token = window.BangumiSync.Config.getAccessToken() || '';
            result.apiBaseUrl = window.BangumiSync.Config.getApiBaseUrl() || '';
            result.autoSyncMode = window.BangumiSync.Config.getAutoSyncMode() || 'off';
            result.enableDedup = window.BangumiSync.Config.getEnableDedup();
            result.dedupHours = window.BangumiSync.Config.getDedupHours();
            result.hideOnWide = window.BangumiSync.Config.getHideOnWide();
          }
          return result;
        }
      }, function(results) {
        if (results && results[0] && results[0].result && results[0].result.ready) {
          var cfg = results[0].result;
          tokenInput.value = cfg.token || '';
          apiBaseInput.value = cfg.apiBaseUrl || '';
          autoSyncSelect.value = cfg.autoSyncMode || 'off';
          dedupCheckbox.checked = cfg.enableDedup !== false;
          dedupHoursInput.value = cfg.dedupHours || 24;
          hideOnWideCheckbox.checked = cfg.hideOnWide || false;
        }
      });
    });
  }

  loadSettings();

  document.getElementById('save-settings').addEventListener('click', function() {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      if (!tabs[0] || !tabs[0].url.includes('bilibili.com')) {
        showToast('请在B站页面使用');
        return;
      }

      var token = tokenInput.value.trim();
      var apiBaseUrl = apiBaseInput.value.trim();
      var autoSyncMode = autoSyncSelect.value;
      var enableDedup = dedupCheckbox.checked;
      var dedupHours = parseInt(dedupHoursInput.value, 10) || 24;
      var hideOnWide = hideOnWideCheckbox.checked;

      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        world: 'MAIN',
        func: function(cfg) {
          if (window.BangumiSync && window.BangumiSync.Config) {
            window.BangumiSync.Config.setAccessToken(cfg.token);
            window.BangumiSync.Config.setApiBaseUrl(cfg.apiBaseUrl);
            window.BangumiSync.Config.setAutoSyncMode(cfg.autoSyncMode);
            window.BangumiSync.Config.setEnableDedup(cfg.enableDedup);
            window.BangumiSync.Config.setDedupHours(cfg.dedupHours);
            window.BangumiSync.Config.setHideOnWide(cfg.hideOnWide);
            return true;
          }
          return false;
        },
        args: [{
          token: token,
          apiBaseUrl: apiBaseUrl,
          autoSyncMode: autoSyncMode,
          enableDedup: enableDedup,
          dedupHours: dedupHours,
          hideOnWide: hideOnWide
        }]
      }, function(results) {
        if (chrome.runtime.lastError) {
          showToast('注入失败：' + chrome.runtime.lastError.message);
          return;
        }
        if (!(results && results[0] && results[0].result === true)) {
          showToast('请先在B站视频页面使用');
          return;
        }
        showToast('设置已保存');
      });
    });
  });

  document.getElementById('open-settings').addEventListener('click', function() {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      if (tabs[0] && tabs[0].url.includes('bilibili.com')) {
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          world: 'MAIN',
          func: function() {
            if (window.BangumiSync && window.BangumiSync.UI) {
              window.BangumiSync.UI.showSettingsPanel();
            } else {
              alert('请在B站视频页面使用此功能');
            }
          }
        });
      } else {
        alert('请在B站视频页面使用此功能');
      }
    });
    window.close();
  });

  document.getElementById('open-github').addEventListener('click', function() {
    chrome.tabs.create({ url: 'https://github.com/Noneqin57/bilibili2bangumi' });
    window.close();
  });
});
