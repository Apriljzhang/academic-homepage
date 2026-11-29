import { vibeQSetVersion } from '../data/createUseInvestigateQSet';

type Statement = { id: number; domain: number; en: string; zh: string };
type GridColumn = { score: number; capacity: number };
const parseJson = <T>(id: string): T => JSON.parse(document.getElementById(id)?.textContent || '[]') as T;
const statements = parseJson<Statement[]>('vqs-statements');
const gridSpec = parseJson<GridColumn[]>('vqs-grid-spec');
const endpoint = 'https://qcxoaunjepuppqdvknuo.supabase.co/functions/v1/vibe-q-sort';
const draftKey = `vibe-q-sort-${vibeQSetVersion}`;
const bank = document.querySelector<HTMLElement>('[data-vqs-bank]');
const count = document.querySelector<HTMLElement>('[data-vqs-count]');
const selectedLabel = document.querySelector<HTMLElement>('[data-vqs-selected]');
const sortFeedback = document.querySelector<HTMLElement>('[data-vqs-sort-feedback]');
const submitStatus = document.querySelector<HTMLElement>('[data-vqs-submit-status]');
let selectedCard: HTMLElement | null = null;
let draggedCard: HTMLElement | null = null;

const cards = () => Array.from(document.querySelectorAll<HTMLElement>('[data-vqs-card]'));
const slots = () => Array.from(document.querySelectorAll<HTMLElement>('[data-vqs-slot]'));
const positionMap = () => Object.fromEntries(cards().map((card) => [card.dataset.vqsCard || '', card.closest<HTMLElement>('[data-score]')?.dataset.score ?? null]));

function setSelected(card: HTMLElement | null) {
  cards().forEach((item) => item.setAttribute('aria-pressed', String(item === card)));
  selectedCard = card;
  if (selectedLabel) selectedLabel.textContent = card ? `Card ${card.dataset.vqsCard} selected · choose a space` : 'No card selected';
}

function updateProgress() {
  const placed = slots().filter((slot) => slot.querySelector('[data-vqs-card]')).length;
  if (count) count.textContent = `${placed} / ${statements.length} placed`;
  if (sortFeedback) sortFeedback.textContent = placed === statements.length ? 'All cards are placed. Review the extremes before submitting.' : '';
}

function returnToBank(card: HTMLElement) {
  bank?.append(card);
  setSelected(null);
  updateProgress();
}

function placeCard(card: HTMLElement, slot: HTMLElement) {
  const occupant = slot.querySelector<HTMLElement>('[data-vqs-card]');
  if (occupant && occupant !== card) bank?.append(occupant);
  slot.textContent = '';
  slot.append(card);
  setSelected(null);
  updateProgress();
}

cards().forEach((card) => {
  card.addEventListener('click', (event) => {
    event.stopPropagation();
    setSelected(selectedCard === card ? null : card);
  });
  card.addEventListener('dragstart', () => { draggedCard = card; card.classList.add('is-dragging'); });
  card.addEventListener('dragend', () => { draggedCard = null; card.classList.remove('is-dragging'); slots().forEach((slot) => slot.classList.remove('is-over')); });
  card.addEventListener('dblclick', () => returnToBank(card));
});

slots().forEach((slot) => {
  slot.addEventListener('click', () => { if (selectedCard) placeCard(selectedCard, slot); });
  slot.addEventListener('keydown', (event) => { if ((event.key === 'Enter' || event.key === ' ') && selectedCard) { event.preventDefault(); placeCard(selectedCard, slot); } });
  slot.addEventListener('dragover', (event) => { event.preventDefault(); slot.classList.add('is-over'); });
  slot.addEventListener('dragleave', () => slot.classList.remove('is-over'));
  slot.addEventListener('drop', (event) => { event.preventDefault(); slot.classList.remove('is-over'); if (draggedCard) placeCard(draggedCard, slot); });
});

bank?.addEventListener('dragover', (event) => event.preventDefault());
bank?.addEventListener('drop', (event) => { event.preventDefault(); if (draggedCard) returnToBank(draggedCard); });

function collectSort() {
  return slots().flatMap((slot) => {
    const card = slot.querySelector<HTMLElement>('[data-vqs-card]');
    return card ? [{ id: Number(card.dataset.vqsCard), score: Number(slot.dataset.score) }] : [];
  }).sort((a, b) => a.id - b.id);
}

function saveDraft(showMessage = true) {
  const form = document.querySelector<HTMLFormElement>('[data-vqs-context]');
  const postsort = Object.fromEntries(Array.from(document.querySelectorAll<HTMLTextAreaElement>('.vqs-post textarea')).map((field) => [field.name, field.value]));
  const draft = { positions: positionMap(), context: form ? Object.fromEntries(new FormData(form)) : {}, postsort };
  localStorage.setItem(draftKey, JSON.stringify(draft));
  if (showMessage && sortFeedback) sortFeedback.textContent = 'Draft saved in this browser.';
}

function restoreDraft() {
  const raw = localStorage.getItem(draftKey);
  if (!raw) return;
  try {
    const draft = JSON.parse(raw);
    Object.entries(draft.positions || {}).forEach(([id, score]) => {
      if (score === null) return;
      const card = document.querySelector<HTMLElement>(`[data-vqs-card="${id}"]`);
      const slot = slots().find((candidate) => candidate.dataset.score === String(score) && !candidate.querySelector('[data-vqs-card]'));
      if (card && slot) placeCard(card, slot);
    });
    const form = document.querySelector<HTMLFormElement>('[data-vqs-context]');
    if (form) Object.entries(draft.context || {}).forEach(([name, value]) => { const field = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null; if (field) field.value = String(value); });
    Object.entries(draft.postsort || {}).forEach(([name, value]) => { const field = document.querySelector<HTMLTextAreaElement>(`textarea[name="${name}"]`); if (field) field.value = String(value); });
    if (sortFeedback) sortFeedback.textContent = 'Saved draft restored.';
  } catch { localStorage.removeItem(draftKey); }
}

document.querySelector('[data-vqs-save]')?.addEventListener('click', () => saveDraft());
document.querySelector('[data-vqs-reset]')?.addEventListener('click', () => {
  if (!window.confirm('Return all cards to the bank? Your context and written responses will remain.')) return;
  cards().sort((a, b) => Number(a.dataset.vqsCard) - Number(b.dataset.vqsCard)).forEach((card) => bank?.append(card));
  setSelected(null); updateProgress(); saveDraft(false);
});

function downloadReceipt(payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `vibe-q-sort-${Date.now()}.json`; link.click(); URL.revokeObjectURL(link.href);
}

document.querySelector('[data-vqs-submit]')?.addEventListener('click', async () => {
  const form = document.querySelector<HTMLFormElement>('[data-vqs-context]');
  const confirmation = document.querySelector<HTMLInputElement>('[data-vqs-confirm]');
  const button = document.querySelector<HTMLButtonElement>('[data-vqs-submit]');
  const sort = collectSort();
  if (!form?.reportValidity()) return;
  if (sort.length !== statements.length) { sortFeedback?.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (sortFeedback) sortFeedback.textContent = `Place all cards before submitting (${sort.length}/${statements.length} placed).`; return; }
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
  button?.setAttribute('disabled', 'true'); if (submitStatus) submitStatus.textContent = 'Submitting…';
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
  button.setAttribute('aria-pressed', String(chinese)); button.textContent = chinese ? 'English' : '中文';
  document.querySelectorAll<HTMLElement>('[data-vqs-lang="en"]').forEach((node) => node.hidden = chinese);
  document.querySelectorAll<HTMLElement>('[data-vqs-lang="zh"]').forEach((node) => node.hidden = !chinese);
});

window.addEventListener('beforeunload', () => saveDraft(false));
restoreDraft(); updateProgress();
