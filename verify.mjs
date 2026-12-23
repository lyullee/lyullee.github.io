import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const output=path.join(root,'docs');
const locales=JSON.parse(fs.readFileSync(path.join(root,'source/ui.json'),'utf8'));
const catalog=JSON.parse(fs.readFileSync(path.join(root,'source/catalog.json'),'utf8'));
const expectedIds=catalog.categories.flat();
const projectCount=expectedIds.length;
let expectedPaperLinks;
for(const lang of Object.keys(locales)){
 const file=path.join(output,lang==='en'?'index.html':`${lang}/index.html`);
 const html=fs.readFileSync(file,'utf8');
 assert.equal((html.match(/<article class="project"/g)||[]).length,projectCount,`${lang}: project count`);
 assert.ok(html.includes(`<html lang="${lang}">`),`${lang}: language`);
 assert.ok(!html.includes('\uFFFD'),`${lang}: text encoding`);
 if(lang==='en')assert.equal((html.match(/<details><summary>/g)||[]).length,projectCount,'English project detail count');
 const source=fs.readFileSync(path.join(root,'source',lang+'.md'),'utf8').replaceAll('\r\n','\n');
 const paperBlock=source.match(/<!-- publications:start -->\n([\s\S]*?)\n<!-- publications:end -->/);
 const paperLinks=[...paperBlock[1].matchAll(/^### \[[^\]]+\]\((https:\/\/[^)]+)\)$/gm)].map(m=>m[1]);
 const paperSection=html.match(/<section id="publications"[\s\S]*?<\/section>/);
 assert.ok(paperSection&&paperLinks.length>0,lang+': publications section');
 const publishedLinks=[...paperSection[0].matchAll(/<h3><a href="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(publishedLinks,paperLinks,lang+': publications');
 assert.equal(new Set(paperLinks).size,paperLinks.length,lang+': unique publications');
 expectedPaperLinks??=paperLinks;
 assert.deepEqual(paperLinks,expectedPaperLinks,lang+': common publication order');
 assert.ok(paperSection[0].includes('class="publication-intro"'),lang+': publication introduction');
 for(const value of ['Korea Gas Safety Corporation','Chungbuk National University','mailto:lyullee@gmail.com','mailto:lyullee@kgs.or.kr'])assert.ok(html.includes(value),lang+': '+value);
 const projectIds=[...html.matchAll(/<article class="project" id="project-([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual([...projectIds].sort(),[...expectedIds].sort(),`${lang}: exact project coverage`);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length,`${lang}: unique IDs`);
 for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  const target=match[1].split('?')[0];
  if(target.startsWith('#')){assert.ok(ids.includes(target.slice(1)),`${lang}: ${target}`);continue;}
  if(!target.startsWith('/'))continue;
  const location=path.join(output,target.endsWith('/')?`${target}index.html`:target);
  assert.ok(fs.existsSync(location),`${lang}: missing ${target}`);
 }
 console.log(`${lang}: ${projectCount} projects, ${paperLinks.length} journal articles, language/asset/anchor links, encoding and IDs pass`);
}
console.log('All static-site checks passed.');
