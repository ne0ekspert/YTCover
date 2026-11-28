const ytcoverSettings = (() => {
  const keys = ['coverTitles', 'coverUploaders', 'coverThumbnails'];
  const textStyles = {
    blocks: 'Blocks',
    'utf-16le': 'UTF-16LE',
    'windows-1252': 'Windows-1252',
    'windows-1251': 'Windows-1251',
    shift_jis: 'Shift_JIS',
    gbk: 'GBK',
    'euc-kr': 'EUC-KR',
  };
  const storageKeys = ['enabled', 'coverEnabled', 'textStyle', 'titleStyle', 'uploaderStyle', ...keys];

  function validTextStyle(value) {
    return typeof value === 'string' && Object.hasOwn(textStyles, value);
  }

  async function watch(onChange) {
    const stored = {};
    let loaded = false;

    function publish() {
      const settings = Object.fromEntries(keys.map(key => [key, (stored[key] ?? stored.enabled) !== false]));
      settings.coverEnabled = stored.coverEnabled !== false;
      const previousStyle = validTextStyle(stored.textStyle) ? stored.textStyle : 'blocks';
      settings.titleStyle = validTextStyle(stored.titleStyle) ? stored.titleStyle : previousStyle;
      settings.uploaderStyle = validTextStyle(stored.uploaderStyle) ? stored.uploaderStyle : previousStyle;
      onChange(settings);
    }

    chrome.storage.local.onChanged.addListener(changes => {
      const changedKeys = storageKeys.filter(key => Object.hasOwn(changes, key));
      for (const key of changedKeys) stored[key] = changes[key].newValue;
      if (loaded && changedKeys.length) publish();
    });

    const initial = await chrome.storage.local.get(storageKeys);
    Object.assign(stored, { ...initial, ...stored });
    loaded = true;
    publish();
  }

  return { keys, textStyles, watch };
})();
