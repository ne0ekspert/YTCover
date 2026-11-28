(() => {
  const surfaces = [
    'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer',
    'ytd-watch-flexy :is(#related, ytd-watch-next-secondary-results-renderer)',
  ].join(', ');

  const cards = [
    'ytd-rich-grid-media',
    'ytd-compact-video-renderer',
    'ytd-compact-autoplay-renderer',
    'yt-lockup-view-model:has(a[href^="/watch?"])',
  ].join(', ');

  const titles = [
    '#video-title',
    '#video-title-link',
    '.yt-lockup-metadata-view-model__title',
    '.yt-lockup-metadata-view-model-wiz__title',
    '.ytLockupMetadataViewModelTitle',
  ].join(', ');

  const metadataRows = [
    '.yt-content-metadata-view-model__metadata-row',
    '.yt-content-metadata-view-model-wiz__metadata-row',
    '.ytContentMetadataViewModelMetadataRow',
  ].join(', ');

  const metadataText = [
    '.yt-content-metadata-view-model__metadata-text',
    '.yt-content-metadata-view-model-wiz__metadata-text',
    '.ytContentMetadataViewModelMetadataText',
  ].join(', ');

  const uploaders = [
    'ytd-channel-name',
    '#channel-name',
    `yt-content-metadata-view-model :is(${metadataRows}):first-child :is(${metadataText}):first-child`,
  ].join(', ');

  const thumbnails = [
    'ytd-thumbnail',
    'a.yt-lockup-view-model__content-image',
    'a.yt-lockup-view-model-wiz__content-image',
    'a.ytLockupViewModelContentImage',
    'yt-thumbnail-view-model',
  ].join(', ');

  const coverMarkers = '[data-ytcover-text], [data-ytcover-thumbnail], [data-ytcover-tooltip]';
  const originalTooltips = new WeakMap();
  const originalText = new WeakMap();
  const encoder = new TextEncoder();
  const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const letter = /^\p{Letter}/u;
  const latinOrCyrillic = /^[\p{Script=Latin}\p{Script=Cyrillic}]/u;
  const cjk = /^[\p{Script_Extensions=Han}\p{Script_Extensions=Hiragana}\p{Script_Extensions=Katakana}\p{Script_Extensions=Hangul}\p{Script_Extensions=Bopomofo}]/u;
  const fullwidthLatin = /^[\uFF21-\uFF3A\uFF41-\uFF5A]/u;
  const halfwidthCjk = /^[\uFF66-\uFFDC]/u;

  function blockWidth(character) {
    if (!letter.test(character)) return 0;
    if (fullwidthLatin.test(character)) return 2;
    if (latinOrCyrillic.test(character) || halfwidthCjk.test(character)) return 1;
    return cjk.test(character) ? 2 : 0;
  }

  let settings = {};
  let textStyles = { coverTitles: 'blocks', coverUploaders: 'blocks' };
  const decoders = {};

  function renderBlocks(text) {
    const fragment = document.createDocumentFragment();
    let plainText = '';
    for (const { segment } of graphemes.segment(text)) {
      const width = blockWidth(segment);
      if (!width) {
        plainText += segment;
        continue;
      }

      if (plainText) fragment.append(plainText);
      plainText = '';

      const block = document.createElement('span');
      block.className = width === 2 ? 'ytcover-block ytcover-block-wide' : 'ytcover-block';
      block.textContent = segment;
      fragment.append(block);
    }

    if (!fragment.firstChild) return null;
    if (plainText) fragment.append(plainText);
    return fragment;
  }

  function garbleText(text, decoder) {
    let letters = '';
    let result = '';

    function decodeLetters() {
      if (!letters) return;
      result += decoder.decode(encoder.encode(letters)).replace(/[\p{Cc}\p{Cf}]/gu, '\uFFFD');
      letters = '';
    }

    for (const { segment } of graphemes.segment(text)) {
      if (blockWidth(segment)) {
        letters += segment;
      } else {
        decodeLetters();
        result += segment;
      }
    }
    decodeLetters();
    return result === text ? null : result;
  }

  function coverText(node, feature) {
    const decoder = decoders[feature];
    const output = decoder ? garbleText(node.data, decoder) : renderBlocks(node.data);
    if (output === null) return;

    const wrapper = document.createElement('span');
    wrapper.dataset.ytcoverText = feature;
    originalText.set(wrapper, node);

    if (decoder) {
      const visual = document.createElement('span');
      visual.setAttribute('aria-hidden', 'true');
      visual.textContent = output;
      const source = document.createElement('span');
      source.className = 'ytcover-source';
      wrapper.append(source, visual);
      node.replaceWith(wrapper);
      source.append(node);
    } else {
      wrapper.append(output);
      node.replaceWith(wrapper);
    }
  }

  function hideTooltip(element, feature) {
    const title = element.getAttribute('title');
    let tooltip = originalTooltips.get(element);
    if (!tooltip) {
      if (title === null) return;
      tooltip = { title, features: new Set() };
      originalTooltips.set(element, tooltip);
      element.setAttribute('data-ytcover-tooltip', '');
    }

    tooltip.features.add(feature);
    if (title !== null) {
      tooltip.title = title;
      element.removeAttribute('title');
    }
  }

  function restoreElement(element, activeFeatures, changedStyles) {
    const source = originalText.get(element);
    if (source) {
      const feature = element.dataset.ytcoverText;
      if (!activeFeatures[feature] || changedStyles?.has(feature)) element.replaceWith(source);
      return;
    }

    if (!activeFeatures.coverThumbnails) element.removeAttribute('data-ytcover-thumbnail');
    const tooltip = originalTooltips.get(element);
    if (!tooltip) return;

    for (const feature of tooltip.features) {
      if (!activeFeatures[feature]) tooltip.features.delete(feature);
    }
    if (tooltip.features.size) return;

    if (!element.hasAttribute('title')) element.setAttribute('title', tooltip.title);
    originalTooltips.delete(element);
    element.removeAttribute('data-ytcover-tooltip');
  }

  function restoreCovers(root, activeFeatures = {}, changedStyles) {
    for (const element of root.querySelectorAll(coverMarkers)) restoreElement(element, activeFeatures, changedStyles);
    if (root.nodeType === Node.ELEMENT_NODE && root.matches(coverMarkers)) restoreElement(root, activeFeatures, changedStyles);
  }

  function coverTextTargets(card, textTargets, feature) {
    for (const target of card.querySelectorAll(textTargets)) {
      if (target.parentElement.closest(textTargets)) continue;

      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement.closest('[data-ytcover-text], yt-icon, yt-badge-view-model, script, style')) {
          textNodes.push(node);
        }
      }
      for (const node of textNodes) coverText(node, feature);

      for (let element = target; element !== card; element = element.parentElement) {
        hideTooltip(element, feature);
      }
      hideTooltip(card, feature);
      for (const descendant of target.querySelectorAll('[title]')) {
        hideTooltip(descendant, feature);
      }
    }
  }

  function coverCard(card) {
    if (!card.isConnected || !card.closest(surfaces)) return;

    if (settings.coverThumbnails) {
      for (const thumbnail of card.querySelectorAll(thumbnails)) {
        if (!thumbnail.parentElement.closest(thumbnails)) {
          thumbnail.setAttribute('data-ytcover-thumbnail', '');
        }
      }
    }

    if (settings.coverTitles) coverTextTargets(card, titles, 'coverTitles');
    if (settings.coverUploaders) coverTextTargets(card, uploaders, 'coverUploaders');
  }

  function collectCards(node, pending) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!element) return;

    const card = element.closest(cards);
    if (card) pending.add(card);
    if (node.nodeType === Node.ELEMENT_NODE) {
      for (const descendant of element.querySelectorAll(cards)) pending.add(descendant);
    }
  }

  function restoreRemovedCovers(records) {
    for (const record of records) {
      for (const node of record.removedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE && !node.isConnected) restoreCovers(node);
      }
    }
  }

  const observer = new MutationObserver((records) => {
    restoreRemovedCovers(records);
    const pending = new Set();
    for (const record of records) {
      const target = record.target.nodeType === Node.ELEMENT_NODE
        ? record.target
        : record.target.parentElement;
      const card = target?.closest(cards);
      if (card) pending.add(card);
      if (record.type === 'characterData') {
        const wrapper = target?.closest('[data-ytcover-text]');
        if (wrapper && originalText.get(wrapper) === record.target) wrapper.replaceWith(record.target);
      }
      for (const node of record.addedNodes) collectCards(node, pending);
      if (record.type === 'attributes' && record.attributeName === 'page-subtype') {
        collectCards(record.target, pending);
      }
    }
    for (const card of pending) coverCard(card);
    observer.takeRecords();
  });

  function applySettings(nextSettings, nextStyles = textStyles) {
    const changedStyles = new Set(Object.keys(nextStyles).filter(key => textStyles[key] !== nextStyles[key]));
    if (!changedStyles.size && ytcoverSettings.keys.every(key => settings[key] === nextSettings[key])) return;
    settings = nextSettings;
    textStyles = nextStyles;
    for (const feature of changedStyles) {
      const style = textStyles[feature];
      decoders[feature] = style === 'blocks' ? undefined : new TextDecoder(style);
    }

    const pending = observer.takeRecords();
    observer.disconnect();
    restoreRemovedCovers(pending);
    restoreCovers(document, settings, changedStyles);
    if (!Object.values(settings).some(Boolean)) return;

    observer.observe(document, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['href', 'page-subtype', 'title'],
    });
    for (const card of document.querySelectorAll(cards)) coverCard(card);
    observer.takeRecords();
  }

  ytcoverSettings.watch(({ coverEnabled, titleStyle, uploaderStyle, ...features }) => {
    applySettings(coverEnabled ? features : {}, { coverTitles: titleStyle, coverUploaders: uploaderStyle });
  }).catch(() => {
    applySettings(Object.fromEntries(ytcoverSettings.keys.map(key => [key, true])));
  });
})();
