/* Study context from Kültz et al. 2024, Methods 2.1; counts come from the data manifest. */
(function () {
  'use strict';
  const translations = [
    ['已发表蛋白组数据','Published proteomics','נתוני פרוטאומיקה שפורסמו'],
    ['研究设计说明','About the study design','על תכנון המחקר'],
    ['实验室培养','Lab culture','גידול במעבדה'],
    ['野外采集','Wild collection','איסוף מהטבע'],
    ['约 1 年','~1 year','כשנה'],
    ['生物样本','biological samples','דגימות ביולוגיות'],
    ['蛋白丰度','Protein abundance','רמות חלבון'],
    ['实验室 / 同地野外','Lab / local wild','מעבדה / טבע באותו אזור'],
    ['实验室 / 华盛顿野外','Lab / Washington wild','מעבדה / טבע בוושינגטון'],
    ['两个野外群体','Two wild populations','שתי אוכלוסיות מהטבע'],
    ['群体比较，非融合时间序列','Population comparison · not a fusion time course','השוואה בין אוכלוסיות · ללא סדרת זמנים של איחוי'],
    ['三个平行样本组经 LC–MS/MS 分析后，进行蛋白丰度的两两比较。','Three parallel sample groups were analyzed by LC–MS/MS, followed by pairwise protein-abundance comparisons.','שלוש קבוצות דגימות נבדקו ב־LC–MS/MS, ולאחר מכן בוצעו השוואות זוגיות של רמות החלבונים.'],
    ['采样于 2022 年夏末。C 为源自 Santa Barbara 的种群，在加州大学圣巴巴拉分校（UCSB）培养约一年；W 为 Santa Barbara 野外群体，T 为华盛顿州 Des Moines 野外群体。每份样本为一个群体系统，通常含不超过 12 个 zooids（个体）。不是同一个群体融合前后的追踪实验。2025 年 HNE 研究重新分析同一批 44 个样本，不是另外 44 个独立样本。','Samples were collected in late summer 2022. C came from Santa Barbara stocks raised for about one year at the University of California, Santa Barbara (UCSB); W was collected in the wild at Santa Barbara; T was collected in the wild at Des Moines, Washington. Each sample was one colonial system, usually with up to 12 zooids. This was not a before/after fusion experiment. The 2025 HNE study reanalyzed the same 44 samples, not another 44 independent samples.','הדגימות נאספו בסוף קיץ 2022. קבוצת C מקורה במושבות מסנטה ברברה שגודלו כשנה באוניברסיטת קליפורניה בסנטה ברברה (UCSB); קבוצת W נאספה בטבע בסנטה ברברה; וקבוצת T נאספה בטבע ב־Des Moines שבמדינת וושינגטון. כל דגימה היא מערכת אחת במושבה, ובה בדרך כלל עד 12 פרטים (zooids). זה אינו ניסוי העוקב אחר אותה מושבה לפני איחוי ואחריו. מחקר ה־HNE משנת 2025 ניתח מחדש את אותן 44 דגימות, ולא 44 דגימות עצמאיות נוספות.']
  ];
  const helpText = translations[12][0];
  const icons = {
    lab:'<svg viewBox="0 0 26 24" fill="none" aria-hidden="true"><path d="M3 4h20v16H3zM3 11c3-3 5 3 8 0s5 3 8 0 4 0 4 0M8 2v4m10-4v4"/></svg>',
    wild:'<svg viewBox="0 0 26 24" fill="none" aria-hidden="true"><path d="M2 10c4-4 7 4 11 0s7 4 11 0M2 16c4-4 7 4 11 0s7 4 11 0"/><circle cx="19" cy="4" r="2"/></svg>'
  };
  const groups = [
    {id:'C',kind:'lab',label:'实验室培养',place:'Santa Barbara, CA',color:'#0b9e92'},
    {id:'W',kind:'wild',label:'野外采集',place:'Santa Barbara, CA',color:'#8b5cf6'},
    {id:'T',kind:'wild',label:'野外采集',place:'Des Moines, WA',color:'#e6a23a'}
  ];
  function render(manifest) {
    const host=document.getElementById('study-design');
    if(!host)return;
    window.AtlasI18n?.register(translations);
    const counts=new Map((manifest?.groups||[]).map(g=>[g.id,Number.isInteger(g.n)&&g.n>0?g.n:null]));
    const total=groups.every(g=>counts.get(g.id)!==null&&counts.has(g.id))?groups.reduce((n,g)=>n+counts.get(g.id),0):null;
    const help=window.AtlasHelp?.button(helpText,'研究设计说明')||'';
    host.setAttribute('aria-labelledby','study-design-title');
    host.innerHTML=`<div class="study-head"><div class="study-heading"><h2 id="study-design-title">已发表蛋白组数据</h2>${help}</div><a href="https://doi.org/10.1002/pmic.202300628" target="_blank" rel="noopener" dir="ltr">Kültz et al., 2024 ↗</a></div>
      <figure class="study-schematic"><figcaption class="sr-only">三个平行样本组经 LC–MS/MS 分析后，进行蛋白丰度的两两比较。</figcaption>
        <div class="study-cohorts">${groups.map(g=>`<div class="study-cohort" style="--cohort-color:${g.color}"><div class="study-cohort-top"><b class="study-letter" dir="ltr">${g.id}</b><span class="study-environment">${icons[g.kind]}<strong>${g.label}</strong></span><span class="study-n" dir="ltr">n = ${counts.get(g.id)??'—'}</span></div><div class="study-location"><bdi>${g.place}</bdi>${g.id==='C'?'<span class="study-culture"><bdi>UCSB</bdi> · <span>约 1 年</span></span>':''}</div></div>`).join('')}</div>
        <svg class="study-join" viewBox="0 0 900 18" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M150 0v6h600V0M450 0v17M446 13l4 4 4-4"/></svg>
        <div class="study-analysis"><span class="study-total"><b dir="ltr">${total??'—'}</b> <span>生物样本</span></span><span class="study-pipeline"><b dir="ltr">LC–MS/MS</b><svg viewBox="0 0 22 12" aria-hidden="true"><path d="M1 6h19m-5-4 5 4-5 4"/></svg></span><strong>蛋白丰度</strong></div>
      </figure>
      <div class="study-comparisons"><span><bdi>C / W</bdi><span>实验室 / 同地野外</span></span><span><bdi>C / T</bdi><span>实验室 / 华盛顿野外</span></span><span><bdi>T / W</bdi><span>两个野外群体</span></span></div>
      <div class="study-boundary">群体比较，非融合时间序列</div>`;
    window.AtlasI18n?.refresh(host);
  }
  window.AtlasStudyDesign={render};
})();
