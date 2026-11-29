import { bindLessonShortcuts, syncLessonNavigation } from './lessonDeck';
import { initLessonTimer } from './lessonTimer';
const accessKey = 'create-use-investigate-202611-access';
const slides = Array.from(document.querySelectorAll<HTMLElement>('.cui-deck .slide'));
const overview = document.querySelector<HTMLDialogElement>('.overview-dialog');
const translate = document.querySelector<HTMLButtonElement>('[data-global-translate]');
const seminar = document.querySelector<HTMLElement>('[data-cui-seminar]');
const gate = document.querySelector<HTMLElement>('[data-cui-access]');
let current = 0; let unlocked = false;
function syncTranslation() { const zh = slides[current]?.dataset.currentLanguage === 'zh'; if (translate) { translate.textContent = zh ? 'English' : '中文'; translate.setAttribute('aria-pressed', String(zh)); } }
function showSlide(index: number) { if (!unlocked) return; current = Math.max(0, Math.min(slides.length - 1, index)); slides.forEach((slide, i) => { const active = i === current; slide.classList.toggle('is-active', active); slide.setAttribute('aria-hidden', String(!active)); if (active) slide.scrollTop = 0; }); const label = document.querySelector('[data-current-slide]'); if (label) label.textContent = String(current + 1); const progress = document.querySelector<HTMLElement>('.progress-track span'); if (progress) progress.style.width = `${((current + 1) / slides.length) * 100}%`; syncLessonNavigation(current, slides.length); history.replaceState(null, '', `#slide-${current + 1}`); syncTranslation(); }
function unlock() { if (unlocked || !seminar || !gate) return; unlocked = true; seminar.hidden = false; gate.hidden = true; try { sessionStorage.setItem(accessKey, 'yes'); } catch {} bindLessonShortcuts(showSlide, () => current, slides.length, overview); initLessonTimer(); const requested = Number(location.hash.match(/^#slide-(\d+)$/)?.[1] || 1) - 1; showSlide(requested); }
const total = document.querySelector('[data-slide-total]'); if (total) total.textContent = String(slides.length);
slides.forEach((slide, index) => { slide.dataset.currentLanguage = 'en'; const item = document.createElement('li'); const button = document.createElement('button'); button.type = 'button'; button.textContent = slide.dataset.title || `Slide ${index + 1}`; button.addEventListener('click', () => { showSlide(index); overview?.close(); }); item.append(button); overview?.querySelector('ol')?.append(item); });
document.querySelector<HTMLFormElement>('[data-cui-access-form]')?.addEventListener('submit', (event) => { event.preventDefault(); const input = document.querySelector<HTMLInputElement>('#cui-access-code'); const feedback = document.querySelector<HTMLElement>('[data-cui-access-feedback]'); if (input?.value.trim() === '202611') unlock(); else { if (feedback) feedback.textContent = 'That code does not match this seminar. Please check the code provided by the facilitator.'; input?.setAttribute('aria-invalid', 'true'); input?.focus(); } });
document.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((button) => button.addEventListener('click', () => showSlide(current + (button.dataset.nav === 'next' ? 1 : -1))));
translate?.addEventListener('click', () => { const slide = slides[current]; if (!slide) return; const zh = slide.dataset.currentLanguage !== 'zh'; slide.dataset.currentLanguage = zh ? 'zh' : 'en'; slide.querySelectorAll<HTMLElement>('[data-language]').forEach((panel) => { panel.hidden = panel.dataset.language !== (zh ? 'zh' : 'en'); }); syncTranslation(); });
document.querySelector('[data-overview]')?.addEventListener('click', () => overview?.showModal()); document.querySelector('[data-close-overview]')?.addEventListener('click', () => overview?.close());
document.querySelector('[data-fullscreen]')?.addEventListener('click', () => { const result = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); void result.catch(() => {}); });
try { if (sessionStorage.getItem(accessKey) === 'yes') unlock(); } catch {}

document.querySelectorAll<HTMLElement>('[data-cui-practice-explorer]').forEach((explorer) => {
  const buttons = Array.from(explorer.querySelectorAll<HTMLButtonElement>('[data-practice-title]'));
  const position = explorer.querySelector<HTMLElement>('[data-practice-position-output]');
  const heading = explorer.querySelector<HTMLElement>('[data-practice-heading]');
  const what = explorer.querySelector<HTMLElement>('[data-practice-what-output]');
  const formative = explorer.querySelector<HTMLElement>('[data-practice-formative-output]');
  const activate = (button: HTMLButtonElement, moveFocus = false) => {
    buttons.forEach((node) => node.setAttribute('aria-pressed', String(node === button)));
    if (position) position.textContent = button.dataset.practicePosition || '';
    if (heading) heading.textContent = button.dataset.practiceTitle || '';
    if (what) what.textContent = button.dataset.practiceWhat || '';
    if (formative) formative.textContent = button.dataset.practiceFormative || '';
    if (moveFocus) button.focus();
  };
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => activate(button));
    button.addEventListener('keydown', (event) => {
      let next = index;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % buttons.length;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = buttons.length - 1;
      else return;
      event.preventDefault();
      activate(buttons[next], true);
    });
  });
});

document.querySelectorAll<HTMLButtonElement>('.cui-framework-models [data-framework]').forEach((button) => {
  button.addEventListener('click', () => {
    const model = button.closest('.framework-section');
    model?.querySelectorAll<HTMLButtonElement>('[data-framework]').forEach((node) => node.setAttribute('aria-pressed', String(node === button)));
    model?.querySelectorAll<HTMLElement>('[data-framework-detail]').forEach((panel) => { panel.hidden = panel.dataset.frameworkDetail !== button.dataset.framework; });
  });
});

type BuilderField = HTMLTextAreaElement | HTMLSelectElement;
type BuilderLanguage = 'en' | 'zh';
type BuilderKey = 'learners' | 'topic' | 'target' | 'challenge' | 'strategy' | 'evidence' | 'feedback' | 'nextAction';
type BuilderState = Record<BuilderKey, string>;

const builderStorageKey = 'create-use-investigate-formative-builder-v1';
const emptyBuilderState: BuilderState = { learners: '', topic: '', target: '', challenge: '', strategy: '', evidence: '', feedback: '', nextAction: '' };
const builderState: BuilderState = { ...emptyBuilderState };
const builderFields = Array.from(document.querySelectorAll<BuilderField>('[data-cui-builder-field]'));
const touchedBuilderFields = new Set<BuilderKey>();
const strategyLabels: Record<string, Record<BuilderLanguage, string>> = {
  'traffic-light': { en: 'Traffic light + reason', zh: '交通燈加理由' },
  'hinge-question': { en: 'Hinge question', zh: '關鍵轉折題' },
  'response-board': { en: 'Mini-response board', zh: '迷你作答板' },
  'misconception-sort': { en: 'Misconception sort', zh: '誤解分類' },
  'compare-examples': { en: 'Compare examples', zh: '比較示例' },
  'rubric-self-assessment': { en: 'Rubric-guided self-assessment', zh: '評分準則引導自評' },
  'feedback-revision': { en: 'Feedback + revision', zh: '回饋後修訂' },
  'peer-question': { en: 'Peer question + revision', zh: '同伴提問後修訂' },
  'exit-ticket': { en: 'Exit ticket', zh: '離堂小結' },
};
const fieldLabels: Record<BuilderKey, Record<BuilderLanguage, string>> = {
  learners: { en: 'learners', zh: '學習者' }, topic: { en: 'topic', zh: '主題' }, target: { en: 'learning target', zh: '學習目標' },
  challenge: { en: 'current difficulty', zh: '目前困難' }, strategy: { en: 'formative strategy', zh: '形成性策略' }, evidence: { en: 'learner evidence', zh: '學習者證據' },
  feedback: { en: 'immediate feedback', zh: '即時回饋' }, nextAction: { en: 'next action', zh: '下一步' },
};

try {
  const stored = JSON.parse(localStorage.getItem(builderStorageKey) || '{}') as Partial<BuilderState>;
  (Object.keys(emptyBuilderState) as BuilderKey[]).forEach((key) => { if (typeof stored[key] === 'string') builderState[key] = stored[key] || ''; });
} catch {}

function strategyName(language: BuilderLanguage) { return strategyLabels[builderState.strategy]?.[language] || (language === 'en' ? '[choose a formative strategy]' : '[選擇形成性策略]'); }
function answer(key: Exclude<BuilderKey, 'strategy'>, language: BuilderLanguage) {
  return builderState[key].trim() || `[${language === 'en' ? `add ${fieldLabels[key].en}` : `加入${fieldLabels[key].zh}`}]`;
}
function buildPrompt(language: BuilderLanguage) {
  if (language === 'zh') return `請建立一個獨立運作的互動HTML頁面，用於以下形成性評估活動。請以以下教育決定為設計基礎。

教學情境
- 學習者：${answer('learners', 'zh')}
- 學科或主題：${answer('topic', 'zh')}
- 學習目標：${answer('target', 'zh')}
- 目前的困難或誤解：${answer('challenge', 'zh')}

形成性互動
- 策略：${strategyName('zh')}
- 每位學習者要產生的證據：${answer('evidence', 'zh')}
- 即時回饋：${answer('feedback', 'zh')}
- 證據所引導的下一步：${answer('nextAction', 'zh')}

製作要求
1. 在頁面開始時，以清楚語言呈現學習目標及成功準則。
2. 每位學習者都要先作答，之後才顯示回饋。
3. 把回饋連結至學習目標及可能作答，並提供再試或修訂機會。
4. 適用時保留首次作答，並把首次及修訂作答並列，請學習者解釋一項改動。
5. 加入簡單教師檢視，顯示作答、理由、常見模式，以及這些證據可引導的教學行動。
6. 把作答儲存在目前瀏覽器，並提供可下載的JSON或CSV匯出。
7. 採用清楚的繁體中文、響應式版面及鍵盤操作；除非確有需要，否則不使用外部依賴。
8. 提供清楚的重新開始功能，並測試空白、部分正確、正確、修訂及重設狀態。

工作流程
- 編程前，先列出頁面結構、學習者互動、回饋規則及教師檢視。如有關鍵資料缺失，最多提出三條問題。
- 確認計劃後，建立可直接開啟的index.html，完整實作互動，不要只提供模型或描述。
- 測試主要操作及鍵盤流程，修正問題，再說明教師可在何處修改內容、回饋及下一步規則。`;
  return `Create one self-contained interactive HTML page for the formative assessment activity below. Base the design on these educational decisions.

TEACHING CONTEXT
- Learners: ${answer('learners', 'en')}
- Subject or topic: ${answer('topic', 'en')}
- Learning target: ${answer('target', 'en')}
- Current difficulty or misconception: ${answer('challenge', 'en')}

FORMATIVE INTERACTION
- Strategy: ${strategyName('en')}
- Evidence every learner will produce: ${answer('evidence', 'en')}
- Immediate feedback: ${answer('feedback', 'en')}
- Next action informed by the evidence: ${answer('nextAction', 'en')}

BUILD REQUIREMENTS
1. Begin with the learning target and success criteria in plain language.
2. Require every learner to respond before feedback appears.
3. Connect feedback to the target and likely responses, then offer a retry or revision.
4. Where relevant, preserve the first response beside the revision and ask the learner to explain one change.
5. Include a simple teacher view showing responses, reasons, patterns and the teaching actions this evidence may inform.
6. Save responses in the current browser and provide a downloadable JSON or CSV export.
7. Use clear British English, a responsive layout and full keyboard access. Avoid external dependencies unless they are essential.
8. Include a clear restart function and test blank, partly correct, correct, revised and reset states.

WORKFLOW
- Before coding, outline the page structure, learner interaction, feedback rules and teacher view. Ask no more than three questions if essential information is missing.
- After the plan is agreed, create a complete index.html that opens directly in a browser. Implement the interaction rather than providing a mock-up or description.
- Test the main actions and keyboard flow, correct any problems, then explain where the teacher can edit the content, feedback and next-action rules.`;
}
function missingBuilderFields() { return (Object.keys(emptyBuilderState) as BuilderKey[]).filter((key) => !builderState[key].trim()); }
function setBuilderStatus(language: BuilderLanguage, message: string, state = '') {
  const status = document.querySelector<HTMLElement>(`[data-cui-builder-status="${language}"]`);
  if (!status) return;
  status.textContent = message;
  if (state) status.dataset.state = state; else delete status.dataset.state;
}
function renderBuilder() {
  builderFields.forEach((field) => { const key = field.dataset.cuiBuilderField as BuilderKey; if (field.value !== builderState[key]) field.value = builderState[key]; });
  document.querySelectorAll<HTMLTextAreaElement>('[data-cui-builder-output]').forEach((output) => { output.value = buildPrompt(output.dataset.cuiBuilderOutput as BuilderLanguage); });
  (['en', 'zh'] as BuilderLanguage[]).forEach((language) => {
    const summary = document.querySelector<HTMLDListElement>(`[data-cui-builder-summary="${language}"]`);
    if (!summary) return;
    const rows: Array<[string, string]> = language === 'en'
      ? [['Context', `${answer('learners', 'en')} · ${answer('topic', 'en')}`], ['Learning need', `${answer('target', 'en')} · ${answer('challenge', 'en')}`], ['Interaction', `${strategyName('en')} · ${answer('evidence', 'en')}`], ['Response', `${answer('feedback', 'en')} · ${answer('nextAction', 'en')}`]]
      : [['教學情境', `${answer('learners', 'zh')} · ${answer('topic', 'zh')}`], ['學習需要', `${answer('target', 'zh')} · ${answer('challenge', 'zh')}`], ['互動', `${strategyName('zh')} · ${answer('evidence', 'zh')}`], ['回應', `${answer('feedback', 'zh')} · ${answer('nextAction', 'zh')}`]];
    summary.replaceChildren(...rows.flatMap(([term, value]) => { const dt = document.createElement('dt'); const dd = document.createElement('dd'); dt.textContent = term; dd.textContent = value; return [dt, dd]; }));
  });
}
function saveBuilder() { try { localStorage.setItem(builderStorageKey, JSON.stringify(builderState)); } catch {} }
function markBuilderValidity(showAll = false) {
  builderFields.forEach((field) => {
    const key = field.dataset.cuiBuilderField as BuilderKey;
    const invalid = (showAll || touchedBuilderFields.has(key)) && !builderState[key].trim();
    if (invalid) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
  });
}
builderFields.forEach((field) => {
  field.addEventListener('input', () => { const key = field.dataset.cuiBuilderField as BuilderKey; builderState[key] = field.value; saveBuilder(); renderBuilder(); markBuilderValidity(); });
  field.addEventListener('blur', () => { touchedBuilderFields.add(field.dataset.cuiBuilderField as BuilderKey); markBuilderValidity(); });
});
document.querySelectorAll<HTMLButtonElement>('[data-cui-builder-generate]').forEach((button) => button.addEventListener('click', () => {
  const language = button.dataset.copyLanguage as BuilderLanguage;
  const missing = missingBuilderFields();
  markBuilderValidity(true); renderBuilder();
  if (missing.length) setBuilderStatus(language, language === 'en' ? `Add ${missing.map((key) => fieldLabels[key].en).join(', ')} to complete the prompt.` : `請加入${missing.map((key) => fieldLabels[key].zh).join('、')}，以完成提示詞。`, 'error');
  else setBuilderStatus(language, language === 'en' ? 'Prompt ready. Read it once, then copy it to your coding agent.' : '提示詞已完成。閱讀一次後，複製至你的編程智能體。', 'success');
  document.querySelector<HTMLTextAreaElement>(`[data-cui-builder-output="${language}"]`)?.focus();
}));
document.querySelectorAll<HTMLButtonElement>('[data-cui-builder-copy]').forEach((button) => {
  const originalLabel = button.textContent || '';
  const restore = () => { button.textContent = originalLabel; delete button.dataset.state; };
  button.addEventListener('mouseleave', restore);
  button.addEventListener('click', async () => {
    const language = button.dataset.copyLanguage as BuilderLanguage;
    const output = document.querySelector<HTMLTextAreaElement>(`[data-cui-builder-output="${language}"]`);
    if (!output) return;
    const missing = missingBuilderFields();
    if (missing.length) {
      markBuilderValidity(true);
      setBuilderStatus(language, language === 'en' ? `Complete ${missing.map((key) => fieldLabels[key].en).join(', ')} before copying.` : `複製前請完成${missing.map((key) => fieldLabels[key].zh).join('、')}。`, 'error');
      return;
    }
    renderBuilder();
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(output.value);
      else { output.select(); if (!document.execCommand('copy')) throw new Error('copy failed'); }
      button.textContent = language === 'en' ? 'Copied ✓' : '已複製 ✓'; button.dataset.state = 'success';
      setBuilderStatus(language, language === 'en' ? 'Prompt copied. Paste it into your coding agent.' : '提示詞已複製。請貼到你的編程智能體。', 'success');
      window.setTimeout(restore, 2500);
    } catch {
      button.textContent = language === 'en' ? 'Select and copy' : '請選取並複製'; button.dataset.state = 'error'; output.focus(); output.select();
      setBuilderStatus(language, language === 'en' ? 'Automatic copy is unavailable. The prompt is selected; use your usual copy command.' : '無法自動複製。提示詞已選取；請使用一般複製指令。', 'error');
    }
  });
});
renderBuilder();
