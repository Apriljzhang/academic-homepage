export interface VibeQStatement {
  id: number;
  domain: number;
  en: string;
  zh: string;
}

export const vibeQSetVersion = '2026-11-29-v1';
export const vibeQGrid = [
  { score: -5, capacity: 2 }, { score: -4, capacity: 3 }, { score: -3, capacity: 3 },
  { score: -2, capacity: 4 }, { score: -1, capacity: 5 }, { score: 0, capacity: 6 },
  { score: 1, capacity: 5 }, { score: 2, capacity: 4 }, { score: 3, capacity: 3 },
  { score: 4, capacity: 3 }, { score: 5, capacity: 2 },
];

export const vibeQStatements: VibeQStatement[] = [
  { id: 1, domain: 1, en: 'I engage more seriously with AI professional development when it starts from a problem I genuinely face in my work.', zh: '當人工智能專業發展由我工作中真正面對的問題出發時，我會更認真投入。' },
  { id: 2, domain: 1, en: 'I need a general introduction to generative AI before exploring examples from my own field.', zh: '在探索自己領域的例子之前，我需要先了解生成式人工智能的基礎。' },
  { id: 3, domain: 1, en: 'AI professional development should use examples from my subject area or professional role.', zh: '人工智能專業發展應採用來自我任教學科或專業角色的例子。' },
  { id: 4, domain: 1, en: 'AI professional development should address research, administration and service as well as teaching.', zh: '人工智能專業發展除了教學，也應涵蓋研究、行政及服務工作。' },
  { id: 5, domain: 1, en: 'A broad overview of many possible AI uses is more valuable to me than working deeply on one task.', zh: '對我而言，廣泛了解人工智能的多種用途，比深入處理一項任務更有價值。' },
  { id: 6, domain: 2, en: 'I learn best when I create something I can use in my professional work straight away.', zh: '當我能製作可立即用於專業工作的成果時，我學得最好。' },
  { id: 7, domain: 2, en: 'Watching an expert demonstrate a complete AI workflow is enough to help me begin.', zh: '觀看專家完整示範一次人工智能工作流程，已足以幫助我開始。' },
  { id: 8, domain: 2, en: 'I need time during AI professional development to test, revise and try again.', zh: '我需要在人工智能專業發展活動中有時間測試、修改及再次嘗試。' },
  { id: 9, domain: 2, en: 'A one-off AI workshop is worthwhile if I leave with one usable product.', zh: '只要我能帶走一項可用成果，一次性的人工智能工作坊也值得參加。' },
  { id: 10, domain: 3, en: 'I need to adapt an AI example to my own context before I consider the training successful.', zh: '我需要把人工智能例子調整至自己的情境，才會認為培訓成功。' },
  { id: 11, domain: 3, en: 'Unclear institutional rules make it difficult for me to apply what I learn about AI.', zh: '機構規則不清晰，會令我難以應用所學的人工智能知識。' },
  { id: 12, domain: 3, en: 'Protected time after training matters more than receiving additional AI resources.', zh: '與其獲得更多人工智能資源，培訓後有受保障的實踐時間對我更重要。' },
  { id: 13, domain: 3, en: 'AI professional development is only useful when follow-up support is available.', zh: '只有在提供後續支援時，人工智能專業發展才有用。' },
  { id: 14, domain: 4, en: 'I should understand how generative AI works before using it for professional tasks.', zh: '在把生成式人工智能用於專業任務之前，我應先了解其運作方式。' },
  { id: 15, domain: 4, en: 'Learning effective prompting is more important to me than learning how AI models work.', zh: '對我而言，學習有效提示語比了解人工智能模型如何運作更重要。' },
  { id: 16, domain: 4, en: 'Learning how to verify AI output is more valuable than collecting prompt templates.', zh: '學習如何核實人工智能輸出，比收集提示語範本更有價值。' },
  { id: 17, domain: 4, en: 'AI training should judge the quality of an output, not merely whether the tool produced it.', zh: '人工智能培訓應評判輸出品質，而不只是工具能否產出結果。' },
  { id: 18, domain: 4, en: 'A valuable part of AI professional development is learning when not to use AI.', zh: '人工智能專業發展的一項重要內容，是學習何時不應使用人工智能。' },
  { id: 19, domain: 5, en: 'Privacy and confidential-data risks should be addressed before any hands-on AI activity.', zh: '在任何人工智能實作活動之前，應先處理私隱及機密資料風險。' },
  { id: 20, domain: 5, en: 'I learn responsible AI use better through realistic cases than through lists of rules.', zh: '透過真實案例，我比透過規則清單更能學會負責任地使用人工智能。' },
  { id: 21, domain: 5, en: 'Too much emphasis on risk can make AI professional development unnecessarily cautious.', zh: '過度強調風險，可能令人工智能專業發展變得不必要地保守。' },
  { id: 22, domain: 5, en: 'AI professional development should examine the commercial and environmental interests behind the tools.', zh: '人工智能專業發展應檢視工具背後的商業及環境利益。' },
  { id: 23, domain: 6, en: 'AI should strengthen my professional judgement rather than replace it.', zh: '人工智能應增強而非取代我的專業判斷。' },
  { id: 24, domain: 6, en: 'Saving time is the main reason AI professional development is useful to me.', zh: '節省時間是人工智能專業發展對我有用的主要原因。' },
  { id: 25, domain: 6, en: 'AI professional development should help me become more creative, not more standardised.', zh: '人工智能專業發展應幫助我變得更有創意，而不是更標準化。' },
  { id: 26, domain: 6, en: 'Training should acknowledge the extra work required to check and correct AI output.', zh: '培訓應正視核查及修正人工智能輸出所帶來的額外工作。' },
  { id: 27, domain: 7, en: 'Access to paid AI tools is necessary for worthwhile professional development.', zh: '要使專業發展真正有價值，必須能使用付費人工智能工具。' },
  { id: 28, domain: 7, en: 'Good AI professional development should still work for educators who only have free tools.', zh: '良好的人工智能專業發展，即使教育工作者只有免費工具，也應能發揮作用。' },
  { id: 29, domain: 7, en: 'AI professional development should offer different pathways for different experience levels.', zh: '人工智能專業發展應為不同經驗水平的人提供不同學習路徑。' },
  { id: 30, domain: 7, en: 'Educators need a shared foundation before anyone moves to advanced AI work.', zh: '在任何人進入進階人工智能工作之前，教育工作者都需要共同基礎。' },
  { id: 31, domain: 8, en: 'Examples from colleagues are more convincing to me than examples from external AI experts.', zh: '對我而言，同事的例子比外部人工智能專家的例子更有說服力。' },
  { id: 32, domain: 8, en: 'External experts are necessary because AI changes too quickly for institutions to keep up alone.', zh: '人工智能變化太快，機構難以獨自跟上，因此需要外部專家。' },
  { id: 33, domain: 8, en: 'Institutional leaders should provide approved tools before asking educators to use AI.', zh: '機構領導者在要求教育工作者使用人工智能之前，應先提供獲批准的工具。' },
  { id: 34, domain: 8, en: 'An ongoing peer community would help me more than another formal AI course.', zh: '持續運作的同儕社群，比再參加一門正式人工智能課程更能幫助我。' },
  { id: 35, domain: 9, en: 'The success of AI professional development should be judged by changes in the quality of my work.', zh: '人工智能專業發展是否成功，應以我的工作品質有否改變來判斷。' },
  { id: 36, domain: 9, en: 'AI professional development should examine consequences for learners or other people affected by my work.', zh: '人工智能專業發展應檢視其對學習者或其他受我工作影響的人所帶來的後果。' },
  { id: 37, domain: 9, en: 'Participant satisfaction is enough to judge whether a short AI workshop was successful.', zh: '參與者的滿意度已足以判斷一場短期人工智能工作坊是否成功。' },
  { id: 38, domain: 9, en: 'AI professional development should help me investigate my own practice, not just adopt new tools.', zh: '人工智能專業發展應幫助我探究自己的實踐，而不只是採用新工具。' },
  { id: 39, domain: 10, en: 'Tool-neutral principles will remain useful longer than training on a particular AI product.', zh: '不依賴特定工具的原則，會比針對某一人工智能產品的培訓更持久有用。' },
  { id: 40, domain: 10, en: 'It is better to master one current AI tool than to compare many tools superficially.', zh: '與其膚淺比較多種工具，不如熟練掌握一項現有人工智能工具。' },
];
