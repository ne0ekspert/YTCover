const controls = document.querySelectorAll('input[role="switch"], select');
const status = document.querySelector('#status');
const saving = new Set();
let savedSettings;

const { blocks, ...encodings } = ytcoverSettings.textStyles;
for (const select of document.querySelectorAll('select')) {
  const group = document.createElement('optgroup');
  group.label = 'Garbled text encoding';
  for (const [value, label] of Object.entries(encodings)) group.append(new Option(label, value));
  select.append(new Option(blocks, 'blocks'), group);
}

function showValue(control, value) {
  if (control.type === 'checkbox') control.checked = value;
  else control.value = value;
}

ytcoverSettings.watch(settings => {
  savedSettings = settings;
  for (const control of controls) {
    showValue(control, settings[control.name]);
    control.disabled = saving.has(control);
  }
}).catch(() => {
  status.textContent = 'Could not load settings. Reopen the popup to try again.';
});

for (const control of controls) {
  control.addEventListener('change', async () => {
    saving.add(control);
    control.disabled = true;
    status.textContent = '';

    try {
      const value = control.type === 'checkbox' ? control.checked : control.value;
      await chrome.storage.local.set({ [control.name]: value });
    } catch {
      showValue(control, savedSettings[control.name]);
      status.textContent = 'Could not save the setting. Try changing it again.';
    } finally {
      saving.delete(control);
      control.disabled = false;
    }
  });
}
