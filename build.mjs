import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const output=path.join(root,'docs');
const locales=JSON.parse(fs.readFileSync(path.join(root,'source/ui.json'),'utf8'));
const origin='https://lyullee.github.io';
const styleVersion=createHash('sha256').update(fs.readFileSync(path.join(root,'assets/style.css'))).digest('hex').slice(0,10);
const catalog=JSON.parse(fs.readFileSync(path.join(root,'source/catalog.json'),'utf8'));
const categories=catalog.categories;
const names=catalog.names;
const projectIds=categories.flat();
const projectCount=projectIds.length;
if(new Set(projectIds).size!==projectCount)throw new Error('Duplicate project in catalog');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
function inline(s){return esc(s).replace(/\[([^\]]+)\]\((https?:\/\/[^)]+|mailto:[^)]+)\)/g,'<a href="$2">$1</a>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>');}
function markdown(s){return s.trim().split(/\n\s*\n/).map(block=>block.startsWith('- ')?'<ul>'+block.split('\n').map(line=>'<li>'+inline(line.replace(/^- /,''))+'</li>').join('')+'</ul>':'<p>'+inline(block.replaceAll('\n',' '))+'</p>').join('\n');}
const languagePath=lang=>lang==='en'?'/':`/${lang}/`;
const visual=`<div class="visual" aria-hidden="true"><div class="visual-label"><span class="signal"></span> RESEARCH FIELD NOTES <span>01—${projectCount}</span></div>
<svg viewBox="0 0 480 350" role="presentation"><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#c5cec8" stroke-width=".6"/></pattern></defs><rect x="0" y="0" width="480" height="350" fill="url(#grid)"/><path d="M32 256H446M65 300V40" fill="none" stroke="#80948c"/><path d="M65 245C120 245 125 140 178 140S234 218 287 155 361 73 430 67" fill="none" stroke="#b9523d" stroke-width="3"/><path d="M65 242C128 240 142 168 178 161S247 209 290 172 369 105 430 90" fill="none" stroke="#305e61" stroke-width="2" stroke-dasharray="6 6"/><path d="M65 247C120 247 125 125 178 125S234 201 287 139 361 59 430 54L430 81C361 88 340 129 287 170S231 237 178 155 120 245 65 250Z" fill="#b9523d" opacity=".1"/><g fill="#f8f7f2" stroke="#b9523d" stroke-width="2"><circle cx="178" cy="140" r="5"/><circle cx="287" cy="155" r="5"/><circle cx="430" cy="67" r="5"/></g><g font-family="monospace" font-size="10" fill="#62736d"><text x="73" y="58">RESPONSE</text><text x="368" y="279">MODEL STATE →</text><text x="146" y="116">assumptions</text><text x="280" y="126">verification</text><text x="342" y="43">evidence</text><text x="37" y="260">0</text></g><g transform="translate(102 310)" font-family="monospace" font-size="10"><path d="M0 0H25" stroke="#b9523d" stroke-width="2"/><text x="33" y="3" fill="#62736d">physical model</text><path d="M185 0H210" stroke="#305e61" stroke-width="2" stroke-dasharray="5 4"/><text x="218" y="3" fill="#62736d">reference</text></g></svg><div class="visual-bottom"><span>H₂ / PROCESS / MATERIALS</span><span>CONCEPTUAL MODEL DIAGRAM</span></div></div>`;
fs.mkdirSync(output,{recursive:true});
fs.cpSync(path.join(root,'assets'),path.join(output,'assets'),{recursive:true});
for(const [lang,t] of Object.entries(locales)){
 const source=fs.readFileSync(path.join(root,`source/${lang}.md`),'utf8').replaceAll('\r\n','\n');
 const matches=[...source.matchAll(/^### \[([^\]]+)\]\((https:\/\/github\.com\/lyullee\/[^)]+)\)\n\n([\s\S]*?)(?=\n## |\n### \[|(?![\s\S]))/gm)];
 if(matches.length!==projectCount)throw new Error(`${lang}: expected ${projectCount} project descriptions, got ${matches.length}`);
 const foundIds=matches.map(m=>m[1]);
 if(new Set(foundIds).size!==projectCount || projectIds.some(id=>!foundIds.includes(id)))throw new Error(`${lang}: project coverage mismatch`);
 if(t.groups.length!==categories.length)throw new Error(`${lang}: category labels mismatch`);
 const aboutMatch=source.match(/## (?:About me|소개|关于我|自己紹介|À propos|Über mich|Sobre mí|मेरे बारे में)\n\n([\s\S]*?)(?=\n## |\n> )/);
 if(!aboutMatch)throw new Error(`${lang}: missing introduction`);
 const introduction=aboutMatch[1].replace(/\n>[^\n]*/g,'').trim();
 const publicationSection=source.match(/^## (.+)\n\n<!-- publications:start -->\n([\s\S]*?)\n<!-- publications:end -->/m);
 if(!publicationSection)throw new Error(lang+': missing publications');
 const publicationTitle=publicationSection[1];
 const publications=[...publicationSection[2].matchAll(/^### \[([^\]]+)\]\((https:\/\/[^)]+)\)\n\n([\s\S]*?)(?=\n\n### |(?![\s\S]))/gm)];
 if(publications.length===0)throw new Error(lang+': publication coverage mismatch');
 const publicationIntro=publicationSection[2].slice(0,publications[0].index).trim();
 const publicationCards=publications.map(p=>'<article class="publication"><h3><a href="'+esc(p[2])+'">'+esc(p[1])+' <span aria-hidden="true">↗</span></a></h3>'+markdown(p[3])+'</article>').join('\n');
 const projects=matches.map(m=>{
  const cat=categories.findIndex(c=>c.includes(m[1]));
  if(cat<0)throw new Error(`Unclassified project ${m[1]}`);
  return {id:m[1],href:m[2],body:m[3].trim(),cat};
 }).sort((a,b)=>categories.flat().indexOf(a.id)-categories.flat().indexOf(b.id));
 const cards=projects.map((p,index)=>{
  const paragraphs=p.body.split(/\n\s*\n/);
  const summary=paragraphs.shift();
  return `<article class="project" id="project-${esc(p.id)}" data-category="${p.cat}" data-search="${esc(p.id+' '+names[p.id]+' '+t.groups[p.cat]+' '+p.body)}"><div class="project-meta"><span>${esc(t.groups[p.cat])}</span><span>${String(index+1).padStart(2,'0')}</span></div><h3>${esc(names[p.id])}</h3><div class="project-id">${esc(p.id)}</div><div class="project-summary">${markdown(summary)}</div>${paragraphs.length?`<details><summary>${esc(t.detail)} <span aria-hidden="true">+</span></summary><div class="project-details">${markdown(paragraphs.join('\n\n'))}</div></details>`:''}<a class="repo-link" href="${esc(p.href)}">${esc(t.repo)} <span aria-hidden="true">↗</span></a></article>`;
 }).join('\n');
 const languageLinks=Object.keys(locales).map(l=>`<a href="${languagePath(l)}" lang="${l}" hreflang="${l}" ${l===lang?'aria-current="page"':''}>${esc(locales[l].lang)}</a>`).join('');
 const alternates=Object.keys(locales).map(l=>`<link rel="alternate" hreflang="${l}" href="${origin}${languagePath(l)}">`).join('\n');
 const html=`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ugwiyeon Lee (Lyul Lee) — ${esc(t.research)} &amp; Scientific Software</title><meta name="description" content="${esc(t.deck)}"><meta name="theme-color" content="#f7f6f0"><link rel="canonical" href="${origin}${languagePath(lang)}">${alternates}<link rel="alternate" hreflang="x-default" href="${origin}/"><meta property="og:type" content="website"><meta property="og:title" content="Ugwiyeon Lee (Lyul Lee) · Research & Scientific Software"><meta property="og:description" content="${esc(t.deck)}"><meta property="og:url" content="${origin}${languagePath(lang)}"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/style.css?v=${styleVersion}"><script src="/assets/app.js" defer></script><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Person',name:'Ugwiyeon Lee',alternateName:'Lyul Lee',url:origin,jobTitle:'Chemical Engineering Software Developer',affiliation:[{'@type':'Organization',name:'Korea Gas Safety Corporation'},{'@type':'Organization',name:'Chungbuk National University'}],sameAs:['https://github.com/lyullee','https://scholar.google.com/citations?user=WZn0QQwAAAAJ']})}</script></head><body>
<a class="skip" href="#main">${esc(t.software)}</a><header><div class="header-inner"><a class="brand" href="${languagePath(lang)}" aria-label="Ugwiyeon Lee (Lyul Lee) home"><span class="brand-mark">UL<span>.</span></span><span>Ugwiyeon Lee <span class="brand-alias">(Lyul Lee)</span><small>RESEARCH & SCIENTIFIC SOFTWARE</small></span></a><nav aria-label="${esc(t.menu)}"><a href="#about">${esc(t.about)}</a><a href="#research">${esc(t.research)}</a><a href="#publications">${esc(t.publications)}</a><a href="#software">${esc(t.software)}</a><a href="#contact">${esc(t.contact)}</a></nav><details class="language"><summary><span aria-hidden="true">◎</span> ${esc(t.lang)} <span aria-hidden="true">⌄</span></summary><div class="language-list">${languageLinks}</div></details></div></header>
<main id="main"><section class="hero wrap"><div class="hero-copy"><p class="eyebrow"><span></span>${esc(t.eyebrow)}</p><h1>${t.hero}</h1><p class="hero-deck">${esc(t.deck)}</p><div class="hero-actions"><a class="button" href="#software">${esc(t.explore)} <span aria-hidden="true">↗</span></a><a class="text-link" href="https://scholar.google.com/citations?user=WZn0QQwAAAAJ">${esc(t.scholar)} ↗</a></div><div class="affiliation"><span>Ugwiyeon Lee / Lyul Lee</span><span>Korea Gas Safety Corporation</span><span>Chungbuk National University</span><span>Republic of Korea</span></div></div>${visual}</section>
<section id="about" class="about wrap section"><div class="section-heading"><span class="section-number">01 / ${esc(t.about)}</span><h2>${esc(t.name)}</h2><div class="mini-links"><a href="https://github.com/lyullee">GitHub ↗</a><a href="mailto:lyullee@gmail.com">${esc(t.primaryEmail)} ↗</a></div></div><div class="about-copy">${markdown(introduction)}</div></section>
<section id="research" class="research section"><div class="wrap"><div class="section-top"><div><span class="section-number">02 / ${esc(t.research)}</span><h2>${esc(t.fields)}</h2></div><p>${esc(t.fieldIntro)}</p></div><div class="focus-grid">${t.focus.map((title,i)=>`<div class="focus"><span class="focus-number">0${i+1}</span><h3>${esc(title)}</h3><p>${esc(t.focusText[i])}</p></div>`).join('')}</div></div></section>
<section id="publications" class="publications wrap section"><h2>${esc(publicationTitle)}</h2>${publicationIntro?'<div class="publication-intro">'+markdown(publicationIntro)+'</div>':''}<div class="publication-grid">${publicationCards}</div></section>
<section id="software" class="software wrap section"><div class="section-top"><div><span class="section-number">03 / ${esc(t.software)}</span><h2>${esc(t.library)}</h2></div><p>${esc(t.libraryIntro.replace('{count}',String(projectCount)))}</p></div><div class="controls"><div class="filters" role="group" aria-label="${esc(t.research)}"><button class="filter active" data-filter="all" aria-pressed="true">${esc(t.all)}</button>${t.groups.map((g,i)=>`<button class="filter" data-filter="${i}" aria-pressed="false">${esc(g)}</button>`).join('')}</div><label class="search"><span aria-hidden="true">⌕</span><input id="search" type="search" placeholder="${esc(t.search)}" aria-label="${esc(t.search)}"></label></div><p class="results" aria-live="polite"><span id="count">${projectCount}</span> ${esc(t.shown)}</p><div class="project-grid">${cards}</div><p class="empty" hidden>${esc(t.empty)}</p></section>
<section class="evidence"><div class="wrap evidence-inner"><div class="evidence-mark" aria-hidden="true">∴</div><h2>${esc(t.evidence)}</h2><p>${esc(t.evidenceText)}</p></div></section>
<section id="contact" class="contact wrap section"><div><span class="section-number">04 / ${esc(t.contact)}</span><h2>${esc(t.conversation)}</h2><p>${esc(t.contactText)}</p></div><div class="contact-links"><p class="email-label">${esc(t.primaryEmail)}</p><a class="email" href="mailto:lyullee@gmail.com">lyullee@gmail.com <span>↗</span></a><p class="secondary-email">${esc(t.secondaryEmail)} · <a href="mailto:lyullee@kgs.or.kr">lyullee@kgs.or.kr ↗</a></p><div><a href="https://scholar.google.com/citations?user=WZn0QQwAAAAJ">Google Scholar ↗</a><a href="https://github.com/lyullee">GitHub ↗</a></div></div></section></main>
<footer><div class="wrap"><div class="footer-top"><span>© 2026 Ugwiyeon Lee (Lyul Lee)</span><a href="https://github.com/lyullee/lyullee.github.io">Website source ↗</a></div><p>${esc(t.source)}</p><p>${esc(t.limits)}</p><div class="footer-languages">${languageLinks}</div></div></footer></body></html>`;
 const dest=lang==='en'?output:path.join(output,lang);
 fs.mkdirSync(dest,{recursive:true});
 fs.writeFileSync(path.join(dest,'index.html'),html);
 console.log(`${lang}: ${projects.length} projects`);
}
fs.writeFileSync(path.join(output,'.nojekyll'),'');
fs.writeFileSync(path.join(output,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
fs.writeFileSync(path.join(output,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.keys(locales).map(l=>`<url><loc>${origin}${languagePath(l)}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync(path.join(output,'404.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found — Ugwiyeon Lee</title><link rel="stylesheet" href="/assets/style.css?v=${styleVersion}"><main class="wrap section"><p class="eyebrow">404</p><h1>Page not found.</h1><p><a class="button" href="/">Back to research homepage ↗</a></p></main></html>`);
