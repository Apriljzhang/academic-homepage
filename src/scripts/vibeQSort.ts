import { vibeQSetVersion } from '../data/createUseInvestigateQSet';

type Statement = { id: number; domain: number; en: string; zh: string };
type Category = 'negative' | 'neutral' | 'positive';

const categories: Category[] = ['negative', 'neutral', 'positive'];
const parseJson = <T>(id: string): T => JSON.parse(document.getElementById(id)?.textContent || '[]') as T;
const statements = parseJson<Statement[]>('vqs-statements');
const endpoint = 'https://qcxoaunjepuppqdvknuo.supabase.co/functions/v1/vibe-q-sort';
const draftKey = `vibe-q-sort-${vibeQSetVersion}`;

const bank = document.querySelector<HTMLElement>('[data-vqs-bank]');
const gridStage = document.querySelector<HTMLElement>('[data-vqs-grid-stage]');
const continueButton = document.querySelector<HTMLButtonElement>('[data-vqs-continue]');
const count = document.querySelector<HTMLElement>('[data-vqs-count]');
const presortCount = document.querySelector<HTMLElement>('[data-vqs-presort-count]');
const selectedLabel = document.querySelector<HTMLElement>('[data-vqs-selected]');
const presortFeedback = document.querySelector<HTMLElement>('[data-vqs-presort-feedback]');
const sortFeedback = document.querySelector<HTMLElement>('[data-vqs-sort-feedback]');
const submitStatus = document.querySelector<HTMLElement>('[data-vqs-submit-status]');
let selectedCard: HTMLElement | null = null;
let draggedCard: HTMLElement | null = null;

const cards = () => Array.from(document.querySelectorAll<HTMLElement>('[data-vqs-card]'));
const slots = () => Array.from(document.querySelectorAll<HTMLElement>('[data-vqs-slot]'));
const pileCards = (category: Category, stage: 'presort' | 'grid') => document.querySelector<HTMLElement>(stage === 'presort' ? `[data-vqs-pile-cards="${category}"]` : `[data-vqs-grid-pile-cards="${category}"]`);
const columnSlots = (column: HTMLElement) => Array.from(column.querySelectorAll<HTMLElement>('[data-vqs-slot]'));
const columnCards = (column: HTMLElement) => columnSlots(column).flatMap((slot) => {
  const card = slot.querySelector<HTMLElement>('[data-vqs-card]');
  return card ? [card] : [];
});
const categoryForScore = (score: number): Category => score < 0 ? 'negative' : score > 0 ? 'positive' : 'neutral';
const positionMap = () => Object.fromEntries(cards().map((card) => [card.dataset.vqsCard || '', card.closest<HTMLElement>('[data-score]')?.dataset.score ?? null]));
const categoryMap = () => Object.fromEntries(cards().map((card) => [card.dataset.vqsCard || '', card.dataset.vqsCategory ?? null]));

function resetSlot(slot: HTMLElement) {
  slot.textContent = 'Place';
  slot.setAttribute('aria-label', `Position ${Number(slot.dataset.slotIndex) + 1} at score ${slot.dataset.score}`);
}

function renderColumn(column: HTMLElement, orderedCards: HTMLElement[]) {
  const targetSlots = columnSlots(column);
  targetSlots.forEach(resetSlot);
  orderedCards.slice(0, targetSlots.length).forEach((card, index) => {
    const slot = targetSlots[index];
    slot.textContent = '';
    slot.append(card);
    slot.setAttribute('aria-label', `Card ${card.dataset.vqsCard} at score ${slot.dataset.score}, position ${index + 1}`);
  });
}

function setSelected(card: HTMLElement | null) {
  cards().forEach((item) => item.setAttribute('aria-pressed', String(item === card)));
  selectedCard = card;
  if (selectedLabel) selectedLabel.textContent = card ? `Card ${card.dataset.vqsCard} selected · choose a pile or grid position` : 'No card selected';
}

function updateProgress() {
  const categorised = cards().filter((card) => categories.includes(card.dataset.vqsCategory as Category)).length;
  const placed = slots().filter((slot) => slot.querySelector('[data-vqs-card]')).length;
  if (presortCount) presortCount.textContent = `${categorised} / ${statements.length} categorised`;
  if (count) count.textContent = `${placed} / ${statements.length} placed`;
  categories.forEach((category) => {
    const total = cards().filter((card) => card.dataset.vqsCategory === category).length;
    const waiting = cards().filter((card) => card.dataset.vqsCategory === category && !card.closest('[data-vqs-slot]')).length;
    const presortLabel = document.querySelector<HTMLElement>(`[data-vqs-pile-count="${category}"]`);
    const gridLabel = document.querySelector<HTMLElement>(`[data-vqs-grid-pile-count="${category}"]`);
    if (presortLabel) presortLabel.textContent = `${total} categorised`;
    if (gridLabel) gridLabel.textContent = `${waiting} waiting`;
  });
  if (continueButton) continueButton.disabled = categorised !== statements.length;
  if (presortFeedback) presortFeedback.textContent = categorised === statements.length ? 'All statements are in three piles. Continue to the Q-sort grid.' : '';
  if (sortFeedback) sortFeedback.textContent = placed === statements.length ? 'All cards are placed. Review the extremes before submitting.' : '';
}

function moveToCategory(card: HTMLElement, category: Category, stage: 'presort' | 'grid') {
  const sourceColumn = card.closest<HTMLElement>('.vqs-column');
  const remainingSourceCards = sourceColumn ? columnCards(sourceColumn).filter((item) => item !== card) : [];
  card.dataset.vqsCategory = category;
  pileCards(category, stage)?.append(card);
  if (sourceColumn) renderColumn(sourceColumn, remainingSourceCards);
  setSelected(null);
  updateProgress();
}

function returnToBank(card: HTMLElement) {
  const sourceColumn = card.closest<HTMLElement>('.vqs-column');
  const remainingSourceCards = sourceColumn ? columnCards(sourceColumn).filter((item) => item !== card) : [];
  delete card.dataset.vqsCategory;
  bank?.append(card);
  if (sourceColumn) renderColumn(sourceColumn, remainingSourceCards);
  setSelected(null);
  updateProgress();
}

function placeCard(card: HTMLElement, slot: HTMLElement) {
  if (!card.dataset.vqsCategory) return;
  const targetColumn = slot.closest<HTMLElement>('.vqs-column');
  if (!targetColumn) return;
  const sourceColumn = card.closest<HTMLElement>('.vqs-column');
  const targetIndex = Number(slot.dataset.slotIndex);

  if (sourceColumn === targetColumn) {
    const reordered = columnCards(targetColumn).filter((item) => item !== card);
    reordered.splice(Math.min(targetIndex, reordered.length), 0, card);
    renderColumn(targetColumn, reordered);
  } else {
    const sourceSlot = card.closest<HTMLElement>('[data-vqs-slot]');
    const sourceIndex = sourceSlot ? Number(sourceSlot.dataset.slotIndex) : 0;
    const sourceCards = sourceColumn ? columnCards(sourceColumn).filter((item) => item !== card) : [];
    const targetCards = columnCards(targetColumn).filter((item) => item !== card);
    targetCards.splice(Math.min(targetIndex, targetCards.length), 0, card);
    const overflow = targetCards.length > columnSlots(targetColumn).length ? targetCards.pop() ?? null : null;
    if (sourceColumn && overflow) sourceCards.splice(Math.min(sourceIndex, sourceCards.length), 0, overflow);
    renderColumn(targetColumn, targetCards);
    if (sourceColumn) renderColumn(sourceColumn, sourceCards);
    else if (overflow) moveToCategory(overflow, overflow.dataset.vqsCategory as Category, 'grid');
  }

  setSelected(null);
  updateProgress();
}

function openGrid(scroll = true) {
  if (cards().some((card) => !card.dataset.vqsCategory)) return;
  gridStage?.removeAttribute('hidden');
  categories.forEach((category) => {
    const target = pileCards(category, 'grid');
    cards().filter((card) => card.dataset.vqsCategory === category && !card.closest('[data-vqs-slot]')).forEach((card) => target?.append(card));
  });
  if (scroll) gridStage?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  updateProgress();
}

function restartGridFromPiles() {
  if (slots().some((slot) => slot.querySelector('[data-vqs-card]')) && !window.confirm('Return all grid cards to the three piles and restart the grid?')) return;
  categories.forEach((category) => {
    const target = pileCards(category, 'presort');
    cards().filter((card) => card.dataset.vqsCategory === category).forEach((card) => target?.append(card));
  });
  slots().forEach(resetSlot);
  gridStage?.setAttribute('hidden', '');
  document.querySelector('.vqs-presort')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setSelected(null);
  updateProgress();
  saveDraft(false);
}

cards().forEach((card) => {
  card.addEventListener('click', (event) => {
    event.stopPropagation();
    setSelected(selectedCard === card ? null : card);
  });
  card.addEventListener('dragstart', () => { draggedCard = card; card.classList.add('is-dragging'); });
  card.addEventListener('dragend', () => {
    draggedCard = null;
    card.classList.remove('is-dragging');
    document.querySelectorAll<HTMLElement>('.is-over').forEach((node) => node.classList.remove('is-over'));
  });
  card.addEventListener('dblclick', () => {
    const category = card.dataset.vqsCategory as Category | undefined;
    if (!category || gridStage?.hasAttribute('hidden')) returnToBank(card);
    else moveToCategory(card, category, 'grid');
  });
});

document.querySelectorAll<HTMLElement>('[data-vqs-pile], [data-vqs-grid-pile]').forEach((pile) => {
  const category = (pile.dataset.vqsPile || pile.dataset.vqsGridPile) as Category;
  const stage = pile.hasAttribute('data-vqs-grid-pile') ? 'grid' : 'presort';
  const placeSelected = () => { if (selectedCard) moveToCategory(selectedCard, category, stage); };
  pile.addEventListener('click', placeSelected);
  pile.addEventListener('keydown', (event) => { if ((event.key === 'Enter' || event.key === ' ') && selectedCard) { event.preventDefault(); placeSelected(); } });
  pile.addEventListener('dragover', (event) => { event.preventDefault(); pile.classList.add('is-over'); });
  pile.addEventListener('dragleave', () => pile.classList.remove('is-over'));
  pile.addEventListener('drop', (event) => { event.preventDefault(); pile.classList.remove('is-over'); if (draggedCard) moveToCategory(draggedCard, category, stage); });
});

slots().forEach((slot) => {
  slot.addEventListener('click', () => { if (selectedCard) placeCard(selectedCard, slot); });
  slot.addEventListener('keydown', (event) => { if ((event.key === 'Enter' || event.key === ' ') && selectedCard) { event.preventDefault(); placeCard(selectedCard, slot); } });
  slot.addEventListener('dragover', (event) => { event.preventDefault(); slot.classList.add('is-over'); });
  slot.addEventListener('dragleave', () => slot.classList.remove('is-over'));
  slot.addEventListener('drop', (event) => { event.preventDefault(); slot.classList.remove('is-over'); if (draggedCard) placeCard(draggedCard, slot); });
});

bank?.addEventListener('dragover', (event) => { if (gridStage?.hasAttribute('hidden')) event.preventDefault(); });
bank?.addEventListener('drop', (event) => { event.preventDefault(); if (draggedCard && gridStage?.hasAttribute('hidden')) returnToBank(draggedCard); });
continueButton?.addEventListener('click', () => openGrid());
document.querySelector('[data-vqs-edit-presort]')?.addEventListener('click', restartGridFromPiles);

function collectSort() {
  return slots().flatMap((slot) => {
    const card = slot.querySelector<HTMLElement>('[data-vqs-card]');
    return card ? [{ id: Number(card.dataset.vqsCard), score: Number(slot.dataset.score) }] : [];
  }).sort((a, b) => a.id - b.id);
}

function saveDraft(showMessage = true) {
  const form = document.querySelector<HTMLFormElement>('[data-vqs-context]');
  const postsort = Object.fromEntries(Array.from(document.querySelectorAll<HTMLTextAreaElement>('.vqs-post textarea')).map((field) => [field.name, field.value]));
  const draft = { positions: positionMap(), categories: categoryMap(), gridOpen: !gridStage?.hasAttribute('hidden'), context: form ? Object.fromEntries(new FormData(form)) : {}, postsort };
  localStorage.setItem(draftKey, JSON.stringify(draft));
  if (showMessage && presortFeedback) presortFeedback.textContent = 'Draft saved in this browser.';
}

function restoreDraft() {
  const raw = localStorage.getItem(draftKey);
  if (!raw) return;
  try {
    const draft = JSON.parse(raw);
    Object.entries(draft.categories || {}).forEach(([id, value]) => {
      if (!categories.includes(value as Category)) return;
      const card = document.querySelector<HTMLElement>(`[data-vqs-card="${id}"]`);
      if (card) moveToCategory(card, value as Category, 'presort');
    });
    Object.entries(draft.positions || {}).forEach(([id, value]) => {
      if (value === null) return;
      const score = Number(value);
      const card = document.querySelector<HTMLElement>(`[data-vqs-card="${id}"]`);
      const slot = slots().find((candidate) => candidate.dataset.score === String(score) && !candidate.querySelector('[data-vqs-card]'));
      if (card && !card.dataset.vqsCategory) moveToCategory(card, categoryForScore(score), 'presort');
      if (card && slot) placeCard(card, slot);
    });
    const form = document.querySelector<HTMLFormElement>('[data-vqs-context]');
    if (form) Object.entries(draft.context || {}).forEach(([name, value]) => { const field = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null; if (field) field.value = String(value); });
    Object.entries(draft.postsort || {}).forEach(([name, value]) => { const field = document.querySelector<HTMLTextAreaElement>(`textarea[name="${name}"]`); if (field) field.value = String(value); });
    if (draft.gridOpen || slots().some((slot) => slot.querySelector('[data-vqs-card]'))) openGrid(false);
    if (presortFeedback) presortFeedback.textContent = 'Saved draft restored.';
  } catch { localStorage.removeItem(draftKey); }
}

document.querySelector('[data-vqs-save]')?.addEventListener('click', () => saveDraft());
document.querySelector('[data-vqs-reset]')?.addEventListener('click', () => {
  if (!window.confirm('Return all cards to the uncategorised list? Your context and written responses will remain.')) return;
  cards().sort((a, b) => Number(a.dataset.vqsCard) - Number(b.dataset.vqsCard)).forEach((card) => {
    delete card.dataset.vqsCategory;
    bank?.append(card);
  });
  slots().forEach(resetSlot);
  gridStage?.setAttribute('hidden', '');
  setSelected(null);
  updateProgress();
  saveDraft(false);
});

function downloadReceipt(payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `vibe-q-sort-${Date.now()}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

document.querySelector('[data-vqs-submit]')?.addEventListener('click', async () => {
  const form = document.querySelector<HTMLFormElement>('[data-vqs-context]');
  const confirmation = document.querySelector<HTMLInputElement>('[data-vqs-confirm]');
  const button = document.querySelector<HTMLButtonElement>('[data-vqs-submit]');
  const sort = collectSort();
  if (!form?.reportValidity()) return;
  if (sort.length !== statements.length) {
    sortFeedback?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (sortFeedback) sortFeedback.textContent = `Place all cards before submitting (${sort.length}/${statements.length} placed).`;
    return;
  }
  const texts = Array.from(document.querySelectorAll<HTMLTextAreaElement>('.vqs-post textarea'));
  if (texts.some((field) => !field.reportValidity())) return;
  if (!confirmation?.checked) { if (submitStatus) submitStatus.textContent = 'Please confirm the anonymous teaching-demonstration statement.'; return; }
  const formData = Object.fromEntries(new FormData(form));
  const payload = {
    action: 'submit', accessCode: formData.accessCode, setVersion: vibeQSetVersion,
    participantCode: crypto.randomUUID(),
    context: { role: formData.role, sector: formData.sector, pdExposure: formData.pdExposure, aiExperience: formData.aiExperience },
    sort,
    postsort: Object.fromEntries(texts.map((field) => [field.name, field.value.trim()])),
  };
  button?.setAttribute('disabled', 'true');
  if (submitStatus) submitStatus.textContent = 'Submitting…';
  try {
    const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Submission failed');
    localStorage.removeItem(draftKey);
    if (submitStatus) submitStatus.textContent = `Submitted. Anonymous receipt: ${result.receipt}`;
    button?.setAttribute('disabled', 'true');
  } catch (error) {
    downloadReceipt(payload);
    if (submitStatus) submitStatus.textContent = `The online submission did not complete. A local JSON receipt was downloaded; please give it to the facilitator. ${error instanceof Error ? error.message : ''}`;
    button?.removeAttribute('disabled');
  }
});

document.querySelector('[data-vqs-language]')?.addEventListener('click', (event) => {
  const button = event.currentTarget as HTMLButtonElement;
  const chinese = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(chinese));
  button.textContent = chinese ? 'English' : '中文';
  document.querySelectorAll<HTMLElement>('[data-vqs-lang="en"]').forEach((node) => node.hidden = chinese);
  document.querySelectorAll<HTMLElement>('[data-vqs-lang="zh"]').forEach((node) => node.hidden = !chinese);
});

window.addEventListener('beforeunload', () => saveDraft(false));
restoreDraft();
updateProgress();
