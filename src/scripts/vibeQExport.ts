import JSZip from 'jszip';

type Statement = { id: number; domain: number; en: string; zh: string };
type Submission = { id: string; set_version: string; participant_code: string; role: string; sector: string; pd_exposure: string; ai_experience: string; sort_scores: Array<{ id: number; score: number }>; postsort: Record<string, string>; created_at: string };
const endpoint = 'https://qcxoaunjepuppqdvknuo.supabase.co/functions/v1/vibe-q-sort';
const statements: Statement[] = JSON.parse(document.getElementById('vqs-export-statements')?.textContent || '[]');
let exportRows: Submission[] = []; let exportedAt = '';
const csv = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`;
const projectName = 'Create, Use, Investigate 2026-11-30';
const kadePattern = '2,3,3,4,5,6,5,4,3,3,2';
const timestamp = () => new Date().toISOString().replaceAll(':', '-').replace(/\.\d{3}Z$/, 'Z');
function download(name: string, content: string | Blob, type = 'application/octet-stream') { const blob = content instanceof Blob ? content : new Blob([content], { type }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url); }
const sortedScores = (row: Submission) => [...row.sort_scores].sort((a, b) => a.id - b.id);

document.querySelector('[data-vqs-load]')?.addEventListener('click', async () => {
  const code = document.querySelector<HTMLInputElement>('[data-vqs-admin-code]')?.value.trim(); const status = document.querySelector<HTMLElement>('[data-vqs-export-status]'); const downloads = document.querySelector<HTMLElement>('[data-vqs-downloads]');
  if (!code) { if (status) status.textContent = 'Enter the instructor export code.'; return; }
  if (status) status.textContent = 'Loading…';
  try {
    const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'export', adminCode: code }) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Export failed');
    exportRows = result.rows || []; exportedAt = result.exportedAt || new Date().toISOString();
    if (status) status.textContent = `${exportRows.length} anonymous submission${exportRows.length === 1 ? '' : 's'} loaded.`;
    const summary = document.querySelector<HTMLElement>('[data-vqs-export-summary]'); if (summary) summary.textContent = `${exportRows.length} completed sort${exportRows.length === 1 ? '' : 's'} · snapshot ${new Date(exportedAt).toLocaleString('en-GB')}`;
    if (downloads) downloads.hidden = false;
  } catch (error) { exportRows = []; if (downloads) downloads.hidden = true; if (status) status.textContent = error instanceof Error ? error.message : 'Export failed.'; }
});

document.querySelectorAll<HTMLButtonElement>('[data-export]').forEach((button) => button.addEventListener('click', async () => {
  if (!exportRows.length) return; const stamp = timestamp();
  switch (button.dataset.export) {
    case 'kade': { const zip = new JSZip(); zip.file('name.txt', projectName); zip.file('statements.txt', statements.map((item) => item.en).join('\n')); zip.file('sorts.txt', exportRows.map((row) => `${row.participant_code}, ${sortedScores(row).map((item) => item.score).join(', ')}`).join('\n')); zip.file('pattern.txt', kadePattern); const blob = await zip.generateAsync({ type: 'blob' }); download(`kade-project-${stamp}.zip`, blob); break; }
    case 'statements': download(`statements-${stamp}.txt`, statements.map((item) => item.en).join('\n'), 'text/plain;charset=utf-8'); break;
    case 'wide': { const header = ['participant_id', ...statements.map((item) => String(item.id))].map(csv).join(','); const rows = exportRows.map((row) => [row.participant_code, ...sortedScores(row).map((item) => item.score)].map(csv).join(',')); download(`qsorts-wide-${stamp}.csv`, [header, ...rows].join('\n'), 'text/csv;charset=utf-8'); break; }
    case 'long': { const header = ['participant_id','statement_number','score','statement_en','statement_zh'].map(csv).join(','); const rows = exportRows.flatMap((row) => sortedScores(row).map((item) => [row.participant_code,item.id,item.score,statements[item.id - 1]?.en,statements[item.id - 1]?.zh].map(csv).join(','))); download(`qsorts-long-${stamp}.csv`, [header, ...rows].join('\n'), 'text/csv;charset=utf-8'); break; }
    case 'postsort': { const fields = ['participant_id','set_version','role','sector','pd_exposure','ai_experience','positive_reason','negative_reason','hardest','missing','created_at']; const rows = exportRows.map((row) => [row.participant_code,row.set_version,row.role,row.sector,row.pd_exposure,row.ai_experience,row.postsort.positiveReason,row.postsort.negativeReason,row.postsort.hardest,row.postsort.missing,row.created_at].map(csv).join(',')); download(`postsort-${stamp}.csv`, [fields.map(csv).join(','), ...rows].join('\n'), 'text/csv;charset=utf-8'); break; }
    case 'backup': download(`complete-backup-${stamp}.json`, JSON.stringify({ project: projectName, exportedAt, statements, rows: exportRows }, null, 2), 'application/json'); break;
  }
}));
