// ===== Orchestrator 模块 =====
BS.Orchestrator = (function () {
  // 前置校验未通过（已提示过用户）：既不记录同步，也不应被调用方当作同步成功
  var SYNC_SKIPPED = { skipped: true };

  function findEpisodeIds(episodes, targetEp) {
    var ids = [];
    for (var i = 0; i < episodes.length; i++) {
      if (episodes[i].ep === targetEp || episodes[i].sort === targetEp) {
        ids.push(episodes[i].id);
      }
    }
    return ids;
  }

  // 返回 Promise<boolean>：true = 本次确实写入了一条同步记录；
  // false = 未执行（缺 Token / 命中去重 / 找不到对应话数 / 请求失败）
  function sync(subjectId, ep, options) {
    options = options || {};
    var token = BS.Config.getAccessToken();
    if (!token) {
      BS.UI.showToast('未配置 Bangumi Token', 'error', 5000);
      return Promise.resolve(false);
    }

    var fillPrevious = options.fillPrevious === true;
    var subjectName = options.subjectName || null;

    if (!fillPrevious && BS.Config.isRecentlySynced(subjectId, ep)) {
      BS.UI.showToast(BS.Config.getDedupHours() + ' 小时内已同步过该集', 'info');
      return Promise.resolve(false);
    }

    BS.UI.showToast('正在同步...', 'info');

    return BS.BangumiAPI.createOrUpdateCollection(subjectId, { type: 3 })
      .then(function() {
        var epOptions = fillPrevious ? { limit: Math.max(200, ep + 50) } : undefined;
        return BS.BangumiAPI.getEpisodes(subjectId, epOptions);
      })
      .then(function(epRes) {
        var episodes = epRes && epRes.data ? epRes.data : [];

        if (fillPrevious) {
          var allIds = [];
          for (var epNum = 1; epNum <= ep; epNum++) {
            var ids = findEpisodeIds(episodes, epNum);
            allIds = allIds.concat(ids);
          }

          if (allIds.length === 0) {
            BS.UI.showToast('未找到第 1~' + ep + ' 话，请检查集数', 'error');
            return SYNC_SKIPPED;
          }

          return BS.BangumiAPI.markSubjectEpisodesWatched(subjectId, allIds).then(function() {
            return { filled: ep };
          });
        }

        var targetEp = null;
        for (var i = 0; i < episodes.length; i++) {
          if (episodes[i].ep === ep || episodes[i].sort === ep) {
            targetEp = episodes[i];
            break;
          }
        }

        if (!targetEp) {
          BS.UI.showToast('未找到第 ' + ep + ' 话，请检查集数', 'error');
          return SYNC_SKIPPED;
        }

        return BS.BangumiAPI.markSubjectEpisodesWatched(subjectId, [targetEp.id]);
      })
      .then(function(result) {
        // 前置校验未通过：不写同步记录、不提示成功、调用方也不应复位 UI
        if (result === SYNC_SKIPPED) return false;

        if (result && result.filled) {
          for (var epNum = 1; epNum <= result.filled; epNum++) {
            BS.Config.addSyncRecord(subjectId, epNum, subjectName);
          }
          BS.UI.showToast('补全同步成功！已标记第 1~' + result.filled + ' 话', 'success');
          return true;
        }

        BS.Config.addSyncRecord(subjectId, ep, subjectName);
        BS.UI.showToast('同步成功！', 'success');
        return true;
      })
      .catch(function(err) {
        BS.UI.showToast('同步失败: ' + err.message, 'error', 5000);
        return false;
      });
  }

  return {
    sync: sync
  };
})();
