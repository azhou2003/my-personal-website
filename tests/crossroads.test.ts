import assert from 'node:assert/strict';
import test from 'node:test';
import { cabins, CrewSimulation, roomBounds, type Room } from '../src/animation/crew';
import { randomSource } from '../src/animation/sky';
import { lift } from '../src/animation/layout.json';
import { doors } from '../src/animation/doors.json';
import { article, posts, renderMarkdown } from '../src/lib/markdown';

test('production filters the QA fixture before lookup and never accepts paths as slugs', async () => {
  const previous=process.env.NODE_ENV;
  try {
    Object.assign(process.env, {NODE_ENV:'production'});
    assert.ok(posts().every(post=>post.slug!=='markdown-qa-showcase'));
    assert.equal(await article('markdown-qa-showcase'),null);
    assert.equal(await article('../posts/landslide'),null);
    assert.ok((await article('landslide'))?.html.includes('winter morning'));
  } finally {
    if(previous===undefined) Reflect.deleteProperty(process.env,'NODE_ENV');
    else Object.assign(process.env,{NODE_ENV:previous});
  }
});

test('reading supports math and code without raw executable markup', async () => {
  const html=await renderMarkdown('Inline $a+b$\n\n```js\nconst sum = 2;\n```\n\n<script>bad()</script>\n\n[x](javascript:bad)');
  assert.match(html,/katex/);
  assert.match(html,/hljs/);
  assert.doesNotMatch(html,/script>|javascript:/);
});

test('Pandora footnote links and return arrows resolve to the corresponding targets',async()=>{
  const post=await article('pandora');
  assert.ok(post);
  const {html}=post;
  const references=[...html.matchAll(/<a href="#([^"]+)" id="([^"]+)" data-footnote-ref aria-describedby="([^"]+)"/g)];
  assert.ok(references.length>0);
  const label=html.match(/<h2[^>]+id="([^"]+)"[^>]*>Footnotes<\/h2>/)?.[1];
  assert.ok(label);
  for(const [,noteId,referenceId,labelId] of references){
    assert.equal(labelId,label);
    const note=[...html.matchAll(/<li id="([^"]+)">([\s\S]*?)<\/li>/g)].find(([,id])=>id===noteId);
    assert.ok(note,`Missing footnote target #${noteId}`);
    assert.ok(note[2].includes(`href="#${referenceId}" data-footnote-backref`),`Missing return link to #${referenceId}`);
  }
});

test('archived callouts keep formatted quotes, line breaks and attributions without changing ordinary quotes',async()=>{
  const html=await renderMarkdown('> [!QUOTE] *First*  \n> *Second*\n>\n> — Author\n\n> [!WARN]\n> Check this\n\n> Plain quote');
  assert.match(html,/<blockquote data-callout="quote">\s*<p><em>First<\/em><br>\s*<em>Second<\/em><\/p>\s*<p>— Author<\/p>/);
  assert.match(html,/<blockquote data-callout="warning">\s*<p>\s*Check this/);
  assert.match(html,/<blockquote>\s*<p>Plain quote/);
  assert.doesNotMatch(html,/\[!/);
});

test('queued cabin journeys share the lift, keep clear of other crew and use only the rightmost portal',()=>{
  const sim=new CrewSimulation(randomSource(409));
  const routes:Room[]=['bridge','hall','library','workshop','hall','hall','bridge','lounge'];
  const seen=new Set<string>();
  function run(until:()=>boolean){
    const crossed=new Set<string>();
    let openings=0;
    let gate=0;
    let closing=false;
    for(let tick=0;tick<24000;tick++){
      const before=sim.carY;
      sim.step(1000/60);
      const next=sim.doorFrames.get('atrium') ?? doors.atrium.rest;
      if(next>gate){
        assert.ok(!closing,'gate reversed before closing');
        if(!gate) openings++;
      } else if(next<gate){
        assert.ok(closing || gate===8,'gate closed before fully open');
        closing=next!==0;
      }
      gate=next;
      if(sim.carY!==before){
        assert.ok(!sim.doorFrames.has('lift-bottom') && !sim.doorFrames.has('lift-top'));
      }
      if(sim.doorFrames.has('lift-bottom')) assert.equal(sim.carY,lift.bottomY);
      if(sim.doorFrames.has('lift-top')) assert.equal(sim.carY,lift.topY);
      for(const id of sim.doorFrames.keys()) assert.ok(cabins.some(name=>name===id) || ['atrium','lift-top','lift-bottom'].includes(id));
      for(const a of sim.actors){
        if(!a.visible) continue;
        if(a.clip){
          const {left,right}=roomBounds(a.clip);
          if(a.x<=left || a.x>=right) crossed.add(a.name);
        }
        if(a.x===doors.atrium.threshold[0] && a.y===168) seen.add(a.name);
        for(const b of sim.actors){
          if(a!==b && b.visible) assert.ok(Math.abs(a.x-b.x)>=16 || Math.abs(a.y-b.y)>=18, `${a.name} overlaps ${b.name}`);
        }
      }
      if(until()) {
        assert.equal(gate,0);
        assert.equal(openings,cabins.length);
        assert.equal(crossed.size,cabins.length,'each actor must walk through a room edge');
        return;
      }
    }
    assert.fail('crew stalled');
  }
  for(const name of cabins) sim.request(name,'cabin');
  run(()=>sim.actors.every(a=>a.room==='cabin'));
  assert.equal(seen.size,8); seen.clear();
  cabins.forEach((n,i)=>sim.request(n,routes[i]));
  run(()=>sim.actors.every((a,i)=>a.room===routes[i]));
  assert.equal(seen.size,8); assert.equal(sim.doorFrames.size,0);
});
