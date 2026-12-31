window.__ModuleLoader__.load({
  id: 'dsh-plugin-immersive-ui',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useLayoutEffect, useRef, useState } = React;
    let createPortal = null;
    try {
      const ReactDOM = require('react-dom');
      createPortal = typeof ReactDOM.createPortal === 'function'
        ? ReactDOM.createPortal
        : (ReactDOM.default && typeof ReactDOM.default.createPortal === 'function'
          ? ReactDOM.default.createPortal
          : null);
    } catch {
      createPortal = null;
    }
    const NS = 'immersive-ui';
    const PANEL_ID = 'immersive-ui';
    const API = '/plugins/immersive-ui';
    const CLIENT_HEADER = 'x-dsh-immersive-ui';
    const MAX_UPLOAD_BYTES = 128 * 1024 * 1024;

    // Keep in sync with src/constants.js.
    const MEDIA_MIME = {
      'image/png': 'image',
      'image/jpeg': 'image',
      'image/webp': 'image',
      'image/gif': 'image',
      'image/avif': 'image',
      'video/mp4': 'video',
      'video/webm': 'video',
      'video/ogg': 'video',
    };
    const MEDIA_ACCEPT = Object.keys(MEDIA_MIME).join(',');
    const IMAGE_URL_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif'];
    const VIDEO_URL_EXTENSIONS = ['mp4', 'webm', 'ogv', 'ogg'];

    const zh = {
      panel: '沉浸背景',
      title: '沉浸背景',
      subtitle: '让一张图片或一段视频，安静地衬在对话与侧边栏之后。',
      backToChat: '返回对话',
      themeLabel: '外观',
      themeLight: '浅色',
      themeDark: '深色',
      themeAuto: '自动',
      themeAutoHint: '跟随系统当前的浅色或深色外观',
      themeHint: '与 DSH 设置中的外观保持同步。',
      loading: '正在读取背景设置…',
      loadError: '无法读取背景设置',
      loadErrorHint: '请确认 DSH 仍在运行，然后重试。',
      retry: '重试',
      revert: '撤销更改',
      saveError: '保存失败，修改可能还没有生效。',
      saved: '已保存',
      saving: '保存中…',
      unsaved: '未保存',
      previewLabel: '效果预览',
      previewBadge: '预览',
      previewOff: '已关闭 · 仅预览',
      previewLoading: '载入中…',
      previewCaption: '选择背景后，这里会按你的覆盖范围和画面调节实时预览。',
      mockNewSession: '新会话',
      mockSessionOne: '本周计划',
      mockSessionTwo: '发布说明草稿',
      mockSessionThree: '读书笔记',
      mockHeader: '本周计划',
      mockUser: '帮我把这周要做的事理一理',
      mockReply: '好的，按优先级分成三件事：先收尾发布，再整理反馈，最后写文档。',
      mockComposer: '继续提问…',
      image: '图片',
      video: '视频',
      localFile: '本地文件',
      link: '链接',
      enabled: '显示背景',
      replace: '更换',
      remove: '移除',
      removeQuestion: '移除背景？本地保存的副本会一并删除。',
      removeLinkQuestion: '移除背景链接？',
      confirmRemove: '确认移除',
      cancel: '取消',
      close: '收起',
      chooseTitle: '添加背景',
      replaceTitle: '更换背景',
      replaceHint: '新背景生效后会替换当前背景，旧的本地副本随之删除。',
      sourceTabs: '背景来源',
      tabFile: '本地文件',
      tabLink: '媒体链接',
      dropTitle: '拖入图片或视频',
      dropHint: '或点击选择文件',
      dropActive: '松开以使用这个文件',
      dropFormats: 'PNG、JPEG、WebP、GIF、AVIF、MP4、WebM、OGG · 最大 128 MB',
      privacyFile: '文件默认保存在这台电脑的 ~/.dsh/immersive-ui 目录，不会发送到远程服务器。',
      privacyLink: '链接由浏览器直接加载，对方服务器可以看到这次请求。',
      uploading: '正在上传 {name}',
      processing: '正在处理…',
      uploadProgress: '{loaded} / {total}',
      uploadKeeps: '离开此页面，上传也会继续。',
      updated: '背景已更新',
      removed: '背景已移除',
      urlLabel: '图片或视频链接',
      urlPlaceholder: 'https://example.com/wallpaper.mp4',
      urlTypeLabel: '链接类型',
      applyLink: '应用链接',
      invalidUrl: '请输入 http:// 或 https:// 开头、且不含账号密码的链接。',
      coverageTitle: '覆盖范围',
      coverageHint: '多个区域共用同一幅连续画面。',
      coverageLocked: '至少保留一个区域。',
      coverageConversation: '对话面板',
      coverageConversationHint: '消息与输入区',
      coverageSidebar: '左侧边栏',
      coverageSidebarHint: '导航与会话列表',
      lookTitle: '画面调节',
      presets: '快速预设',
      presetClear: '原画',
      presetBalanced: '默认',
      presetSoft: '柔和',
      scrimLabel: '遮罩',
      scrimHint: '用界面底色盖住背景，让文字更清楚。',
      blurLabel: '模糊',
      blurHint: '虚化画面细节。0 为完全清晰。',
      videoHint: '视频静音循环播放，页面隐藏时暂停。',
      videoReduced: '系统已开启“减弱动态效果”，视频保持暂停。',
      gifHint: '系统已开启“减弱动态效果”，但 GIF 等动图仍可能播放。',
      mediaFailed: '无法加载这个背景，请检查文件或链接是否可用。',
      unsupportedType: '只支持 PNG、JPEG、WebP、GIF、AVIF、MP4、WebM 和 OGG。',
      tooLarge: '文件不能超过 128 MB。',
      emptyFile: '这个文件是空的。',
      uploadFailed: '上传失败，请重试。',
    };

    const en = {
      panel: 'Background',
      title: 'Immersive background',
      subtitle: 'Let an image or video sit quietly behind your conversation and sidebar.',
      backToChat: 'Back to chat',
      themeLabel: 'Appearance',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeAuto: 'Auto',
      themeAutoHint: 'Follow the system light or dark appearance',
      themeHint: 'Stays in sync with Appearance in DSH Settings.',
      loading: 'Loading background settings…',
      loadError: 'Could not load background settings',
      loadErrorHint: 'Check that DSH is still running, then try again.',
      retry: 'Retry',
      revert: 'Undo changes',
      saveError: 'Couldn’t save your changes; they may not be applied yet.',
      saved: 'Saved',
      saving: 'Saving…',
      unsaved: 'Not saved',
      previewLabel: 'Preview of the result',
      previewBadge: 'Preview',
      previewOff: 'Off · preview only',
      previewLoading: 'Loading…',
      previewCaption: 'Once you pick a background, your coverage and picture settings preview here live.',
      mockNewSession: 'New session',
      mockSessionOne: 'This week',
      mockSessionTwo: 'Release notes',
      mockSessionThree: 'Reading list',
      mockHeader: 'This week',
      mockUser: 'Help me sort out what to do this week',
      mockReply: 'Sure. Three things by priority: ship the release, triage feedback, then write the docs.',
      mockComposer: 'Ask a follow-up…',
      image: 'Image',
      video: 'Video',
      localFile: 'Local file',
      link: 'Link',
      enabled: 'Show background',
      replace: 'Replace',
      remove: 'Remove',
      removeQuestion: 'Remove the background? The stored local copy is deleted too.',
      removeLinkQuestion: 'Remove the background link?',
      confirmRemove: 'Remove background',
      cancel: 'Cancel',
      close: 'Close',
      chooseTitle: 'Add a background',
      replaceTitle: 'Replace background',
      replaceHint: 'The new background takes over once applied, and the old local copy is deleted.',
      sourceTabs: 'Background source',
      tabFile: 'Local file',
      tabLink: 'Media link',
      dropTitle: 'Drop an image or video',
      dropHint: 'or click to choose a file',
      dropActive: 'Release to use this file',
      dropFormats: 'PNG, JPEG, WebP, GIF, AVIF, MP4, WebM, OGG · up to 128 MB',
      privacyFile: 'By default, files stay on this computer in ~/.dsh/immersive-ui and are never sent to a remote server.',
      privacyLink: 'Your browser loads links directly, so that server can see the request.',
      uploading: 'Uploading {name}',
      processing: 'Processing…',
      uploadProgress: '{loaded} of {total}',
      uploadKeeps: 'The upload continues if you leave this page.',
      updated: 'Background updated',
      removed: 'Background removed',
      urlLabel: 'Image or video link',
      urlPlaceholder: 'https://example.com/wallpaper.mp4',
      urlTypeLabel: 'Link type',
      applyLink: 'Apply link',
      invalidUrl: 'Enter an http:// or https:// link without a username or password.',
      coverageTitle: 'Coverage',
      coverageHint: 'Selected areas share one continuous picture.',
      coverageLocked: 'At least one area stays selected.',
      coverageConversation: 'Conversation',
      coverageConversationHint: 'Header, messages, composer',
      coverageSidebar: 'Left sidebar',
      coverageSidebarHint: 'Navigation and sessions',
      lookTitle: 'Picture',
      presets: 'Presets',
      presetClear: 'Original',
      presetBalanced: 'Default',
      presetSoft: 'Soft',
      scrimLabel: 'Scrim',
      scrimHint: 'Veils the picture with the interface colour so text is easier to read.',
      blurLabel: 'Blur',
      blurHint: 'Softens picture detail. 0 keeps it sharp.',
      videoHint: 'Video loops silently and pauses while the page is hidden.',
      videoReduced: 'Your system asks to reduce motion, so video stays paused.',
      gifHint: 'Your system asks to reduce motion, but animated images such as GIF may still play.',
      mediaFailed: 'This background couldn’t be loaded. Check that the file or link is accessible.',
      unsupportedType: 'Only PNG, JPEG, WebP, GIF, AVIF, MP4, WebM and OGG are supported.',
      tooLarge: 'The file must be 128 MB or smaller.',
      emptyFile: 'This file is empty.',
      uploadFailed: 'Upload failed. Try again.',
    };

    const CSS = `
      /* Single wallpaper layer: portaled under the AppFrame columns and above the frame
         background. The frame is briefly isolated so z-index -1 lands below every column;
         AppFrame chrome and body-portaled menus keep their own stacking order. */
      [data-immersive-ui-frame-active]{isolation:isolate;}
      .imu-global-layer{position:absolute;z-index:-1;overflow:hidden;pointer-events:none;background:var(--dsw-alias-bg-base);}
      [data-immersive-ui-sidebar-active]{background:transparent !important;--dsw-specific-sidebar-fill:transparent;}
      [data-immersive-ui-conversation-column]{background:transparent !important;}
      [data-immersive-ui-conversation-root]{background:transparent !important;}
      [data-immersive-ui-conversation-header]{background-color:transparent !important;}
      [data-immersive-ui-conversation-root] [data-composer-seat][data-conversation-region='composer']{background:transparent !important;}
      [data-immersive-ui-conversation-root] [data-composer-card]{background:color-mix(in srgb,var(--dsw-specific-input-major,var(--dsw-alias-bg-layer-1)) 78%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.08);backdrop-filter:blur(18px) saturate(1.08);}
      /* Keep theme text and syntax tokens, but give the otherwise solid dark
         modules a translucent tinted surface so the wallpaper can read through. */
      [data-immersive-ui-conversation-root]{
        --dsw-alias-markdown-code-block:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 82%,transparent);
        --dsw-alias-markdown-code-block-banner:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent);
        --dsw-alias-markdown-inline-code:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 76%,transparent);
        --dsw-alias-turn-trigger-bg:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 80%,transparent);
        --shiki-background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 82%,transparent);
      }
      [data-immersive-ui-conversation-root] [data-message-bubble]{
        background:color-mix(in srgb,var(--dsw-specific-bubble,var(--dsw-alias-bg-layer-2)) 76%,transparent) !important;
        -webkit-backdrop-filter:blur(14px) saturate(1.05);
        backdrop-filter:blur(14px) saturate(1.05);
      }
      [data-immersive-ui-frame-active] [data-session-panel]{
        background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 78%,transparent) !important;
        -webkit-backdrop-filter:blur(18px) saturate(1.06);
        backdrop-filter:blur(18px) saturate(1.06);
      }
      [data-immersive-ui-conversation-root] [data-variant='think'][data-expanded] [data-disclosure-header]{
        background:color-mix(in srgb,var(--dsw-alias-bg-base) 78%,transparent) !important;
        -webkit-backdrop-filter:blur(16px) saturate(1.05);
        backdrop-filter:blur(16px) saturate(1.05);
      }
      [data-immersive-ui-conversation-root] .md-code-block,
      [data-immersive-ui-conversation-root] [data-turn-trigger]{
        -webkit-backdrop-filter:blur(16px) saturate(1.06);
        backdrop-filter:blur(16px) saturate(1.06);
      }
      .imu-media-layer{position:absolute;transition:opacity 480ms ease;will-change:opacity;pointer-events:none;}
      .imu-media-layer[data-ready='false']{opacity:0;}
      .imu-media{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:center;user-select:none;pointer-events:none;}
      .imu-scrim{position:absolute;inset:0;pointer-events:none;}

      /* Settings page. */
      .imu-page{width:100%;height:100%;min-width:0;min-height:0;overflow:auto;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;}
      .imu-page,.imu-page *{box-sizing:border-box;}
      .imu-content{width:100%;max-width:calc(1080px + 2 * clamp(20px,4vw,48px));margin:0 auto;padding:28px clamp(20px,4vw,48px) 48px;container:imu / inline-size;}
      [data-platform='darwin'] .imu-content{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px));}
      .imu-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:12px 24px;margin-bottom:24px;}
      .imu-head-copy{flex:1 1 280px;min-width:0;}
      .imu-title{margin:0;font-size:18px;line-height:28px;font-weight:500;}
      .imu-subtitle{margin:2px 0 0;color:var(--dsw-alias-label-secondary);}
      .imu-head-side{display:flex;align-items:center;gap:14px;}
      .imu-theme{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}
      .imu-theme-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:64px;padding:10px 6px;border:0.5px solid transparent;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease;}
      .imu-theme-btn[aria-pressed='true']{border-color:var(--dsw-alias-appearance-selected-border);background:var(--dsw-alias-appearance-selected-fill);color:var(--dsw-alias-label-primary);font-weight:500;}
      .imu-status{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary);font-size:12px;white-space:nowrap;}
      .imu-status::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-success-primary);}
      .imu-status[data-state='saving']::before{background:var(--dsw-alias-state-warn-primary);animation:imu-pulse 1s ease-in-out infinite;}
      .imu-status[data-state='error']{color:var(--dsw-alias-state-error-primary);}
      .imu-status[data-state='error']::before{background:var(--dsw-alias-state-error-primary);}
      @keyframes imu-pulse{50%{opacity:.35;}}
      .imu-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}

      .imu-grid{display:grid;grid-template-columns:minmax(0,1fr) clamp(264px,34%,312px);gap:20px;align-items:start;}
      .imu-main,.imu-side{display:flex;flex-direction:column;gap:12px;min-width:0;}
      .imu-side{position:sticky;top:16px;}
      .imu-card{min-width:0;padding:16px;border:0.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l4));border-radius:var(--dsw-radius-xl,20px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-2));}
      .imu-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;}
      .imu-h2{margin:0;font-size:13px;line-height:22px;font-weight:500;}
      .imu-muted{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;}
      .imu-error-text{margin:8px 0 0;color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px;}
      .imu-alert{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;margin-bottom:16px;padding:10px 12px 10px 16px;border:0.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent);border-radius:var(--dsw-radius-md,12px);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,transparent);color:var(--dsw-alias-state-error-primary);}
      .imu-alert-actions{display:flex;gap:8px;}

      .imu-btn{display:inline-flex;flex:none;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,opacity 120ms ease;}
      .imu-btn:disabled{cursor:not-allowed;opacity:.4;}
      .imu-btn--primary{border-color:transparent;background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));color:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base));}
      .imu-btn--ghost{border-color:transparent;color:var(--dsw-alias-label-secondary);}
      .imu-btn--danger{border-color:transparent;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);}

      /* Miniature of the DSH window: one media layer behind the covered columns. */
      .imu-stage{position:relative;width:100%;aspect-ratio:16/10;overflow:hidden;isolation:isolate;container:imu-stage / inline-size;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-base);}
      .imu-stage-art{position:absolute;top:0;bottom:0;overflow:hidden;}
      .imu-stage .imu-media-layer{transition:opacity 320ms ease;}
      .imu-mock{position:absolute;inset:0;display:grid;grid-template-columns:26% minmax(0,1fr);font-size:clamp(8px,1.75cqw,13px);line-height:1.55;pointer-events:none;user-select:none;}
      .imu-mock-side{display:flex;flex-direction:column;gap:.5em;min-width:0;padding:1.4em .9em;border-right:0.5px solid var(--dsw-alias-border-l3);background:var(--dsw-specific-sidebar-fill,var(--dsw-alias-bg-layer-1));}
      .imu-mock-item{overflow:hidden;padding:.35em .7em;border-radius:.6em;text-overflow:ellipsis;white-space:nowrap;}
      .imu-mock-item--new{margin-bottom:.8em;border:0.5px solid var(--dsw-alias-border-l3);text-align:center;}
      .imu-mock-item[data-active]{background:var(--dsw-alias-interactive-bg-active);font-weight:500;}
      .imu-mock-main{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--dsw-alias-bg-base);}
      .imu-mock-side[data-covered],.imu-mock-main[data-covered]{background:transparent;}
      .imu-mock-header{padding:1em 1.6em;font-weight:500;}
      .imu-mock-thread{display:flex;flex:1;flex-direction:column;gap:1em;min-height:0;overflow:hidden;padding:.6em 9%;}
      .imu-mock-bubble{align-self:flex-end;max-width:80%;padding:.6em 1em;border-radius:1.3em;background:var(--dsw-specific-bubble,var(--dsw-alias-bg-layer-2));}
      .imu-mock-reply{margin:0;}
      .imu-mock-code{display:flex;flex-direction:column;gap:.55em;padding:.9em 1em;border-radius:1em;background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-module-platform));}
      .imu-mock-code i{height:.45em;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 28%,transparent);}
      .imu-mock-composer{display:flex;align-items:center;justify-content:space-between;gap:1em;margin:0 7% 1.2em;padding:.9em .9em .9em 1.3em;border:0.5px solid var(--dsw-alias-border-l3);border-radius:1.6em;background:var(--dsw-specific-input-major,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-secondary);}
      .imu-mock-composer i{width:2em;height:2em;flex:none;border-radius:50%;background:var(--dsw-alias-brand-primary);}
      .imu-mock[data-glass] .imu-mock-bubble,.imu-mock[data-glass] .imu-mock-code,.imu-mock[data-glass] .imu-mock-composer{-webkit-backdrop-filter:blur(8px) saturate(1.06);backdrop-filter:blur(8px) saturate(1.06);}
      .imu-mock[data-glass] .imu-mock-bubble{background:color-mix(in srgb,var(--dsw-specific-bubble,var(--dsw-alias-bg-layer-2)) 76%,transparent);}
      .imu-mock[data-glass] .imu-mock-code{background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 82%,transparent);}
      .imu-mock[data-glass] .imu-mock-composer{background:color-mix(in srgb,var(--dsw-specific-input-major,var(--dsw-alias-bg-layer-1)) 78%,transparent);}
      .imu-badge{position:absolute;top:10px;right:10px;padding:2px 9px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 86%,transparent);font-size:11px;line-height:16px;}
      .imu-stage-error{position:absolute;left:50%;top:50%;display:flex;width:min(360px,calc(100% - 24px));flex-direction:column;align-items:center;gap:10px;padding:14px;transform:translate(-50%,-50%);border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px;text-align:center;}
      .imu-stage-drop{position:absolute;inset:8px;display:flex;align-items:center;justify-content:center;border:1.5px dashed var(--dsw-alias-label-primary);border-radius:var(--dsw-radius-md,12px);background:color-mix(in srgb,var(--dsw-alias-bg-base) 84%,transparent);font-size:14px;font-weight:500;pointer-events:none;}
      .imu-caption{margin:0 4px;}

      .imu-sourcebar{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:12px 16px;}
      .imu-source-info{display:flex;flex:1 1 220px;align-items:center;gap:12px;min-width:0;}
      .imu-source-icon{display:flex;flex:none;align-items:center;justify-content:center;width:36px;height:36px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);}
      .imu-source-copy{min-width:0;}
      .imu-source-name,.imu-ellipsis{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .imu-source-name{font-weight:500;}
      .imu-source-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}
      .imu-switch-label{display:inline-flex;align-items:center;gap:8px;margin-left:8px;white-space:nowrap;cursor:pointer;}
      .imu-switch{position:relative;flex:none;width:36px;height:20px;padding:0;border:0;border-radius:999px;background:var(--dsw-alias-border-l3);cursor:pointer;}
      .imu-switch::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-switch-thumb,var(--dsw-alias-bg-base));transition:transform 120ms ease;}
      .imu-switch[aria-checked='true']{background:var(--dsw-alias-brand-primary);}
      .imu-switch[aria-checked='true']::after{transform:translateX(16px);background:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base));}
      .imu-switch:disabled{cursor:not-allowed;opacity:.5;}
      .imu-confirm{display:flex;flex:1 1 100%;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;padding-top:12px;border-top:0.5px solid var(--dsw-alias-border-l2);}
      .imu-confirm>span{flex:1 1 200px;}

      .imu-tabs{display:grid;grid-template-columns:1fr 1fr;gap:2px;margin-bottom:12px;padding:3px;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-module-platform);}
      .imu-tab{height:30px;padding:0 10px;border:0.5px solid transparent;border-radius:var(--dsw-radius-md,12px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;cursor:pointer;}
      .imu-tab[aria-selected='true']{border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font-weight:500;}
      .imu-drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:100%;min-height:168px;margin-bottom:10px;padding:20px 16px;border:1px dashed var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-lg,16px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:center;cursor:pointer;transition:border-color 120ms ease,background-color 120ms ease;}
      .imu-drop[data-drag='true']{border-color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover);}
      .imu-drop-glyph{display:flex;align-items:center;justify-content:center;width:40px;height:40px;margin-bottom:6px;border-radius:50%;background:var(--dsw-alias-bg-module-platform);}
      .imu-drop-title{font-size:14px;font-weight:500;}
      .imu-drop-formats{margin-top:8px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;}
      .imu-file-input{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;}
      .imu-field-label{display:block;margin-bottom:6px;font-weight:500;}
      .imu-input{width:100%;height:36px;padding:0 12px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;}
      .imu-input::placeholder{color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));}
      .imu-input[aria-invalid='true']{border-color:var(--dsw-alias-state-error-primary);}
      .imu-link-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:10px 0;}
      .imu-seg{display:inline-flex;gap:2px;margin:0;padding:3px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-module-platform);}
      .imu-seg label{position:relative;}
      .imu-seg input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;}
      .imu-seg span{display:block;padding:2px 14px;border:0.5px solid transparent;border-radius:var(--dsw-radius-sm,8px);color:var(--dsw-alias-label-secondary);}
      .imu-seg input:checked+span{border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font-weight:500;}
      .imu-seg input:focus-visible+span{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)));outline-offset:1px;}
      .imu-upload-head{display:flex;align-items:center;justify-content:space-between;gap:12px;}
      .imu-progress{height:4px;margin:10px 0 8px;overflow:hidden;border-radius:999px;background:var(--dsw-alias-bg-module-platform);}
      .imu-progress>span{display:block;height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary);transition:width 180ms ease;}
      .imu-upload-foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-variant-numeric:tabular-nums;}

      .imu-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;}
      .imu-tile{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0;padding:10px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px);cursor:pointer;transition:border-color 120ms ease,background-color 120ms ease;}
      .imu-tile[data-checked]{border-color:var(--dsw-alias-label-primary);box-shadow:inset 0 0 0 .5px var(--dsw-alias-label-primary);}
      .imu-tile input{position:absolute;top:10px;right:10px;width:15px;height:15px;margin:0;accent-color:var(--dsw-alias-brand-primary);cursor:pointer;}
      .imu-tile[data-locked],.imu-tile[data-locked] input{cursor:default;}
      .imu-tile[data-busy]{opacity:.5;}
      .imu-tile-art{display:block;color:var(--dsw-alias-label-primary);}
      .imu-tile-title{font-weight:500;}

      .imu-presets{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:16px;}
      .imu-preset{height:28px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;}
      .imu-preset[aria-pressed='true']{border-color:transparent;background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary);font-weight:500;}
      .imu-preset:disabled{cursor:not-allowed;opacity:.4;}
      .imu-field+.imu-field{margin-top:14px;}
      .imu-field-head{display:flex;justify-content:space-between;gap:12px;}
      .imu-field-head label{font-weight:500;}
      .imu-field output{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}
      .imu-range{-webkit-appearance:none;appearance:none;display:block;width:100%;height:24px;margin:2px 0;border-radius:999px;background:transparent;cursor:pointer;}
      .imu-range:disabled{cursor:not-allowed;opacity:.4;}
      .imu-range::-webkit-slider-runnable-track{height:4px;border-radius:999px;background:linear-gradient(to right,var(--dsw-alias-brand-primary) var(--imu-fill),var(--dsw-alias-border-l2) var(--imu-fill));}
      .imu-range::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;margin-top:-6px;border:3px solid var(--dsw-alias-brand-primary);border-radius:50%;background:var(--dsw-alias-bg-base);}
      .imu-range::-moz-range-track{height:4px;border-radius:999px;background:var(--dsw-alias-border-l2);}
      .imu-range::-moz-range-progress{height:4px;border-radius:999px;background:var(--dsw-alias-brand-primary);}
      .imu-range::-moz-range-thumb{width:10px;height:10px;border:3px solid var(--dsw-alias-brand-primary);border-radius:50%;background:var(--dsw-alias-bg-base);}
      .imu-note{margin:0 4px;}

      .imu-state{display:flex;flex-direction:column;align-items:center;gap:10px;padding:56px 24px;text-align:center;}
      .imu-skeleton{border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-skeleton,var(--dsw-alias-bg-module-platform));animation:imu-pulse 1.6s ease-in-out infinite;}

      .imu-page button:focus-visible,.imu-page input:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)));outline-offset:2px;}
      @media (hover:hover){
        .imu-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);}
        .imu-btn--primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary));}
        .imu-btn--danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 18%,transparent);}
        .imu-drop:hover{border-color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-interactive-bg-hover);}
        .imu-tab[aria-selected='false']:hover{color:var(--dsw-alias-label-primary);}
        .imu-theme-btn:hover:not([aria-pressed='true']){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}
        .imu-tile:not([data-locked]):not([data-busy]):hover,.imu-preset:hover:not(:disabled):not([aria-pressed='true']){background:var(--dsw-alias-interactive-bg-hover);}
      }
      @media (pointer:coarse){
        .imu-input{font-size:16px;}
        .imu-btn,.imu-tab,.imu-preset,.imu-theme-btn{min-height:40px;}
      }
      @container imu (max-width:700px){
        .imu-grid{grid-template-columns:minmax(0,1fr);}
        .imu-side{position:static;}
      }
      @container imu (max-width:420px){
        .imu-switch-label{margin-left:auto;}
        .imu-tile input{position:static;order:-1;}
      }
      @container imu-stage (max-width:420px){
        .imu-mock-code{display:none;}
      }
      @media (prefers-reduced-motion:reduce){
        .imu-media-layer,.imu-stage .imu-media-layer{transition:none;}
        .imu-status::before,.imu-skeleton{animation:none !important;}
        .imu-switch::after,.imu-btn,.imu-theme-btn,.imu-drop,.imu-tile,.imu-progress>span{transition:none;}
      }
    `;

    function createDefaultState() {
      return {
        version: 1,
        enabled: false,
        source: { kind: 'none' },
        appearance: { scrim: 30, blur: 4 },
        coverage: { conversation: true, leftSidebar: false },
      };
    }

    class ClientApiError extends Error {
      constructor(code, message, status) {
        super(message || code || 'Request failed');
        this.name = 'ClientApiError';
        this.code = code || 'request_failed';
        this.status = status || 0;
      }
    }

    function mergePatches(base, next) {
      const merged = base === null ? {} : { ...base };
      if (next === null || next === undefined) return merged;
      if (Object.prototype.hasOwnProperty.call(next, 'enabled')) merged.enabled = next.enabled;
      if (Object.prototype.hasOwnProperty.call(next, 'appearance')) {
        merged.appearance = { ...(merged.appearance || {}), ...next.appearance };
      }
      if (Object.prototype.hasOwnProperty.call(next, 'coverage')) {
        merged.coverage = { ...(merged.coverage || {}), ...next.coverage };
      }
      if (Object.prototype.hasOwnProperty.call(next, 'source')) merged.source = next.source;
      return merged;
    }

    function patchState(current, patch) {
      const next = {
        version: current.version,
        enabled: current.enabled,
        source: current.source,
        appearance: { ...current.appearance },
        coverage: { ...current.coverage },
      };
      if (Object.prototype.hasOwnProperty.call(patch, 'enabled')) next.enabled = patch.enabled;
      if (Object.prototype.hasOwnProperty.call(patch, 'appearance')) {
        next.appearance = { ...next.appearance, ...patch.appearance };
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'coverage')) {
        next.coverage = { ...next.coverage, ...patch.coverage };
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'source')) next.source = patch.source;
      if (next.source.kind === 'none') next.enabled = false;
      return next;
    }

    function adoptState(value) {
      if (
        value === null
        || typeof value !== 'object'
        || value.source === null
        || typeof value.source !== 'object'
        || value.appearance === null
        || typeof value.appearance !== 'object'
      ) {
        throw new Error('Invalid background state');
      }
      const kind = value.source.kind;
      if (kind !== 'none' && kind !== 'url' && kind !== 'file') {
        throw new Error('Invalid background source');
      }
      return {
        version: 1,
        enabled: value.enabled === true,
        source: value.source,
        appearance: {
          scrim: Number.isFinite(value.appearance.scrim) ? value.appearance.scrim : 30,
          blur: Number.isFinite(value.appearance.blur) ? value.appearance.blur : 4,
        },
        coverage: {
          conversation: value.coverage?.conversation !== false,
          leftSidebar: value.coverage?.leftSidebar === true,
        },
      };
    }

    async function readJson(response) {
      const text = await response.text();
      if (text === '') return null;
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    }

    function errorCode(error, fallback) {
      if (error !== null && error !== undefined && typeof error.code === 'string' && error.code !== '') {
        return error.code;
      }
      return fallback;
    }

    // ---------------------------------------------------------------------
    // Client store shared by the settings panel and the conversation layer.
    // ---------------------------------------------------------------------

    let snapshot = {
      status: 'idle',
      state: createDefaultState(),
      confirmedState: createDefaultState(),
      saving: false,
      saveError: null,
      upload: { phase: 'idle' },
    };
    let uploadController = null;
    const listeners = new Set();
    let loadPromise = null;
    let pendingPatch = null;
    let saveTimer = null;
    let draining = null;
    let reconcileTimers = [];

    function getSnapshot() {
      return snapshot;
    }

    function publish(patch) {
      snapshot = { ...snapshot, ...patch };
      for (const listener of Array.from(listeners)) {
        try {
          listener();
        } catch {
          /* a bad listener must not break the store */
        }
      }
    }

    function subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }

    function useImmersiveStore() {
      const [value, setValue] = useState(getSnapshot);
      useEffect(() => {
        const update = () => setValue(getSnapshot());
        const unsubscribe = subscribe(update);
        update();
        const refreshIfIdle = () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
          if (snapshot.status === 'ready' && pendingPatch === null && draining === null) {
            void loadState(true, true);
          }
        };
        if (snapshot.status === 'ready') {
          refreshIfIdle();
        } else {
          void loadState();
        }
        if (typeof window !== 'undefined' && typeof document !== 'undefined') {
          window.addEventListener('focus', refreshIfIdle);
          document.addEventListener('visibilitychange', refreshIfIdle);
        }
        return () => {
          unsubscribe();
          if (typeof window !== 'undefined' && typeof document !== 'undefined') {
            window.removeEventListener('focus', refreshIfIdle);
            document.removeEventListener('visibilitychange', refreshIfIdle);
          }
        };
      }, []);
      return value;
    }

    function loadState(force = false, quiet = false) {
      if (loadPromise !== null) return loadPromise;
      if (!force && snapshot.status !== 'idle' && snapshot.status !== 'error') {
        return Promise.resolve();
      }
      if (quiet && (pendingPatch !== null || draining !== null)) return Promise.resolve();
      if (!quiet) publish({ status: 'loading' });
      loadPromise = (async () => {
        try {
          const response = await fetch(`${API}/state`, {
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { [CLIENT_HEADER]: '1' },
          });
          const payload = await readJson(response);
          if (!response.ok || payload === null || !payload.state) {
            throw new ClientApiError(
              payload?.code || 'load_failed',
              payload?.message,
              response.status,
            );
          }
          const next = adoptState(payload.state);
          if (!quiet) {
            pendingPatch = null;
            if (saveTimer !== null) {
              clearTimeout(saveTimer);
              saveTimer = null;
            }
          }
          publish({
            status: 'ready',
            state: next,
            confirmedState: next,
            saving: false,
            saveError: null,
          });
        } catch {
          if (!quiet) publish({ status: 'error', saving: false, saveError: null });
        } finally {
          loadPromise = null;
        }
      })();
      return loadPromise;
    }

    async function drainSaves() {
      if (draining !== null) return draining;
      draining = (async () => {
        while (pendingPatch !== null) {
          const patch = pendingPatch;
          pendingPatch = null;
          try {
            const response = await fetch(`${API}/state`, {
              method: 'PATCH',
              credentials: 'same-origin',
              cache: 'no-store',
              headers: {
                'content-type': 'application/json',
                [CLIENT_HEADER]: '1',
              },
              body: JSON.stringify(patch),
            });
            const payload = await readJson(response);
            if (!response.ok || payload === null || !payload.state) {
              throw new ClientApiError(
                payload?.code || 'save_failed',
                payload?.message,
                response.status,
              );
            }
            const next = adoptState(payload.state);
            if (pendingPatch === null) {
              publish({ state: next, confirmedState: next, saving: false, saveError: null });
            } else {
              publish({ confirmedState: next });
            }
          } catch (error) {
            pendingPatch = mergePatches(patch, pendingPatch);
            publish({ saving: false, saveError: errorCode(error, 'save_failed') });
            break;
          }
        }
      })();
      try {
        await draining;
      } finally {
        draining = null;
        if (
          pendingPatch !== null
          && snapshot.status === 'ready'
          && snapshot.saveError === null
        ) {
          void drainSaves();
        }
      }
    }

    function queuePatch(patch, debounceMs = 0) {
      if (snapshot.status !== 'ready') return;
      const nextState = patchState(snapshot.state, patch);
      pendingPatch = mergePatches(pendingPatch, patch);
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      publish({ state: nextState, saving: true, saveError: null });
      const flush = () => {
        saveTimer = null;
        void drainSaves();
      };
      if (debounceMs > 0) {
        saveTimer = setTimeout(flush, debounceMs);
      } else {
        flush();
      }
    }

    function retrySave() {
      if (pendingPatch === null) return;
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      publish({ saving: true, saveError: null });
      void drainSaves();
    }

    async function flushPendingSaves() {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      while (draining !== null) await draining;
      if (pendingPatch !== null) {
        publish({ saving: true, saveError: null });
        await drainSaves();
        while (draining !== null) await draining;
      }
    }

    function uploadBackground(file, { signal, onProgress } = {}) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        let settled = false;
        const cleanup = () => {
          if (signal) signal.removeEventListener('abort', abort);
        };
        const finish = (callback) => {
          if (settled) return;
          settled = true;
          cleanup();
          callback();
        };
        const abort = () => {
          try {
            xhr.abort();
          } catch {
            /* already finished */
          }
        };
        const fail = (error) => finish(() => reject(error));

        if (signal && signal.aborted) {
          fail(new ClientApiError('aborted', 'Upload cancelled'));
          return;
        }
        if (signal) signal.addEventListener('abort', abort, { once: true });
        xhr.open('POST', `${API}/media`, true);
        xhr.withCredentials = true;
        xhr.setRequestHeader(CLIENT_HEADER, '1');
        xhr.setRequestHeader('content-type', file.type);
        xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name || 'media'));
        xhr.upload.onprogress = (event) => {
          if (typeof onProgress === 'function' && event.lengthComputable) {
            onProgress({ loaded: event.loaded, total: event.total });
          }
        };
        xhr.onload = () => {
          let payload = null;
          try {
            payload = JSON.parse(xhr.responseText || '{}');
          } catch {
            payload = null;
          }
          if (xhr.status >= 200 && xhr.status < 300 && payload !== null && payload.state) {
            finish(() => {
              let next;
              try {
                next = adoptState(payload.state);
              } catch (error) {
                reject(error);
                return;
              }
              if (pendingPatch !== null) {
                const optimistic = patchState(next, pendingPatch);
                publish({ state: optimistic, confirmedState: next, saving: true, saveError: null });
                void drainSaves();
              } else {
                publish({ state: next, confirmedState: next, saving: false, saveError: null });
              }
              resolve();
            });
            return;
          }
          fail(new ClientApiError(
            payload?.code || 'upload_failed',
            payload?.message,
            xhr.status,
          ));
        };
        xhr.onerror = () => fail(new ClientApiError('upload_failed', 'Network error'));
        xhr.onabort = () => fail(new ClientApiError('aborted', 'Upload cancelled'));
        xhr.send(file);
      });
    }

    async function startBackgroundUpload(file, options) {
      await flushPendingSaves();
      if (snapshot.status !== 'ready') {
        throw new ClientApiError('load_failed', 'Background settings are not ready');
      }
      if (snapshot.saveError !== null) {
        throw new ClientApiError('save_failed', 'Save failed before upload');
      }
      return uploadBackground(file, options);
    }

    function reconcileAfterUploadUncertainty() {
      if (typeof window === 'undefined') return;
      const refresh = () => {
        if (snapshot.status === 'ready' && pendingPatch === null && draining === null) {
          void loadState(true, true);
        }
      };
      reconcileTimers.push(window.setTimeout(refresh, 60));
      reconcileTimers.push(window.setTimeout(refresh, 900));
    }

    function revertSave() {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      pendingPatch = null;
      publish({ state: snapshot.confirmedState, saving: false, saveError: null });
    }

    // Upload progress lives in the store so it survives leaving the panel.
    function beginUpload(file, fallbackName) {
      if (snapshot.upload.phase === 'uploading') return false;
      let code = null;
      if (MEDIA_MIME[String(file.type || '').toLowerCase()] === undefined) code = 'unsupported_media_type';
      else if (file.size > MAX_UPLOAD_BYTES) code = 'upload_too_large';
      else if (file.size === 0) code = 'empty_upload';
      if (code !== null) {
        publish({ upload: { phase: 'error', code } });
        return false;
      }
      const controller = new AbortController();
      uploadController = controller;
      publish({ upload: { phase: 'uploading', name: file.name || fallbackName, loaded: 0, total: file.size } });
      void startBackgroundUpload(file, {
        signal: controller.signal,
        onProgress: (progress) => {
          if (uploadController !== controller) return;
          publish({
            upload: {
              ...snapshot.upload,
              loaded: progress.loaded,
              total: progress.total || snapshot.upload.total,
            },
          });
        },
      }).then(() => {
        uploadController = null;
        publish({ upload: { phase: 'done' } });
      }).catch((error) => {
        uploadController = null;
        reconcileAfterUploadUncertainty();
        publish({
          upload: error?.code === 'aborted'
            ? { phase: 'idle' }
            : { phase: 'error', code: errorCode(error, 'upload_failed') },
        });
      });
      return true;
    }

    function cancelUpload() {
      if (uploadController !== null) uploadController.abort();
      reconcileAfterUploadUncertainty();
    }

    function clearUpload() {
      if (snapshot.upload.phase === 'uploading' || snapshot.upload.phase === 'idle') return;
      publish({ upload: { phase: 'idle' } });
    }

    function disposeStore() {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      for (const timer of reconcileTimers) clearTimeout(timer);
      reconcileTimers = [];
    }

    return {
      inject: ['slots', 'locale', 'layout', 'theme'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'immersive-ui: dictionaries');
        ctx.effect(() => () => disposeStore(), 'immersive-ui: client store');
        const t = ctx.locale.bind(NS);

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'immersive-ui-wallpaper',
          order: -100,
        }, GlobalBackdropLayer));

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          locale: NS,
          label: () => t('panel'),
        }, BackgroundIcon));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, function ImmersivePanel(props) {
          return h(BackgroundPanel, {
            ...props,
            onBack: () => {
              ctx.layout.selectPanel(null);
            },
            onThemePreferenceChange: (preference) => {
              ctx.theme.setTheme(preference);
            },
          });
        }));
      },
    };

    // ---------------------------------------------------------------------
    // Media rendering.
    // ---------------------------------------------------------------------

    function clamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    }

    function sourceUrl(source) {
      if (!source || source.kind === 'none') return null;
      if (source.kind === 'url') return source.url;
      return `${API}/media/${encodeURIComponent(source.mediaId)}.${encodeURIComponent(source.ext)}`;
    }

    function sourceKey(source) {
      if (!source || source.kind === 'none') return 'none';
      if (source.kind === 'url') return `url:${source.type}:${source.url}`;
      return `file:${source.type}:${source.mediaId}.${source.ext}`;
    }

    function useReducedMotion() {
      const query = '(prefers-reduced-motion: reduce)';
      const read = () => (
        typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia(query).matches
      );
      const [reduced, setReduced] = useState(read);
      useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
        const list = window.matchMedia(query);
        const onChange = () => setReduced(list.matches);
        onChange();
        if (typeof list.addEventListener === 'function') {
          list.addEventListener('change', onChange);
          return () => list.removeEventListener('change', onChange);
        }
        if (typeof list.addListener === 'function') {
          list.addListener(onChange);
          return () => list.removeListener(onChange);
        }
        return undefined;
      }, []);
      return reduced;
    }

    function VideoMedia({ src, onError, onReady, className }) {
      const ref = useRef(null);
      const reduced = useReducedMotion();
      useEffect(() => {
        const video = ref.current;
        if (video === null) return undefined;
        video.muted = true;
        const sync = () => {
          if (reduced || document.hidden) {
            video.pause();
            return;
          }
          const attempt = video.play();
          if (attempt !== undefined && typeof attempt.catch === 'function') {
            attempt.catch(() => {});
          }
        };
        sync();
        document.addEventListener('visibilitychange', sync);
        return () => {
          document.removeEventListener('visibilitychange', sync);
          video.pause();
        };
      }, [reduced, src]);
      return h('video', {
        ref,
        className,
        src,
        'aria-hidden': true,
        muted: true,
        loop: true,
        autoPlay: !reduced,
        playsInline: true,
        preload: 'auto',
        disablePictureInPicture: true,
        disableRemotePlayback: true,
        tabIndex: -1,
        onError,
        onLoadedData: onReady,
      });
    }

    function MediaLayer({ source, appearance, onError, onReady }) {
      const url = sourceUrl(source);
      const [readyKey, setReadyKey] = useState(null);
      const key = sourceKey(source);
      const ready = readyKey === key;
      const handleReady = (event) => {
        setReadyKey(key);
        if (typeof onReady !== 'function') return;
        const element = event?.target;
        onReady({
          width: element?.videoWidth || element?.naturalWidth || 0,
          height: element?.videoHeight || element?.naturalHeight || 0,
        });
      };
      if (url === null || source.kind === 'none') return null;
      const blur = clamp(Number(appearance?.blur) || 0, 0, 24);
      const spread = blur > 0 ? blur * 2 + 2 : 0;
      const style = {
        top: -spread,
        right: -spread,
        bottom: -spread,
        left: -spread,
        filter: blur > 0 ? `blur(${blur}px)` : undefined,
      };
      return h('div', {
        className: 'imu-media-layer',
        'data-ready': ready ? 'true' : 'false',
        style,
      },
      source.type === 'video'
        ? h(VideoMedia, {
          src: url,
          className: 'imu-media',
          onError,
          onReady: handleReady,
        })
        : h('img', {
          className: 'imu-media',
          src: url,
          alt: '',
          'aria-hidden': true,
          draggable: false,
          decoding: 'async',
          onLoad: handleReady,
          onError,
        }));
    }

    function BackgroundArt({ source, appearance, onError, onReady }) {
      const [failed, setFailed] = useState(false);
      const key = sourceKey(source);
      useEffect(() => {
        setFailed(false);
      }, [key]);
      if (!source || source.kind === 'none' || failed) return null;
      const scrim = clamp(Number(appearance?.scrim) || 0, 0, 90);
      return h(React.Fragment, null,
        h(MediaLayer, {
          source,
          appearance,
          onReady,
          onError: () => {
            setFailed(true);
            if (typeof onError === 'function') onError();
          },
        }),
        h('div', {
          className: 'imu-scrim',
          'aria-hidden': true,
          style: {
            background: `color-mix(in srgb, var(--dsw-alias-bg-base) ${scrim}%, transparent)`,
          },
        }));
    }

    function findAppFrame() {
      const overlay = document.querySelector('[data-shell-overlay]');
      return overlay !== null ? overlay.parentElement : null;
    }

    function intersectRect(rect, bounds) {
      const left = Math.max(rect.left, bounds.left);
      const top = Math.max(rect.top, bounds.top);
      const right = Math.min(rect.right, bounds.right);
      const bottom = Math.min(rect.bottom, bounds.bottom);
      if (right - left <= 0.5 || bottom - top <= 0.5) return null;
      return { left, top, right, bottom };
    }

    function sameBox(a, b) {
      return a !== null && b !== null
        && Math.abs(a.left - b.left) < 0.25
        && Math.abs(a.top - b.top) < 0.25
        && Math.abs(a.width - b.width) < 0.25
        && Math.abs(a.height - b.height) < 0.25;
    }

    function useNoPanelInfo() {
      return null;
    }

    /**
     * One wallpaper for every covered area. The shell.overlay entry is only a
     * portal host: the media layer is inserted under the AppFrame columns, so a
     * single image/video spans the union of the selected conversation and
     * left-sidebar rectangles without resetting at the column boundary.
     */
    function GlobalBackdropLayer(props) {
      const panelHook = typeof props.usePanelInfo === 'function' ? props.usePanelInfo : useNoPanelInfo;
      const activePanelId = panelHook((info) => info.activePanelId);
      const snap = useImmersiveStore();
      const shown = snap.saveError === null ? snap.state : snap.confirmedState;
      const key = sourceKey(shown.source);
      const coverageConversation = shown.coverage.conversation === true;
      const coverageSidebar = shown.coverage.leftSidebar === true;
      const wanted = snap.status === 'ready'
        && shown.enabled
        && shown.source.kind !== 'none'
        && (coverageConversation || coverageSidebar);
      const [failed, setFailed] = useState(false);
      const [host, setHost] = useState(null);
      const [box, setBox] = useState(null);

      useEffect(() => {
        setFailed(false);
      }, [key, wanted]);

      const active = wanted && !failed;

      useLayoutEffect(() => {
        if (!active || createPortal === null) return undefined;
        const frame = findAppFrame();
        if (frame === null) return undefined;
        setHost(frame);

        let disposed = false;
        let rafId = 0;
        let followUntil = 0;
        let lastBox = null;
        let marked = [];
        const observed = new Set();
        let resizeObserver = null;

        const clearMarks = () => {
          for (const entry of marked) entry.element.removeAttribute(entry.attribute);
          marked = [];
        };
        const mark = (element, attribute) => {
          if (element === null || element === undefined) return;
          element.setAttribute(attribute, '');
          marked.push({ element, attribute });
        };
        const observe = (element) => {
          if (
            resizeObserver === null
            || element === null
            || element === undefined
            || observed.has(element)
          ) return;
          observed.add(element);
          resizeObserver.observe(element);
        };

        const update = () => {
          if (disposed) return;
          const frameRect = frame.getBoundingClientRect();
          clearMarks();
          if (frameRect.width <= 0 || frameRect.height <= 0) {
            if (lastBox !== null) {
              lastBox = null;
              setBox(null);
            }
            return;
          }
          const regions = [];

          const sidebarOutlet = document.querySelector('[data-slot="sidebar"]');
          const sidebarCol = sidebarOutlet !== null ? sidebarOutlet.parentElement : null;
          if (coverageSidebar && sidebarCol !== null) {
            observe(sidebarCol);
            const sidebarRect = sidebarCol.getBoundingClientRect();
            const visible = window.getComputedStyle(sidebarCol).visibility !== 'hidden';
            const clipped = visible ? intersectRect(sidebarRect, frameRect) : null;
            if (clipped !== null) {
              regions.push(clipped);
              mark(sidebarCol, 'data-immersive-ui-sidebar-active');
            }
          }

          if (
            coverageConversation
            && (activePanelId === null || activePanelId === undefined)
          ) {
            const content = document.querySelector(
              '[data-conversation-content][data-conversation-variant="main"]',
            );
            const root = content !== null ? content.closest('[data-phase]') : null;
            if (content !== null && root !== null) {
              let column = content;
              while (column !== null && column.parentElement !== frame) {
                column = column.parentElement;
              }
              if (column !== null) {
                observe(root);
                observe(column);
                const clipped = intersectRect(root.getBoundingClientRect(), frameRect);
                if (clipped !== null) {
                  regions.push(clipped);
                  const header = Array.from(root.querySelectorAll('header'))
                    .find((candidate) => !content.contains(candidate)) ?? null;
                  mark(column, 'data-immersive-ui-conversation-column');
                  mark(root, 'data-immersive-ui-conversation-root');
                  mark(header, 'data-immersive-ui-conversation-header');
                }
              }
            }
          }

          if (regions.length === 0) {
            if (lastBox !== null) {
              lastBox = null;
              setBox(null);
            }
            return;
          }

          mark(frame, 'data-immersive-ui-frame-active');
          const left = Math.min(...regions.map((region) => region.left));
          const top = Math.min(...regions.map((region) => region.top));
          const right = Math.max(...regions.map((region) => region.right));
          const bottom = Math.max(...regions.map((region) => region.bottom));
          const nextBox = {
            left: left - frameRect.left,
            top: top - frameRect.top,
            width: right - left,
            height: bottom - top,
          };
          if (!sameBox(lastBox, nextBox)) {
            lastBox = nextBox;
            setBox(nextBox);
          }
        };

        const follow = (duration) => {
          followUntil = Math.max(followUntil, window.performance.now() + duration);
          if (rafId !== 0) return;
          const tick = () => {
            rafId = 0;
            update();
            if (window.performance.now() < followUntil) {
              rafId = window.requestAnimationFrame(tick);
            }
          };
          rafId = window.requestAnimationFrame(tick);
        };

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(update);
          observe(frame);
        }
        let mutationObserver = null;
        if (typeof MutationObserver !== 'undefined') {
          mutationObserver = new MutationObserver(() => {
            update();
            follow(450);
          });
          mutationObserver.observe(frame, {
            attributes: true,
            attributeFilter: [
              'data-sidebar-collapsed', 'data-sidebar-drawer', 'data-sidebar-instant',
              'data-animating', 'data-rightbar-collapsed', 'data-rightbar-fullscreen',
              'data-rightbar-instant',
            ],
          });
        }
        window.addEventListener('resize', update);
        update();
        follow(250);

        return () => {
          disposed = true;
          window.removeEventListener('resize', update);
          if (resizeObserver !== null) resizeObserver.disconnect();
          if (mutationObserver !== null) mutationObserver.disconnect();
          if (rafId !== 0) window.cancelAnimationFrame(rafId);
          clearMarks();
        };
      }, [active, activePanelId, coverageConversation, coverageSidebar]);

      if (!active || host === null || box === null || createPortal === null) return null;
      return createPortal(
        h(React.Fragment, null,
          h('style', null, CSS),
          h('div', {
            className: 'imu-global-layer',
            'aria-hidden': true,
            style: {
              left: `${box.left}px`,
              top: `${box.top}px`,
              width: `${box.width}px`,
              height: `${box.height}px`,
            },
          }, h(BackgroundArt, {
            source: shown.source,
            appearance: shown.appearance,
            onError: () => setFailed(true),
          }))),
        host);
    }

    // ---------------------------------------------------------------------
    // Settings panel.
    // ---------------------------------------------------------------------

    function lineIcon(size, props, ...children) {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        style: { display: 'block' },
        ...props,
      }, ...children);
    }

    /** Sidebar entry icon; the selected panel fills in the landscape. */
    function BackgroundIcon({ size = 16, active = false }) {
      return lineIcon(size, null,
        h('rect', { x: 1.75, y: 2.75, width: 12.5, height: 10.5, rx: 2.75 }),
        h('circle', { cx: 10.6, cy: 6, r: 1.15, fill: 'currentColor', stroke: 'none' }),
        h('path', {
          d: 'M2.4 11.9 5.7 8.3l2.5 2.5 1.5-1.4 3.9 3.5',
          fill: 'none',
        }),
        active
          ? h('path', {
            d: 'M2.4 11.9 5.7 8.3l2.5 2.5 1.5-1.4 3.9 3.5q-.6.3-1.5.3H4q-1.2 0-1.6-1.3Z',
            fill: 'currentColor',
          })
          : null);
    }

    function VideoIcon() {
      return lineIcon(18, null,
        h('rect', { x: 1.75, y: 2.75, width: 12.5, height: 10.5, rx: 2.75 }),
        h('path', { d: 'm6.6 5.8 4 2.2-4 2.2Z' }));
    }

    function UploadIcon() {
      return lineIcon(18, null,
        h('path', { d: 'M8 10.5v-8M5 5.2 8 2.3l3 2.9' }),
        h('path', { d: 'M2.5 10v1.5a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2V10' }));
    }

    function ThemeLightIcon() {
      return lineIcon(18, null,
        h('circle', { cx: 8, cy: 8, r: 3 }),
        h('path', { d: 'M8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.05 1.05M11.55 11.55l1.05 1.05M12.6 3.4l-1.05 1.05M4.45 11.55 3.4 12.6' }));
    }

    function ThemeDarkIcon() {
      return lineIcon(18, null,
        h('path', { d: 'M12.8 9.7A5.2 5.2 0 0 1 6.3 3.2a5.4 5.4 0 1 0 6.5 6.5Z' }));
    }

    function ThemeAutoIcon() {
      return lineIcon(18, null,
        h('circle', { cx: 8, cy: 8, r: 5.5 }),
        h('path', { d: 'M8 2.5a5.5 5.5 0 0 0 0 11Z', fill: 'currentColor', stroke: 'none' }));
    }

    /**
     * DSH's persisted appearance preference. This is the host theme service,
     * not a plugin-owned setting, so Settings and this control stay in sync.
     */
    function ThemeSwitch({ tr, value, onChange }) {
      const options = [
        { id: 'light', labelKey: 'themeLight', Icon: ThemeLightIcon },
        { id: 'dark', labelKey: 'themeDark', Icon: ThemeDarkIcon },
        { id: 'system', labelKey: 'themeAuto', Icon: ThemeAutoIcon },
      ];
      return h('div', {
        className: 'imu-theme',
        role: 'group',
        'aria-label': tr('themeLabel'),
      }, ...options.map(({ id, labelKey, Icon }) => h('button', {
        key: id,
        type: 'button',
        className: 'imu-theme-btn',
        'aria-label': tr(labelKey),
        'aria-pressed': value === id,
        title: tr(id === 'system' ? 'themeAutoHint' : labelKey),
        onClick: () => {
          if (typeof onChange === 'function') onChange(id);
        },
      }, h(Icon), h('span', { className: 'imu-theme-text' }, tr(labelKey)))));
    }

    function CoverageArt({ area }) {
      const fill = (on) => ({ fill: 'currentColor', stroke: 'none', opacity: on ? 0.75 : 0.12 });
      return h('svg', {
        className: 'imu-tile-art',
        viewBox: '0 0 48 30',
        width: 48,
        height: 30,
        'aria-hidden': true,
      },
      h('path', { d: 'M5 1h9v28H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Z', ...fill(area === 'leftSidebar') }),
      h('path', { d: 'M16 1h27a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H16Z', ...fill(area === 'conversation') }));
    }

    function errorMessage(code, fallbackKey, tr) {
      switch (code) {
        case 'invalid_url':
          return tr('invalidUrl');
        case 'upload_too_large':
          return tr('tooLarge');
        case 'unsupported_media_type':
          return tr('unsupportedType');
        case 'empty_upload':
          return tr('emptyFile');
        case 'upload_failed':
        case 'aborted':
          return tr('uploadFailed');
        default:
          return tr(fallbackKey);
      }
    }

    function inferUrlType(value) {
      const path = String(value).trim().toLowerCase().split(/[?#]/)[0];
      for (const ext of IMAGE_URL_EXTENSIONS) {
        if (path.endsWith(`.${ext}`)) return 'image';
      }
      for (const ext of VIDEO_URL_EXTENSIONS) {
        if (path.endsWith(`.${ext}`)) return 'video';
      }
      return null;
    }

    function isHttpUrl(value) {
      if (typeof value !== 'string' || value.length === 0 || value.length > 2048) return false;
      try {
        const parsed = new URL(value);
        return (parsed.protocol === 'http:' || parsed.protocol === 'https:')
          && parsed.username === ''
          && parsed.password === '';
      } catch {
        return false;
      }
    }

    function sourceName(source, tr) {
      if (source.kind === 'file') return source.label || tr('localFile');
      try {
        const parsed = new URL(source.url);
        const last = parsed.pathname.split('/').filter(Boolean).pop();
        return last ? `${parsed.hostname} / ${last}` : parsed.hostname;
      } catch {
        return source.url;
      }
    }

    function formatBytes(bytes) {
      if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
      return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }

    function PanelHeader({ tr, onBack, status }) {
      return h('header', { className: 'imu-head' },
        h('div', { className: 'imu-head-copy' },
          h('h1', { className: 'imu-title' }, tr('title')),
          h('p', { className: 'imu-subtitle' }, tr('subtitle'))),
        h('div', { className: 'imu-head-side' },
          status,
          h('button', {
            type: 'button',
            className: 'imu-btn',
            onClick: () => {
              if (typeof onBack === 'function') onBack();
            },
          },
          lineIcon(14, null, h('path', { d: 'M13 8H3.5M7 4 3 8l4 4' })),
          tr('backToChat'))));
    }

    function PageShell({ children, ...props }) {
      return h('div', { className: 'imu-page', ...props },
        h('style', null, CSS),
        h('div', { className: 'imu-content' }, children));
    }

    /**
     * A miniature DSH window. Like the real wallpaper it paints one media layer
     * behind the union of the covered columns, so coverage, scrim, blur and the
     * glass modules can be judged before leaving the panel.
     */
    function PreviewStage({ tr, state, attempt, badge, dragging, failed, onReady, onError, onRetry, onReplace }) {
      const ref = useRef(null);
      const [scale, setScale] = useState(0.5);
      const { source, appearance, coverage } = state;
      const hasSource = source.kind !== 'none';
      const painted = hasSource && !failed;
      const covered = {
        conversation: painted && coverage.conversation,
        leftSidebar: painted && coverage.leftSidebar,
      };

      // Blur is in screen pixels, so shrink it along with the miniature.
      useEffect(() => {
        const element = ref.current;
        if (element === null || typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(() => {
          if (window.innerWidth > 0) setScale(clamp(element.clientWidth / window.innerWidth, 0.2, 1));
        });
        observer.observe(element);
        return () => observer.disconnect();
      }, []);

      const artStyle = {
        left: covered.leftSidebar ? '0%' : '26%',
        right: covered.conversation ? '0%' : '74%',
      };
      const item = (key, extra) => h('div', { className: 'imu-mock-item', ...extra }, tr(key));

      return h('div', { ref, className: 'imu-stage', role: 'group', 'aria-label': tr('previewLabel') },
        hasSource
          ? h('div', { className: 'imu-stage-art', style: artStyle },
            h(BackgroundArt, {
              key: `${sourceKey(source)}:${attempt}`,
              source,
              appearance: { scrim: appearance.scrim, blur: appearance.blur * scale },
              onReady,
              onError,
            }))
          : null,
        h('div', { className: 'imu-mock', 'data-glass': painted ? '' : undefined, 'aria-hidden': true },
          h('div', { className: 'imu-mock-side', 'data-covered': covered.leftSidebar ? '' : undefined },
            item('mockNewSession', { className: 'imu-mock-item imu-mock-item--new' }),
            item('mockSessionOne', { 'data-active': '' }),
            item('mockSessionTwo'),
            item('mockSessionThree')),
          h('div', { className: 'imu-mock-main', 'data-covered': covered.conversation ? '' : undefined },
            h('div', { className: 'imu-mock-header' }, tr('mockHeader')),
            h('div', { className: 'imu-mock-thread' },
              h('div', { className: 'imu-mock-bubble' }, tr('mockUser')),
              h('p', { className: 'imu-mock-reply' }, tr('mockReply')),
              h('div', { className: 'imu-mock-code' },
                h('i', { style: { width: '46%' } }),
                h('i', { style: { width: '72%' } }),
                h('i', { style: { width: '58%' } }))),
            h('div', { className: 'imu-mock-composer' }, h('span', null, tr('mockComposer')), h('i')))),
        badge !== null ? h('span', { className: 'imu-badge' }, badge) : null,
        failed && hasSource
          ? h('div', { className: 'imu-stage-error', role: 'alert' },
            h('span', null, tr('mediaFailed')),
            h('div', { className: 'imu-alert-actions' },
              h('button', { type: 'button', className: 'imu-btn', onClick: onRetry }, tr('retry')),
              h('button', { type: 'button', className: 'imu-btn', onClick: onReplace }, tr('replace'))))
          : null,
        dragging ? h('div', { className: 'imu-stage-drop' }, tr('dropActive')) : null);
    }

    function UploadProgress({ tr, upload, cancelRef, onCancel }) {
      const percent = upload.total > 0
        ? clamp(Math.round((upload.loaded / upload.total) * 100), 0, 100)
        : 0;
      return h('section', { className: 'imu-card' },
        h('div', { className: 'imu-upload-head' },
          h('span', { id: 'imu-upload-label', className: 'imu-ellipsis', title: upload.name },
            tr('uploading', { name: upload.name })),
          h('button', { ref: cancelRef, type: 'button', className: 'imu-btn', onClick: onCancel }, tr('cancel'))),
        h('div', {
          className: 'imu-progress',
          role: 'progressbar',
          'aria-labelledby': 'imu-upload-label',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': percent,
        }, h('span', { style: { width: `${percent}%` } })),
        h('div', { className: 'imu-muted imu-upload-foot' },
          h('span', null, percent >= 100
            ? tr('processing')
            : `${percent}% · ${tr('uploadProgress', {
              loaded: formatBytes(upload.loaded),
              total: formatBytes(upload.total),
            })}`),
          h('span', null, tr('uploadKeeps'))));
    }

    function Slider({ id, label, hint, value, max, unit, disabled, onChange }) {
      return h('div', { className: 'imu-field' },
        h('div', { className: 'imu-field-head' },
          h('label', { htmlFor: id }, label),
          h('output', { htmlFor: id }, `${value}${unit}`)),
        h('input', {
          id,
          className: 'imu-range',
          type: 'range',
          min: 0,
          max,
          step: 1,
          value,
          disabled,
          style: { '--imu-fill': `${(value / max) * 100}%` },
          'aria-valuetext': `${value}${unit}`,
          'aria-describedby': `${id}-hint`,
          onChange: (event) => onChange(event.target.value),
        }),
        h('p', { id: `${id}-hint`, className: 'imu-muted' }, hint));
    }

    function BackgroundPanel({ t, onBack, useTheme, onThemePreferenceChange }) {
      const tr = (key, params) => (typeof t === 'function' ? t(key, params) : key);
      const themePreference = useTheme((snapshot) => snapshot.preference);
      const snap = useImmersiveStore();
      const { status, state, saving, saveError, upload } = snap;
      const reduced = useReducedMotion();
      const [replacing, setReplacing] = useState(false);
      const [tab, setTab] = useState('file');
      const [confirming, setConfirming] = useState(false);
      const [dragging, setDragging] = useState(false);
      const [url, setUrl] = useState('');
      const [urlType, setUrlType] = useState('image');
      const [urlError, setUrlError] = useState(false);
      const [failedId, setFailedId] = useState(null);
      const [media, setMedia] = useState(null);
      const [attempt, setAttempt] = useState(0);
      const [notice, setNotice] = useState('');
      const inputRef = useRef(null);
      const dropRef = useRef(null);
      const urlRef = useRef(null);
      const cancelRef = useRef(null);
      const replaceRef = useRef(null);
      const removeRef = useRef(null);
      const cancelRemoveRef = useRef(null);
      const focusRef = useRef(null);
      const statusRef = useRef(null);
      const tabRefs = { file: useRef(null), link: useRef(null) };
      const urlTypeTouchedRef = useRef(false);

      const source = state.source;
      const hasSource = source.kind !== 'none';
      const busy = upload.phase === 'uploading';
      const previewId = `${sourceKey(source)}:${attempt}`;
      const previewFailed = hasSource && failedId === previewId;
      const previewMedia = media !== null && media.id === previewId ? media : null;
      const showPicker = !busy && (!hasSource || replacing);

      // Focus targets may only exist after the next render.
      useEffect(() => {
        const target = focusRef.current;
        if (target === null || target.current === null || target.current.disabled) return;
        focusRef.current = null;
        target.current.focus();
      });

      useEffect(() => {
        if (upload.phase !== 'done') return;
        setReplacing(false);
        setNotice(tr('updated'));
        focusRef.current = replaceRef;
        clearUpload();
      }, [upload.phase]);

      // A drag-and-drop replacement can be started while the picker is hidden.
      // Reopen the file picker so an asynchronous upload failure is visible.
      useEffect(() => {
        if (upload.phase !== 'error') return;
        setTab('file');
        if (hasSource) setReplacing(true);
      }, [upload.phase, hasSource]);

      function startUpload(file) {
        if (busy || file === null || file === undefined) return;
        setConfirming(false);
        setUrlError(false);
        setNotice('');
        setTab('file');
        if (beginUpload(file, tr('localFile'))) focusRef.current = cancelRef;
        else if (hasSource) {
          setReplacing(true);
          setTab('file');
        }
      }

      function openPicker() {
        const isLink = source.kind === 'url';
        setReplacing(true);
        setConfirming(false);
        setTab(isLink ? 'link' : 'file');
        setUrl(isLink ? source.url : '');
        if (isLink) setUrlType(source.type);
        setUrlError(false);
        urlTypeTouchedRef.current = false;
        focusRef.current = isLink ? urlRef : dropRef;
      }

      function closePicker() {
        setReplacing(false);
        setUrlError(false);
        clearUpload();
        focusRef.current = replaceRef;
      }

      function selectTab(next, focus) {
        setTab(next);
        if (focus) focusRef.current = tabRefs[next];
      }

      function handleTabKey(event) {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
        event.preventDefault();
        const next = event.key === 'Home' ? 'file' : event.key === 'End' ? 'link' : tab === 'file' ? 'link' : 'file';
        selectTab(next, true);
      }

      function handleUrlChange(event) {
        const value = event.target.value;
        setUrl(value);
        setUrlError(false);
        if (value.trim() === '') urlTypeTouchedRef.current = false;
        if (!urlTypeTouchedRef.current) {
          const detected = inferUrlType(value);
          if (detected !== null) setUrlType(detected);
        }
      }

      function applyLink(event) {
        event.preventDefault();
        if (busy) return;
        const trimmed = url.trim();
        if (!isHttpUrl(trimmed)) {
          setUrlError(true);
          focusRef.current = urlRef;
          return;
        }
        setUrlError(false);
        clearUpload();
        queuePatch({
          source: { kind: 'url', type: urlType, url: trimmed },
          enabled: true,
        }, 0);
        setReplacing(false);
        setNotice(tr('updated'));
        focusRef.current = replaceRef;
      }

      function setCoverage(area, checked) {
        if (busy) return;
        const other = area === 'conversation' ? 'leftSidebar' : 'conversation';
        if (!checked && !state.coverage[other]) return;
        queuePatch({ coverage: { [area]: checked } }, 0);
      }

      function askRemove() {
        setReplacing(false);
        setConfirming(true);
        focusRef.current = cancelRemoveRef;
      }

      function cancelRemove() {
        setConfirming(false);
        focusRef.current = removeRef;
      }

      function removeBackground() {
        if (busy) return;
        queuePatch({ source: { kind: 'none' }, enabled: false }, 0);
        setConfirming(false);
        setReplacing(false);
        setTab('file');
        setUrl('');
        setNotice(tr('removed'));
        focusRef.current = dropRef;
      }

      function updateAppearance(name, raw) {
        const value = Number(raw);
        if (!Number.isInteger(value)) return;
        queuePatch({ appearance: { [name]: value } }, 220);
      }

      // The whole page is a drop target, so a file can be dropped on the preview.
      const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes('Files');
      const dropHandlers = {
        onDragOver: (event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = busy ? 'none' : 'copy';
          if (!busy) setDragging(true);
        },
        onDragLeave: (event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
        },
        onDrop: (event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          setDragging(false);
          startUpload(event.dataTransfer.files[0]);
        },
        onKeyDown: (event) => {
          if (event.key !== 'Escape') return;
          if (confirming) cancelRemove();
          else if (replacing && hasSource) closePicker();
        },
      };

      if (status === 'error') {
        return h(PageShell, null,
          h(PanelHeader, { tr, onBack }),
          h('div', { className: 'imu-card imu-state', role: 'alert' },
            h('h2', { className: 'imu-h2' }, tr('loadError')),
            h('p', { className: 'imu-muted' }, tr('loadErrorHint')),
            h('button', {
              type: 'button',
              className: 'imu-btn imu-btn--primary',
              onClick: () => {
                void loadState(true);
              },
            }, tr('retry'))));
      }

      if (status !== 'ready') {
        return h(PageShell, { 'aria-busy': true },
          h(PanelHeader, { tr, onBack }),
          h('span', { className: 'imu-sr', role: 'status' }, tr('loading')),
          h('div', { className: 'imu-grid', 'aria-hidden': true },
            h('div', { className: 'imu-main' },
              h('div', { className: 'imu-skeleton', style: { aspectRatio: '16 / 10' } }),
              h('div', { className: 'imu-skeleton', style: { height: 62 } })),
            h('div', { className: 'imu-side' },
              h('div', { className: 'imu-skeleton', style: { height: 150 } }),
              h('div', { className: 'imu-skeleton', style: { height: 230 } }))));
      }

      const saveState = saveError !== null ? 'error' : saving ? 'saving' : 'saved';
      const badge = !hasSource || previewFailed
        ? null
        : previewMedia === null
          ? tr('previewLoading')
          : state.enabled ? tr('previewBadge') : tr('previewOff');

      const stage = h(PreviewStage, {
        key: 'stage',
        tr,
        state,
        attempt,
        badge,
        dragging,
        failed: previewFailed,
        onReady: (size) => setMedia({ id: previewId, ...size }),
        onError: () => setFailedId(previewId),
        onRetry: () => {
          setFailedId(null);
          setAttempt((value) => value + 1);
        },
        onReplace: openPicker,
      });

      let sourceBar = null;
      if (hasSource) {
        const meta = [
          source.type === 'video' ? tr('video') : tr('image'),
          source.kind === 'url' ? tr('link') : tr('localFile'),
          previewMedia !== null && previewMedia.width > 0 ? `${previewMedia.width} × ${previewMedia.height}` : null,
        ].filter(Boolean).join(' · ');
        sourceBar = h('section', { key: 'bar', className: 'imu-card imu-sourcebar' },
          h('div', { className: 'imu-source-info' },
            h('span', { className: 'imu-source-icon' },
              source.type === 'video' ? h(VideoIcon) : h(BackgroundIcon, { size: 18 })),
            h('div', { className: 'imu-source-copy' },
              h('div', {
                className: 'imu-source-name',
                title: source.kind === 'url' ? source.url : source.label,
              }, sourceName(source, tr)),
              h('div', { className: 'imu-muted' }, meta))),
          h('div', { className: 'imu-source-actions' },
            h('button', {
              ref: replaceRef,
              type: 'button',
              className: 'imu-btn',
              disabled: busy,
              'aria-expanded': replacing,
              onClick: replacing ? closePicker : openPicker,
            }, tr('replace')),
            h('button', {
              ref: removeRef,
              type: 'button',
              className: 'imu-btn imu-btn--ghost',
              disabled: busy,
              onClick: askRemove,
            }, tr('remove')),
            h('label', { className: 'imu-switch-label' },
              h('span', null, tr('enabled')),
              h('button', {
                type: 'button',
                role: 'switch',
                className: 'imu-switch',
                'aria-checked': state.enabled,
                disabled: busy,
                onClick: () => queuePatch({ enabled: !state.enabled }, 0),
              }))),
          confirming
            ? h('div', { className: 'imu-confirm', role: 'group', 'aria-labelledby': 'imu-confirm-text' },
              h('span', { id: 'imu-confirm-text' },
                tr(source.kind === 'file' ? 'removeQuestion' : 'removeLinkQuestion')),
              h('button', { ref: cancelRemoveRef, type: 'button', className: 'imu-btn', onClick: cancelRemove }, tr('cancel')),
              h('button', {
                type: 'button',
                className: 'imu-btn imu-btn--danger',
                onClick: removeBackground,
              }, tr('confirmRemove')))
            : null);
      }

      const tabButton = (name, label) => h('button', {
        ref: tabRefs[name],
        id: `imu-tab-${name}`,
        type: 'button',
        role: 'tab',
        className: 'imu-tab',
        'aria-selected': tab === name,
        'aria-controls': 'imu-tabpanel',
        tabIndex: tab === name ? 0 : -1,
        onClick: () => selectTab(name, false),
        onKeyDown: handleTabKey,
      }, label);

      const typeOption = (value) => h('label', null,
        h('input', {
          type: 'radio',
          name: 'imu-url-type',
          value,
          checked: urlType === value,
          onChange: () => {
            urlTypeTouchedRef.current = true;
            setUrlType(value);
          },
        }),
        h('span', null, tr(value)));

      const picker = showPicker
        ? h('section', { key: 'picker', className: 'imu-card', 'aria-labelledby': 'imu-picker-title' },
          h('div', { className: 'imu-card-head' },
            h('div', null,
              h('h2', { id: 'imu-picker-title', className: 'imu-h2' },
                tr(hasSource ? 'replaceTitle' : 'chooseTitle')),
              hasSource ? h('p', { className: 'imu-muted' }, tr('replaceHint')) : null),
            hasSource
              ? h('button', { type: 'button', className: 'imu-btn imu-btn--ghost', onClick: closePicker }, tr('close'))
              : null),
          h('div', { className: 'imu-tabs', role: 'tablist', 'aria-label': tr('sourceTabs') },
            tabButton('file', tr('tabFile')),
            tabButton('link', tr('tabLink'))),
          h('div', { id: 'imu-tabpanel', role: 'tabpanel', 'aria-labelledby': `imu-tab-${tab}` },
            tab === 'file'
              ? h(React.Fragment, null,
                h('button', {
                  ref: dropRef,
                  type: 'button',
                  className: 'imu-drop',
                  'data-drag': dragging ? 'true' : 'false',
                  'aria-describedby': 'imu-file-privacy',
                  onClick: () => {
                    if (inputRef.current !== null) inputRef.current.click();
                  },
                },
                h('span', { className: 'imu-drop-glyph' }, h(UploadIcon)),
                h('span', { className: 'imu-drop-title' }, tr(dragging ? 'dropActive' : 'dropTitle')),
                h('span', { className: 'imu-muted' }, tr('dropHint')),
                h('span', { className: 'imu-drop-formats' }, tr('dropFormats'))),
                upload.phase === 'error'
                  ? h('p', { className: 'imu-error-text', role: 'alert' },
                    errorMessage(upload.code, 'uploadFailed', tr))
                  : null,
                h('p', { id: 'imu-file-privacy', className: 'imu-muted' }, tr('privacyFile')))
              : h('form', { onSubmit: applyLink, noValidate: true },
                h('label', { className: 'imu-field-label', htmlFor: 'imu-url' }, tr('urlLabel')),
                h('input', {
                  id: 'imu-url',
                  ref: urlRef,
                  className: 'imu-input',
                  type: 'text',
                  inputMode: 'url',
                  spellCheck: false,
                  autoComplete: 'off',
                  value: url,
                  placeholder: tr('urlPlaceholder'),
                  'aria-invalid': urlError ? 'true' : undefined,
                  'aria-describedby': urlError ? 'imu-url-error' : 'imu-link-privacy',
                  onChange: handleUrlChange,
                }),
                urlError
                  ? h('p', { id: 'imu-url-error', className: 'imu-error-text', role: 'alert' }, tr('invalidUrl'))
                  : null,
                h('div', { className: 'imu-link-row' },
                  h('fieldset', { className: 'imu-seg' },
                    h('legend', { className: 'imu-sr' }, tr('urlTypeLabel')),
                    typeOption('image'),
                    typeOption('video')),
                  h('button', {
                    type: 'submit',
                    className: 'imu-btn imu-btn--primary',
                    disabled: url.trim() === '',
                  }, tr('applyLink'))),
                h('p', { id: 'imu-link-privacy', className: 'imu-muted' }, tr('privacyLink')))))
        : null;

      const progress = busy
        ? h(UploadProgress, {
          key: 'upload',
          tr,
          upload,
          cancelRef,
          onCancel: () => {
            focusRef.current = hasSource && !replacing ? replaceRef : dropRef;
            cancelUpload();
          },
        })
        : null;

      let mediaNote = null;
      if (hasSource && source.type === 'video') mediaNote = tr(reduced ? 'videoReduced' : 'videoHint');
      else if (hasSource && reduced) mediaNote = tr('gifHint');

      const coverageTile = (area, titleKey, hintKey) => {
        const other = area === 'conversation' ? 'leftSidebar' : 'conversation';
        const checked = state.coverage[area];
        const locked = checked && !state.coverage[other];
        return h('label', {
          className: 'imu-tile',
          'data-checked': checked ? '' : undefined,
          'data-locked': locked ? '' : undefined,
          'data-busy': busy ? '' : undefined,
        },
        h(CoverageArt, { area }),
        // aria-disabled keeps the locked box focusable, so the reason is announced.
        h('input', {
          type: 'checkbox',
          checked,
          disabled: busy,
          'aria-disabled': locked ? true : undefined,
          'aria-describedby': 'imu-coverage-hint',
          onChange: (event) => setCoverage(area, event.target.checked),
        }),
        h('span', { className: 'imu-tile-title' }, tr(titleKey)),
        h('span', { className: 'imu-muted' }, tr(hintKey)));
      };

      const preset = (labelKey, scrim, blur) => h('button', {
        type: 'button',
        className: 'imu-preset',
        disabled: busy,
        'aria-pressed': state.appearance.scrim === scrim && state.appearance.blur === blur,
        onClick: () => queuePatch({ appearance: { scrim, blur } }, 0),
      }, tr(labelKey));

      const onlyOne = state.coverage.conversation !== state.coverage.leftSidebar;

      return h(PageShell, dropHandlers,
        h(PanelHeader, {
          tr,
          onBack,
          status: h('span', { ref: statusRef, tabIndex: -1, className: 'imu-status', 'data-state': saveState, role: 'status' },
            tr(saveState === 'error' ? 'unsaved' : saveState)),
        }),
        h('span', { className: 'imu-sr', 'aria-live': 'polite' }, notice),
        saveError !== null
          ? h('div', { className: 'imu-alert', role: 'alert' },
            h('span', null, errorMessage(saveError, 'saveError', tr)),
            h('div', { className: 'imu-alert-actions' },
              h('button', {
                type: 'button',
                className: 'imu-btn',
                onClick: () => {
                  revertSave();
                  focusRef.current = statusRef;
                },
              }, tr('revert')),
              h('button', {
                type: 'button',
                className: 'imu-btn',
                onClick: () => {
                  retrySave();
                  focusRef.current = statusRef;
                },
              }, tr('retry'))))
          : null,
        h('input', {
          ref: inputRef,
          className: 'imu-file-input',
          type: 'file',
          accept: MEDIA_ACCEPT,
          tabIndex: -1,
          'aria-hidden': true,
          onChange: (event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            startUpload(file);
          },
        }),
        h('div', { className: 'imu-grid' },
          h('div', { className: 'imu-main' },
            // Without a background, choosing one leads; otherwise the result does.
            hasSource
              ? [stage, progress, sourceBar, picker]
              : [progress, picker, stage, h('p', { key: 'caption', className: 'imu-muted imu-caption' }, tr('previewCaption'))],
            mediaNote !== null ? h('p', { className: 'imu-muted imu-note' }, mediaNote) : null),
          h('div', { className: 'imu-side' },
            h('section', { className: 'imu-card', 'aria-labelledby': 'imu-theme-title' },
              h('div', { className: 'imu-card-head' },
                h('div', null,
                  h('h2', { id: 'imu-theme-title', className: 'imu-h2' }, tr('themeLabel')),
                  h('p', { className: 'imu-muted' }, tr('themeHint')))),
              h(ThemeSwitch, {
                tr,
                value: themePreference,
                onChange: onThemePreferenceChange,
              })),
            h('section', { className: 'imu-card', 'aria-labelledby': 'imu-coverage-title' },
              h('div', { className: 'imu-card-head' },
                h('h2', { id: 'imu-coverage-title', className: 'imu-h2' }, tr('coverageTitle'))),
              h('div', { className: 'imu-tiles' },
                coverageTile('leftSidebar', 'coverageSidebar', 'coverageSidebarHint'),
                coverageTile('conversation', 'coverageConversation', 'coverageConversationHint')),
              h('p', { id: 'imu-coverage-hint', className: 'imu-muted' },
                tr(onlyOne ? 'coverageLocked' : 'coverageHint'))),
            h('section', { className: 'imu-card', 'aria-labelledby': 'imu-look-title' },
              h('div', { className: 'imu-card-head' },
                h('h2', { id: 'imu-look-title', className: 'imu-h2' }, tr('lookTitle'))),
              h('div', { className: 'imu-presets', role: 'group', 'aria-label': tr('presets') },
                preset('presetClear', 0, 0),
                preset('presetBalanced', 30, 4),
                preset('presetSoft', 60, 14)),
              h(Slider, {
                id: 'imu-scrim',
                label: tr('scrimLabel'),
                hint: tr('scrimHint'),
                value: state.appearance.scrim,
                max: 90,
                unit: '%',
                disabled: busy,
                onChange: (value) => updateAppearance('scrim', value),
              }),
              h(Slider, {
                id: 'imu-blur',
                label: tr('blurLabel'),
                hint: tr('blurHint'),
                value: state.appearance.blur,
                max: 24,
                unit: ' px',
                disabled: busy,
                onChange: (value) => updateAppearance('blur', value),
              })))));
    }
  },
});
