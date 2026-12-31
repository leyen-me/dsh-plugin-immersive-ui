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
      eyebrow: '沉浸式界面',
      title: '沉浸背景',
      subtitle: '给你的对话换一幅画面。图片或视频会铺满你选择的界面区域，安静地待在内容背后。',
      backToChat: '返回对话',
      loading: '正在读取背景设置…',
      loadError: '无法读取背景设置。',
      retry: '重试',
      saveError: '保存失败，修改可能还没有生效。',
      saved: '已保存',
      saving: '保存中…',
      disabled: '已停用',
      previewLabel: '预览',
      previewEmptyTitle: '还没有背景',
      previewEmptyBody: '上传一张图片或一段视频，或者粘贴媒体链接来开始。',
      current: '当前背景',
      none: '未设置',
      image: '图片',
      video: '视频',
      localFile: '本地文件',
      enabled: '启用背景',
      sourceTitle: '选择背景',
      dropTitle: '选择图片或视频',
      dropHint: '点击选择，或把文件拖到这里',
      dropFormats: 'PNG、JPEG、WebP、GIF、AVIF、MP4、WebM、OGG · 最大 128 MB',
      uploading: '正在上传 {name}',
      cancel: '取消',
      or: '或者使用链接',
      urlPlaceholder: '粘贴图片或视频链接',
      urlTypeLabel: '链接类型',
      urlTypeImage: '作为图片',
      urlTypeVideo: '作为视频',
      applyLink: '应用链接',
      invalidUrl: '请输入 http:// 或 https:// 开头的链接。',
      remove: '移除背景',
      coverageTitle: '覆盖范围',
      coverageHint: '选择背景显示在哪些区域；多个区域共用同一幅连续背景，至少会保留一个。',
      coverageConversation: '对话面板',
      coverageConversationHint: '标题栏、消息区和输入区',
      coverageSidebar: '左侧边栏',
      coverageSidebarHint: '导航、工作区和会话列表背后',
      lookTitle: '氛围调节',
      scrimLabel: '背景遮罩',
      scrimHint: '用界面底色覆盖背景，让文字保持清晰。',
      blurLabel: '背景模糊',
      blurHint: '虚化细节，留下朦胧的氛围。',
      videoHint: '视频会静音循环播放；系统开启“减弱动态效果”时会暂停。GIF 等动图仍可能播放。',
      privacy: '本地文件默认保存在这台电脑的 ~/.dsh/immersive-ui 目录，不会发送到远程服务器。链接由浏览器直接加载。',
      mediaFailed: '无法加载这个背景，请检查文件或链接是否可用。',
      unsupportedType: '只支持 PNG、JPEG、WebP、GIF、AVIF、MP4、WebM 和 OGG。',
      tooLarge: '文件不能超过 128 MB。',
      emptyFile: '这个文件是空的。',
      uploadFailed: '上传失败，请重试。',
    };

    const en = {
      panel: 'Background',
      eyebrow: 'IMMERSIVE UI',
      title: 'Immersive background',
      subtitle: 'Give your conversations a new backdrop. An image or video fills the areas you choose, quietly behind the interface.',
      backToChat: 'Back to chat',
      loading: 'Loading background settings…',
      loadError: 'Could not load background settings.',
      retry: 'Retry',
      saveError: 'Couldn’t save your changes; they may not be applied yet.',
      saved: 'Saved',
      saving: 'Saving…',
      disabled: 'Turned off',
      previewLabel: 'Preview',
      previewEmptyTitle: 'No background yet',
      previewEmptyBody: 'Upload an image or video, or paste a media link to get started.',
      current: 'Current background',
      none: 'Not set',
      image: 'Image',
      video: 'Video',
      localFile: 'Local file',
      enabled: 'Enable background',
      sourceTitle: 'Choose a background',
      dropTitle: 'Choose an image or video',
      dropHint: 'Click to browse, or drop a file here',
      dropFormats: 'PNG, JPEG, WebP, GIF, AVIF, MP4, WebM, OGG · up to 128 MB',
      uploading: 'Uploading {name}',
      cancel: 'Cancel',
      or: 'Or use a link',
      urlPlaceholder: 'Paste an image or video URL',
      urlTypeLabel: 'Link type',
      urlTypeImage: 'As image',
      urlTypeVideo: 'As video',
      applyLink: 'Apply link',
      invalidUrl: 'Enter a link starting with http:// or https://.',
      remove: 'Remove background',
      coverageTitle: 'Coverage',
      coverageHint: 'Choose where the background appears. Multiple areas share one continuous backdrop, and at least one area stays selected.',
      coverageConversation: 'Conversation panel',
      coverageConversationHint: 'Header, messages and composer',
      coverageSidebar: 'Left sidebar',
      coverageSidebarHint: 'Behind navigation and the workspace list',
      lookTitle: 'Finishing touches',
      scrimLabel: 'Scrim',
      scrimHint: 'Veils the media with the interface colour so text stays readable.',
      blurLabel: 'Blur',
      blurHint: 'Softens detail while keeping the mood.',
      videoHint: 'Videos loop silently and pause when your system asks to reduce motion. Animated GIFs may still play.',
      privacy: 'By default, local files stay on this computer in ~/.dsh/immersive-ui and are never sent to a remote server. Links are loaded directly by your browser.',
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
      .imu-page{display:flex;width:100%;height:100%;min-width:0;min-height:0;overflow:auto;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.6;}
      .imu-page,.imu-page *{box-sizing:border-box;}
      .imu-content{width:100%;max-width:calc(1040px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px;container-type:inline-size;container-name:imu;}
      [data-platform='darwin'] .imu-content{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px));}
      .imu-head{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;margin-bottom:24px;}
      .imu-head-copy{min-width:0;}
      .imu-eyebrow{display:inline-flex;align-items:center;height:24px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1;font-weight:500;letter-spacing:.02em;}
      .imu-title{margin:12px 0 0;font-size:20px;line-height:28px;font-weight:500;}
      .imu-subtitle{margin:6px 0 0;max-width:640px;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:1.6;}
      .imu-grid{display:grid;grid-template-columns:minmax(0,1.06fr) minmax(0,.94fr);gap:20px;align-items:start;}
      .imu-stack{display:flex;flex-direction:column;gap:20px;min-width:0;}
      .imu-card{min-width:0;padding:20px;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);}
      .imu-preview-card{padding:14px;}
      .imu-center-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:240px;padding:32px 24px;text-align:center;color:var(--dsw-alias-label-secondary);}
      .imu-center-title{color:var(--dsw-alias-label-primary);font-size:14px;font-weight:500;}
      .imu-spinner{width:22px;height:22px;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);border-radius:50%;animation:imu-spin .85s linear infinite;}
      @keyframes imu-spin{to{transform:rotate(360deg);}}
      .imu-preview{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:10px;background:var(--dsw-alias-bg-layer-2);isolation:isolate;}
      .imu-preview .imu-media-layer{transition:opacity 320ms ease;}
      .imu-empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:24px;text-align:center;color:var(--dsw-alias-label-secondary);}
      .imu-empty-title{color:var(--dsw-alias-label-primary);font-size:14px;font-weight:500;}
      .imu-empty-body{margin:0;max-width:340px;font-size:12px;line-height:1.6;}
      .imu-preview-badge{position:absolute;top:10px;left:10px;z-index:2;display:inline-flex;align-items:center;height:22px;padding:0 9px;border:1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 80%,transparent);border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 78%,transparent);backdrop-filter:blur(8px);color:var(--dsw-alias-label-primary);font-size:11px;line-height:1;font-weight:500;}
      .imu-preview-error{position:absolute;left:10px;right:10px;bottom:10px;z-index:2;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:8px 10px;border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 84%,transparent);backdrop-filter:blur(8px);color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:1.5;text-align:center;}
      .imu-preview-error .imu-link{color:inherit;text-decoration:underline;}
      .imu-meta{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0;padding:12px 4px 2px;}
      .imu-meta-info{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-size:12px;}
      .imu-meta-side{display:flex;flex:none;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px;}
      .imu-pill{display:inline-flex;align-items:center;min-height:20px;padding:2px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.3;white-space:nowrap;}
      .imu-pill--error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l1));color:var(--dsw-alias-state-error-primary);}
      .imu-alert{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l1));border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-error-primary);font-size:13px;}
      .imu-h2{margin:0 0 14px;font-size:15px;line-height:22px;font-weight:600;}
      .imu-switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 14px;}
      .imu-switch-row[data-disabled='true'] .imu-switch-label{opacity:.6;}
      .imu-switch-label{color:var(--dsw-alias-label-secondary);font-size:13px;}
      .imu-switch{position:relative;display:inline-flex;flex:none;align-items:center;width:38px;height:22px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-secondary) 18%,var(--dsw-alias-bg-layer-1));cursor:pointer;transition:background-color 140ms ease,border-color 140ms ease;}
      .imu-switch::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-switch-thumb,var(--dsw-alias-bg-base));box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 24%,transparent);transition:transform 140ms ease;}
      .imu-switch[aria-checked='true']{border-color:transparent;background:var(--dsw-alias-brand-primary);}
      .imu-switch[aria-checked='true']::after{transform:translateX(16px);}
      .imu-switch:disabled{cursor:not-allowed;opacity:.45;}
      .imu-drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:100%;padding:20px 16px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent);color:var(--dsw-alias-label-primary);font:inherit;text-align:center;cursor:pointer;transition:border-color 140ms ease,background-color 140ms ease;}
      .imu-drop:disabled{cursor:not-allowed;opacity:.55;}
      .imu-drop-glyph{display:block;margin-bottom:2px;color:var(--dsw-alias-brand-primary);}
      .imu-drop-title{font-size:13px;font-weight:500;line-height:1.5;}
      .imu-drop-hint{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5;}
      .imu-drop-formats{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.5;opacity:.88;}
      .imu-file-input{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;}
      .imu-upload{margin-top:12px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base);}
      .imu-upload-head{display:flex;align-items:center;justify-content:space-between;gap:12px;}
      .imu-upload-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-size:12px;}
      .imu-progress{height:6px;margin-top:10px;overflow:hidden;border-radius:999px;background:var(--dsw-alias-bg-layer-2);}
      .imu-progress>span{display:block;height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary);transition:width 180ms ease;}
      .imu-upload-pct{margin-top:6px;color:var(--dsw-alias-label-secondary);font-size:11px;font-variant-numeric:tabular-nums;text-align:right;}
      .imu-or{display:flex;align-items:center;gap:10px;margin:16px 0 12px;color:var(--dsw-alias-label-secondary);font-size:12px;}
      .imu-or::before,.imu-or::after{content:'';flex:1;height:1px;background:var(--dsw-alias-border-l1);}
      .imu-coverage-hint{margin:-8px 0 12px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;}
      .imu-check-row{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 45%,transparent);cursor:pointer;}
      .imu-check-row+.imu-check-row{margin-top:8px;}
      .imu-check-row:has(input:disabled){cursor:not-allowed;opacity:.62;}
      .imu-check-row input[type='checkbox']{flex:none;width:16px;height:16px;margin:2px 0 0;accent-color:var(--dsw-alias-brand-primary);cursor:pointer;}
      .imu-check-row input[type='checkbox']:disabled{cursor:not-allowed;}
      .imu-check-copy{display:flex;flex-direction:column;gap:2px;min-width:0;}
      .imu-check-title{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500;}
      .imu-check-hint{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;}
      .imu-url-form{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}
      .imu-input,.imu-select{height:34px;min-width:0;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;transition:border-color 140ms ease;}
      .imu-input{flex:1 1 200px;width:auto;}
      .imu-select{flex:0 0 auto;padding:0 7px;}
      .imu-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.8;}
      .imu-url-form .imu-btn{flex:0 0 auto;}
      .imu-btn{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 13px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;white-space:nowrap;cursor:pointer;transition:border-color 140ms ease,background-color 140ms ease,opacity 140ms ease;}
      .imu-btn:disabled{cursor:not-allowed;opacity:.5;}
      .imu-btn--primary{border-color:transparent;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);}
      .imu-btn--danger{height:30px;border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l1));background:transparent;color:var(--dsw-alias-state-error-primary);}
      .imu-link{display:inline-flex;align-items:center;padding:0;border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;line-height:1.5;cursor:pointer;white-space:nowrap;}
      .imu-link:disabled{cursor:not-allowed;opacity:.5;}
      .imu-note{margin:10px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;}
      .imu-note--error{color:var(--dsw-alias-state-error-primary);}
      .imu-remove-row{display:flex;justify-content:flex-end;margin-top:16px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l1);}
      .imu-field{display:flex;flex-direction:column;gap:8px;}
      .imu-field+.imu-field{margin-top:18px;}
      .imu-field-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;}
      .imu-field-label{font-size:13px;font-weight:500;}
      .imu-field-value{color:var(--dsw-alias-label-secondary);font-size:12px;font-variant-numeric:tabular-nums;}
      .imu-field input[type='range']{width:100%;height:20px;margin:0;accent-color:var(--dsw-alias-brand-primary);cursor:pointer;}
      .imu-field input[type='range']:disabled{cursor:not-allowed;opacity:.55;}
      .imu-field-hint{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;}
      .imu-footnote{margin:18px 2px 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;}
      .imu-page button:focus-visible,.imu-page input:focus-visible,.imu-page select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      @media (hover:hover){
        .imu-btn:hover:not(:disabled){border-color:var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-1));}
        .imu-btn--primary:hover:not(:disabled){opacity:.88;}
        .imu-btn--danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent);}
        .imu-drop:hover:not(:disabled),.imu-drop[data-drag='true']{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-base));}
        .imu-link:hover:not(:disabled){text-decoration:underline;}
        .imu-input:hover:not(:disabled),.imu-select:hover:not(:disabled){border-color:var(--dsw-alias-border-l2);}
        .imu-check-row:hover{border-color:var(--dsw-alias-border-l2);}
        .imu-check-row:has(input:disabled):hover{border-color:var(--dsw-alias-border-l1);}
      }
      @media (max-width:900px){
        .imu-grid{grid-template-columns:minmax(0,1fr);}
      }
      @container imu (max-width:900px){
        .imu-grid{grid-template-columns:minmax(0,1fr);}
      }
      @media (max-width:720px){
        .imu-head{flex-direction:column;gap:16px;}
        .imu-content{padding-left:20px;padding-right:20px;}
      }
      @container imu (max-width:720px){
        .imu-head{flex-direction:column;gap:16px;}
      }
      @media (prefers-reduced-motion:reduce){
        .imu-media-layer,.imu-preview .imu-media-layer{transition:none;}
        .imu-spinner{animation:none;}
        .imu-switch,.imu-switch::after,.imu-btn,.imu-drop,.imu-progress>span,.imu-input,.imu-select{transition:none;}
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
    };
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

    function disposeStore() {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      for (const timer of reconcileTimers) clearTimeout(timer);
      reconcileTimers = [];
    }

    return {
      inject: ['slots', 'locale', 'layout'],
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

    function MediaLayer({ source, appearance, onError }) {
      const url = sourceUrl(source);
      const [ready, setReady] = useState(false);
      const key = sourceKey(source);
      useEffect(() => {
        setReady(false);
      }, [key]);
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
          onReady: () => setReady(true),
        })
        : h('img', {
          className: 'imu-media',
          src: url,
          alt: '',
          'aria-hidden': true,
          draggable: false,
          decoding: 'async',
          onLoad: () => setReady(true),
          onError,
        }));
    }

    function BackgroundArt({ source, appearance, onError }) {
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

    function BackgroundIcon({ size }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        style: { display: 'block' },
      },
      h('rect', { x: 3.5, y: 5, width: 17, height: 14, rx: 2.5 }),
      h('circle', { cx: 8.5, cy: 10, r: 1.3, fill: 'currentColor', stroke: 'none' }),
      h('path', { d: 'M4.5 17.5 9.2 12.6l3.3 3.2 2.1-2 4.9 4.7' }));
    }

    function UploadGlyph() {
      return h('svg', {
        className: 'imu-drop-glyph',
        viewBox: '0 0 24 24',
        width: 22,
        height: 22,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('path', { d: 'M12 15V4.5' }),
      h('path', { d: 'm8 8 4-4 4 4' }),
      h('path', { d: 'M5 14v3.5A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5V14' }));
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

    function describeSource(source, tr) {
      if (!source || source.kind === 'none') return tr('none');
      const kind = source.type === 'video' ? tr('video') : tr('image');
      if (source.kind === 'url') return `${kind} · ${source.url}`;
      return `${kind} · ${source.label || tr('localFile')}`;
    }

    function PanelHeader({ tr, onBack }) {
      return h('header', { className: 'imu-head' },
        h('div', { className: 'imu-head-copy' },
          h('div', { className: 'imu-eyebrow' }, tr('eyebrow')),
          h('h1', { className: 'imu-title' }, tr('title')),
          h('p', { className: 'imu-subtitle' }, tr('subtitle'))),
        h('button', {
          type: 'button',
          className: 'imu-btn imu-btn--primary',
          onClick: () => {
            if (typeof onBack === 'function') onBack();
          },
        }, tr('backToChat')));
    }

    function BackgroundPanel({ t, onBack }) {
      const tr = (key, params) => (typeof t === 'function' ? t(key, params) : key);
      const snap = useImmersiveStore();
      const { status, state, saving, saveError } = snap;
      const [upload, setUpload] = useState({ phase: 'idle' });
      const [dragOver, setDragOver] = useState(false);
      const [url, setUrl] = useState('');
      const [urlType, setUrlType] = useState('image');
      const [urlError, setUrlError] = useState(false);
      const [previewFailed, setPreviewFailed] = useState(false);
      const [previewAttempt, setPreviewAttempt] = useState(0);
      const inputRef = useRef(null);
      const dropRef = useRef(null);
      const abortRef = useRef(null);
      const mountedRef = useRef(true);
      const urlPrefilledRef = useRef(false);
      const urlTypeTouchedRef = useRef(false);

      const source = state.source;
      const hasSource = source.kind !== 'none';
      const busy = upload.phase === 'uploading';
      const key = sourceKey(source);
      const percent = upload.phase === 'uploading' && upload.total > 0
        ? clamp(Math.round((upload.loaded / upload.total) * 100), 0, 100)
        : 0;
      const saveText = saving
        ? tr('saving')
        : saveError !== null
          ? errorMessage(saveError, 'saveError', tr)
          : tr('saved');

      useEffect(() => {
        mountedRef.current = true;
        return () => {
          mountedRef.current = false;
        };
      }, []);

      useEffect(() => {
        setPreviewFailed(false);
      }, [key]);

      useEffect(() => {
        if (urlPrefilledRef.current || state.source.kind !== 'url') return;
        urlPrefilledRef.current = true;
        setUrl(state.source.url);
        setUrlType(state.source.type);
      }, [state.source]);

      function startUpload(file) {
        if (busy || file === null || file === undefined) return;
        const mediaType = MEDIA_MIME[String(file.type || '').toLowerCase()];
        if (mediaType === undefined) {
          setUpload({ phase: 'error', code: 'unsupported_media_type' });
          return;
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          setUpload({ phase: 'error', code: 'upload_too_large' });
          return;
        }
        if (file.size === 0) {
          setUpload({ phase: 'error', code: 'empty_upload' });
          return;
        }
        const controller = new AbortController();
        abortRef.current = controller;
        setUpload({ phase: 'uploading', name: file.name || tr('localFile'), loaded: 0, total: file.size });
        setUrlError(false);
        setPreviewFailed(false);
        void startBackgroundUpload(file, {
          signal: controller.signal,
          onProgress: (progress) => {
            if (!mountedRef.current) return;
            setUpload((previous) => {
              if (previous.phase !== 'uploading') return previous;
              return {
                ...previous,
                loaded: progress.loaded,
                total: progress.total || previous.total,
              };
            });
          },
        }).then(() => {
          if (abortRef.current === controller) abortRef.current = null;
          if (!mountedRef.current) return;
          setUpload({ phase: 'idle' });
          setUrlType(mediaType);
          urlTypeTouchedRef.current = false;
        }).catch((error) => {
          if (abortRef.current === controller) abortRef.current = null;
          reconcileAfterUploadUncertainty();
          if (!mountedRef.current) return;
          if (error !== null && error !== undefined && error.code === 'aborted') {
            setUpload({ phase: 'idle' });
            return;
          }
          setUpload({ phase: 'error', code: errorCode(error, 'upload_failed') });
        });
      }

      function handleFile(event) {
        const files = event.target.files;
        const file = files !== null && files !== undefined ? files[0] : null;
        event.target.value = '';
        if (file !== null && file !== undefined) startUpload(file);
      }

      function handleDrop(event) {
        event.preventDefault();
        setDragOver(false);
        if (busy) return;
        const files = event.dataTransfer !== null && event.dataTransfer !== undefined
          ? event.dataTransfer.files
          : null;
        const file = files !== null && files !== undefined ? files[0] : null;
        if (file !== null && file !== undefined) startUpload(file);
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
          return;
        }
        setUrlError(false);
        setUpload({ phase: 'idle' });
        queuePatch({
          source: { kind: 'url', type: urlType, url: trimmed },
          enabled: true,
        }, 0);
      }

      function toggleEnabled() {
        if (!hasSource || busy) return;
        queuePatch({ enabled: !state.enabled }, 0);
      }

      function setCoverage(area, checked) {
        if (busy) return;
        const other = area === 'conversation' ? 'leftSidebar' : 'conversation';
        if (!checked && !state.coverage[other]) return;
        queuePatch({ coverage: { [area]: checked } }, 0);
      }

      function removeBackground() {
        if (busy) return;
        queuePatch({ source: { kind: 'none' }, enabled: false }, 0);
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          window.requestAnimationFrame(() => {
            if (dropRef.current !== null) dropRef.current.focus();
          });
        }
      }

      function retryPreview() {
        setPreviewFailed(false);
        setPreviewAttempt((value) => value + 1);
      }

      function updateAppearance(name, raw) {
        const value = Number(raw);
        if (!Number.isInteger(value)) return;
        queuePatch({ appearance: { [name]: value } }, 220);
      }

      if (status === 'error') {
        return h('div', { className: 'imu-page' },
          h('style', null, CSS),
          h('div', { className: 'imu-content' },
            h(PanelHeader, { tr, onBack }),
            h('div', { className: 'imu-card imu-center-card', role: 'alert' },
              h('div', { className: 'imu-center-title' }, tr('loadError')),
              h('button', {
                type: 'button',
                className: 'imu-btn',
                onClick: () => {
                  void loadState(true);
                },
              }, tr('retry')))));
      }

      if (status !== 'ready') {
        return h('div', { className: 'imu-page' },
          h('style', null, CSS),
          h('div', { className: 'imu-content' },
            h(PanelHeader, { tr, onBack }),
            h('div', { className: 'imu-card imu-center-card', role: 'status' },
              h('span', { className: 'imu-spinner', 'aria-hidden': true }),
              h('div', null, tr('loading')))));
      }

      return h('div', { className: 'imu-page' },
        h('style', null, CSS),
        h('div', { className: 'imu-content' },
          h(PanelHeader, { tr, onBack }),
          saveError !== null
            ? h('div', { className: 'imu-alert', role: 'alert' },
              h('span', null, errorMessage(saveError, 'saveError', tr)),
              h('button', { type: 'button', className: 'imu-link', onClick: retrySave }, tr('retry')))
            : null,
          h('div', { className: 'imu-grid' },
            h('section', {
              className: 'imu-card imu-preview-card',
              'aria-label': tr('previewLabel'),
            },
            h('div', { className: 'imu-preview' },
              hasSource
                ? h(BackgroundArt, {
                  key: `${key}:${previewAttempt}`,
                  source,
                  appearance: state.appearance,
                  onError: () => setPreviewFailed(true),
                })
                : h('div', { className: 'imu-empty' },
                  h(BackgroundIcon, { size: 30 }),
                  h('div', { className: 'imu-empty-title' }, tr('previewEmptyTitle')),
                  h('p', { className: 'imu-empty-body' }, tr('previewEmptyBody'))),
              previewFailed && hasSource
                ? h('div', { className: 'imu-preview-error', role: 'alert' },
                  h('span', null, tr('mediaFailed')),
                  h('button', {
                    type: 'button',
                    className: 'imu-link',
                    onClick: retryPreview,
                  }, tr('retry')))
                : null,
              hasSource
                ? h('span', { className: 'imu-preview-badge' }, tr('previewLabel'))
                : null),
            h('div', { className: 'imu-meta' },
              h('div', {
                className: 'imu-meta-info',
                title: describeSource(source, tr),
              }, h('span', null, `${tr('current')} · ${describeSource(source, tr)}`)),
              h('div', { className: 'imu-meta-side' },
                hasSource && !state.enabled
                  ? h('span', { className: 'imu-pill' }, tr('disabled'))
                  : null,
                h('span', {
                  className: saveError !== null ? 'imu-pill imu-pill--error' : 'imu-pill',
                  role: 'status',
                  'aria-live': 'polite',
                }, saveText)))),
            h('div', { className: 'imu-stack' },
              h('section', { className: 'imu-card' },
                h('h2', { className: 'imu-h2' }, tr('sourceTitle')),
                h('div', {
                  className: 'imu-switch-row',
                  'data-disabled': !hasSource || busy ? 'true' : 'false',
                },
                h('span', { className: 'imu-switch-label' }, tr('enabled')),
                h('button', {
                  type: 'button',
                  role: 'switch',
                  className: 'imu-switch',
                  'aria-checked': hasSource && state.enabled,
                  'aria-label': tr('enabled'),
                  disabled: !hasSource || busy,
                  onClick: toggleEnabled,
                })),
                h('input', {
                  ref: inputRef,
                  className: 'imu-file-input',
                  type: 'file',
                  accept: MEDIA_ACCEPT,
                  tabIndex: -1,
                  'aria-hidden': true,
                  onChange: handleFile,
                }),
                h('button', {
                  ref: dropRef,
                  type: 'button',
                  className: 'imu-drop',
                  disabled: busy,
                  'data-drag': dragOver ? 'true' : 'false',
                  onClick: () => {
                    if (!busy && inputRef.current !== null) inputRef.current.click();
                  },
                  onDragOver: (event) => {
                    event.preventDefault();
                    if (!busy) setDragOver(true);
                  },
                  onDragLeave: (event) => {
                    event.preventDefault();
                    setDragOver(false);
                  },
                  onDrop: handleDrop,
                },
                h(UploadGlyph),
                h('span', { className: 'imu-drop-title' }, tr('dropTitle')),
                h('span', { className: 'imu-drop-hint' }, tr('dropHint')),
                h('span', { className: 'imu-drop-formats' }, tr('dropFormats'))),
                busy
                  ? h('div', { className: 'imu-upload' },
                    h('div', { className: 'imu-upload-head' },
                      h('span', {
                        id: 'imu-upload-label',
                        className: 'imu-upload-name',
                        title: upload.name,
                      }, tr('uploading', { name: upload.name })),
                      h('button', {
                        type: 'button',
                        className: 'imu-link',
                        onClick: () => {
                          if (abortRef.current !== null) abortRef.current.abort();
                          reconcileAfterUploadUncertainty();
                        },
                      }, tr('cancel'))),
                    h('div', {
                      className: 'imu-progress',
                      role: 'progressbar',
                      'aria-labelledby': 'imu-upload-label',
                      'aria-valuemin': 0,
                      'aria-valuemax': 100,
                      'aria-valuenow': percent,
                    }, h('span', { style: { width: `${percent}%` } })),
                    h('div', { className: 'imu-upload-pct' }, `${percent}%`))
                  : upload.phase === 'error'
                    ? h('p', { className: 'imu-note imu-note--error', role: 'alert' },
                      errorMessage(upload.code, 'uploadFailed', tr))
                    : null,
                h('div', { className: 'imu-or', role: 'separator' }, tr('or')),
                h('form', { className: 'imu-url-form', onSubmit: applyLink },
                  h('input', {
                    className: 'imu-input',
                    type: 'text',
                    inputMode: 'url',
                    spellCheck: false,
                    autoComplete: 'off',
                    value: url,
                    disabled: busy,
                    placeholder: tr('urlPlaceholder'),
                    'aria-label': tr('urlPlaceholder'),
                    'aria-invalid': urlError ? 'true' : undefined,
                    'aria-describedby': urlError ? 'imu-url-error' : undefined,
                    onChange: handleUrlChange,
                  }),
                  h('select', {
                    className: 'imu-select',
                    value: urlType,
                    disabled: busy,
                    'aria-label': tr('urlTypeLabel'),
                    onChange: (event) => {
                      urlTypeTouchedRef.current = true;
                      setUrlType(event.target.value);
                    },
                  },
                  h('option', { value: 'image' }, tr('urlTypeImage')),
                  h('option', { value: 'video' }, tr('urlTypeVideo'))),
                  h('button', {
                    type: 'submit',
                    className: 'imu-btn',
                    disabled: busy || url.trim() === '',
                  }, tr('applyLink'))),
                urlError
                  ? h('p', {
                    id: 'imu-url-error',
                    className: 'imu-note imu-note--error',
                    role: 'alert',
                  }, tr('invalidUrl'))
                  : null,
                hasSource
                  ? h('div', { className: 'imu-remove-row' },
                    h('button', {
                      type: 'button',
                      className: 'imu-btn imu-btn--danger',
                      disabled: busy,
                      onClick: removeBackground,
                    }, tr('remove')))
                  : null),
              h('section', { className: 'imu-card' },
                h('h2', { className: 'imu-h2' }, tr('coverageTitle')),
                h('p', { className: 'imu-coverage-hint' }, tr('coverageHint')),
                h('label', { className: 'imu-check-row' },
                  h('input', {
                    type: 'checkbox',
                    checked: state.coverage.conversation,
                    disabled: busy || (
                      state.coverage.conversation
                      && !state.coverage.leftSidebar
                    ),
                    onChange: (event) => setCoverage('conversation', event.target.checked),
                  }),
                  h('span', { className: 'imu-check-copy' },
                    h('span', { className: 'imu-check-title' }, tr('coverageConversation')),
                    h('span', { className: 'imu-check-hint' }, tr('coverageConversationHint')))),
                h('label', { className: 'imu-check-row' },
                  h('input', {
                    type: 'checkbox',
                    checked: state.coverage.leftSidebar,
                    disabled: busy || (
                      state.coverage.leftSidebar && !state.coverage.conversation
                    ),
                    onChange: (event) => setCoverage('leftSidebar', event.target.checked),
                  }),
                  h('span', { className: 'imu-check-copy' },
                    h('span', { className: 'imu-check-title' }, tr('coverageSidebar')),
                    h('span', { className: 'imu-check-hint' }, tr('coverageSidebarHint'))))),
              h('section', { className: 'imu-card' },
                h('h2', { className: 'imu-h2' }, tr('lookTitle')),
                h('div', { className: 'imu-field' },
                  h('div', { className: 'imu-field-head' },
                    h('label', { className: 'imu-field-label', htmlFor: 'imu-scrim' }, tr('scrimLabel')),
                    h('span', { className: 'imu-field-value' }, `${state.appearance.scrim}%`)),
                  h('input', {
                    id: 'imu-scrim',
                    type: 'range',
                    min: 0,
                    max: 90,
                    step: 1,
                    value: state.appearance.scrim,
                    disabled: busy,
                    'aria-describedby': 'imu-scrim-hint',
                    onChange: (event) => updateAppearance('scrim', event.target.value),
                  }),
                  h('p', { id: 'imu-scrim-hint', className: 'imu-field-hint' }, tr('scrimHint'))),
                h('div', { className: 'imu-field' },
                  h('div', { className: 'imu-field-head' },
                    h('label', { className: 'imu-field-label', htmlFor: 'imu-blur' }, tr('blurLabel')),
                    h('span', { className: 'imu-field-value' }, `${state.appearance.blur}px`)),
                  h('input', {
                    id: 'imu-blur',
                    type: 'range',
                    min: 0,
                    max: 24,
                    step: 1,
                    value: state.appearance.blur,
                    disabled: busy,
                    'aria-describedby': 'imu-blur-hint',
                    onChange: (event) => updateAppearance('blur', event.target.value),
                  }),
                  h('p', { id: 'imu-blur-hint', className: 'imu-field-hint' }, tr('blurHint'))),
                h('p', { className: 'imu-note' }, tr('videoHint'))))),
          h('p', { className: 'imu-footnote' }, tr('privacy'))));
    }
  },
});
