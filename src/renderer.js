const editor = document.getElementById('editor');
const statusLabel = document.getElementById('status');
const openBtn = document.getElementById('openBtn');
const saveFileBtn = document.getElementById('saveFileBtn');
const clearBtn = document.getElementById('clearBtn');
const hideBtn = document.getElementById('hideBtn');

let saveTimer;
let lastSavedHtml = '';
let selectedImageBlock = null;

function setStatus(text) {
  statusLabel.textContent = text;
}

function placeCaretAtEnd(element) {
  element.focus();
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function clearImageSelection() {
  if (selectedImageBlock) {
    selectedImageBlock.classList.remove('selected');
    selectedImageBlock = null;
  }
}

function selectImageBlock(block) {
  clearImageSelection();
  selectedImageBlock = block;
  block.classList.add('selected');
}

function createImageBlock(src) {
  const figure = document.createElement('figure');
  figure.className = 'image-block';
  figure.contentEditable = 'false';

  const image = document.createElement('img');
  image.src = src;
  image.alt = 'pasted image';
  image.draggable = false;

  const remove = document.createElement('button');
  remove.className = 'image-remove';
  remove.type = 'button';
  remove.title = '删除图片';
  remove.textContent = '删除';

  figure.append(image, remove);
  return figure;
}

function insertNode(node) {
  editor.focus();
  const selection = window.getSelection();
  if (!selection.rangeCount) {
    placeCaretAtEnd(editor);
  }

  const range = window.getSelection().getRangeAt(0);
  range.deleteContents();
  range.insertNode(node);

  const spacer = document.createElement('p');
  spacer.append(document.createElement('br'));
  node.after(spacer);

  range.setStart(spacer, 0);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

function normalizeImages() {
  const images = Array.from(editor.querySelectorAll('img'));

  for (const image of images) {
    if (image.closest('.image-block')) continue;
    const block = createImageBlock(image.src);
    image.replaceWith(block);
  }
}

function scheduleSave() {
  setStatus('保存中...');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 350);
}

async function saveNow() {
  normalizeImages();
  const html = editor.innerHTML;
  if (html === lastSavedHtml) {
    setStatus('已保存');
    return;
  }

  try {
    await window.stickyNote.save({ html });
    lastSavedHtml = html;
    setStatus('已保存');
  } catch {
    setStatus('保存失败');
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handlePaste(event) {
  const items = Array.from(event.clipboardData?.items ?? []);
  const imageItems = items.filter((item) => item.type.startsWith('image/'));

  if (!imageItems.length) {
    scheduleSave();
    return;
  }

  event.preventDefault();

  for (const item of imageItems) {
    const file = item.getAsFile();
    if (!file) continue;
    const dataUrl = await readFileAsDataUrl(file);
    insertNode(createImageBlock(dataUrl));
  }

  scheduleSave();
}

function removeSelectedImage() {
  if (!selectedImageBlock) return false;

  const nextFocus = selectedImageBlock.nextElementSibling ?? selectedImageBlock.previousElementSibling;
  selectedImageBlock.remove();
  selectedImageBlock = null;
  scheduleSave();

  if (nextFocus) {
    const range = document.createRange();
    range.selectNodeContents(nextFocus);
    range.collapse(false);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  return true;
}

async function init() {
  const note = await window.stickyNote.load();
  editor.innerHTML = note.html || '';
  normalizeImages();
  lastSavedHtml = editor.innerHTML;
  setStatus('已保存');
  placeCaretAtEnd(editor);
}

editor.addEventListener('input', () => {
  normalizeImages();
  scheduleSave();
});
editor.addEventListener('paste', handlePaste);
editor.addEventListener('drop', scheduleSave);

editor.addEventListener('click', (event) => {
  const removeButton = event.target.closest('.image-remove');
  if (removeButton) {
    removeButton.closest('.image-block')?.remove();
    clearImageSelection();
    scheduleSave();
    editor.focus();
    return;
  }

  const imageBlock = event.target.closest('.image-block');
  if (imageBlock) {
    selectImageBlock(imageBlock);
    return;
  }

  clearImageSelection();
});

openBtn.addEventListener('click', async () => {
  await saveNow();
  const result = await window.stickyNote.importFile();
  if (result?.canceled) return;

  editor.innerHTML = result.note?.html || '';
  normalizeImages();
  lastSavedHtml = editor.innerHTML;
  setStatus('已打开');
  placeCaretAtEnd(editor);
});

saveFileBtn.addEventListener('click', async () => {
  await saveNow();
  const result = await window.stickyNote.exportFile({ html: editor.innerHTML });
  setStatus(result?.canceled ? '已取消' : '已导出');
});

clearBtn.addEventListener('click', () => {
  editor.innerHTML = '';
  clearImageSelection();
  scheduleSave();
  editor.focus();
});

hideBtn.addEventListener('click', () => {
  saveNow().finally(() => window.stickyNote.hide());
});

window.addEventListener('beforeunload', saveNow);
window.addEventListener('keydown', (event) => {
  if ((event.key === 'Delete' || event.key === 'Backspace') && removeSelectedImage()) {
    event.preventDefault();
    return;
  }

  if (event.key === 'Escape') {
    saveNow().finally(() => window.stickyNote.hide());
  }
});

window.stickyNote.onFocusEditor(() => {
  placeCaretAtEnd(editor);
});

window.stickyNote.onSaveNow(() => {
  saveNow();
});

init();
