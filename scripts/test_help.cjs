'use strict';
// Dependency-free behavioral checks for the shared help-bubble controller.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

let clock = 0, serial = 0, language = 'en', fallback = false;
const timers = new Map(), observers = [];
const setTimer = (fn, delay = 0) => { const id = ++serial; timers.set(id, {fn, at:clock + delay}); return id; };
function tick(ms) {
  const end = clock + ms;
  for (;;) {
    const next = [...timers].filter(([,t]) => t.at <= end).sort((a,b) => a[1].at - b[1].at)[0];
    if (!next) break;
    clock = next[1].at; timers.delete(next[0]); next[1].fn();
  }
  clock = end;
}
class FakeElement {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase(); this.attrs = new Map(); this.dataset = {};
    this.children = []; this.parentElement = null; this.listeners = new Map();
    this.className = ''; this.id = ''; this.textContent = ''; this.dir = '';
    this.style = {setProperty(name,value) {this[name] = value;}};
    this.rect = {left:200,top:100,width:28,height:28}; this.root = false; this.popoverOpen = false;
  }
  get isConnected() {return this.root || !!this.parentElement?.isConnected;}
  getBoundingClientRect() {
    const r = this.id === 'atlas-help-popover' ? {left:0,top:0,width:Math.min(340,Number.parseFloat(this.style.maxWidth)||340),height:92} : this.rect;
    return {...r,right:r.left + r.width,bottom:r.top + r.height};
  }
  setAttribute(name,value) {this.attrs.set(name,String(value));}
  getAttribute(name) {return this.attrs.has(name) ? this.attrs.get(name) : null;}
  removeAttribute(name) {this.attrs.delete(name);}
  matches(selector) {
    if (selector === ':popover-open') return this.popoverOpen;
    if (selector === 'dialog[open]') return this.tagName === 'DIALOG' && this.attrs.has('open');
    if (selector === 'button.atlas-help-trigger[data-help]') return this.tagName === 'BUTTON' && this.className.includes('atlas-help-trigger') && this.dataset.help !== undefined;
    return false;
  }
  closest(selector) {for(let el=this;el;el=el.parentElement)if(el.matches(selector))return el;return null;}
  contains(other) {for(let el=other;el;el=el.parentElement)if(el===this)return true;return false;}
  append(el) {el.remove();this.children.push(el);el.parentElement=this;}
  remove() {if(this.parentElement){this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.parentElement=null;}}
  addEventListener(type,fn) {const list=this.listeners.get(type)||[];list.push(fn);this.listeners.set(type,list);}
  showPopover() {this.popoverOpen=true;}
  hidePopover() {this.popoverOpen=false;}
}
const body = new FakeElement('body');body.root=true;
const document = {
  body, documentElement:{lang:'en'}, readyState:'complete', activeElement:null, listeners:new Map(),
  addEventListener:FakeElement.prototype.addEventListener,
  createElement(tag) {const el=new FakeElement(tag);if(fallback)el.showPopover=undefined;return el;},
  querySelectorAll(selector) {const found=[];function walk(el){if(el.matches(selector))found.push(el);el.children.forEach(walk);}walk(body);return found;}
};
const window = {
  innerWidth:1000,innerHeight:700,listeners:new Map(),addEventListener:FakeElement.prototype.addEventListener,
  AtlasI18n:{getLanguage:()=>language,translate:text=>text==='解释'?({en:'Explanation',he:'הסבר',zh:'解释'}[language]):text}
};
class FakeMutationObserver {
  constructor(fn) {this.fn=fn;this.active=false;observers.push(this);}
  observe() {this.active=true;}
  disconnect() {this.active=false;}
}
const context={window,document,Element:FakeElement,MutationObserver:FakeMutationObserver,ResizeObserver:class {observe(){} disconnect(){}},setTimeout:setTimer,clearTimeout:id=>timers.delete(id),requestAnimationFrame:fn=>setTimer(fn,16),cancelAnimationFrame:id=>timers.delete(id)};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/help.js'),'utf8'),context,{filename:'help.js'});
function emit(owner,type,props={}) {
  const event={target:owner,relatedTarget:null,pointerType:'mouse',defaultPrevented:false,propagationStopped:false,preventDefault(){this.defaultPrevented=true;},stopPropagation(){this.propagationStopped=true;},...props};
  for(const fn of owner.listeners.get(type)||[])fn(event);
  return event;
}
const send=(type,target,props={})=>emit(document,type,{target,...props});
const popup=()=>{let result=null;function walk(el){if(el.id==='atlas-help-popover')result=el;el.children.forEach(walk);}walk(body);return result;};
const trigger=(parent=body)=>{const b=new FakeElement('button');b.className='atlas-help-trigger';b.dataset.help='解释';b.dataset.helpLabel='';parent.append(b);return b;};
const a=trigger(), b=trigger();
const hover=el=>{send('pointerover',el);tick(160);};
const reset=()=>{window.AtlasHelp.close();document.activeElement=null;send('pointerout',a);send('pointerout',b);tick(250);};

// Hover delay, screen-reader description, translation, and pointer dismissal.
a.setAttribute('aria-describedby','existing-note');
send('pointerover',a);tick(159);assert.equal(popup(),null);tick(1);
assert.equal(popup().textContent,'Explanation');assert.equal(popup().getAttribute('role'),'tooltip');
assert.equal(a.getAttribute('aria-describedby'),'existing-note atlas-help-popover');
assert.equal(a.getAttribute('aria-expanded'),'true');
send('pointerout',a);tick(219);assert(popup());tick(1);assert.equal(popup(),null);
assert.equal(a.getAttribute('aria-describedby'),'existing-note');assert.equal(a.getAttribute('aria-expanded'),'false');

// The bubble remains open while the pointer moves into it, then closes on departure.
hover(a);const bubble=popup();send('pointerout',a,{relatedTarget:bubble});emit(bubble,'pointerenter');tick(500);assert.equal(popup(),bubble);
emit(bubble,'pointerleave');tick(220);assert.equal(popup(),null);

// Keyboard focus opens immediately and Tab/blur dismisses, even after Enter/click pinning.
document.activeElement=a;send('focusin',a);assert(popup());
send('click',a);document.activeElement=b;send('focusout',a,{relatedTarget:b});tick(220);assert.equal(popup(),null);
reset();

// Touch does not synthesize a hover bubble. Taps toggle it and stop label/app actions.
send('pointerover',a,{pointerType:'touch'});tick(500);assert.equal(popup(),null);
const tap=send('click',a);assert(popup());assert(tap.defaultPrevented&&tap.propagationStopped);
send('pointerout',a,{pointerType:'touch'});tick(500);assert(popup());
send('click',a);assert.equal(popup(),null);reset();

// Escape consumes only the open help dismissal; a native dialog remains open.
const dialog=new FakeElement('dialog');dialog.setAttribute('open','');body.append(dialog);const modalTrigger=trigger(dialog);
send('click',modalTrigger);assert.equal(popup().parentElement,dialog);assert(popup().popoverOpen);
const escape=send('keydown',modalTrigger,{key:'Escape'});assert(escape.defaultPrevented&&escape.propagationStopped);assert.equal(popup(),null);assert(dialog.attrs.has('open'));
const noPopupEscape=send('keydown',modalTrigger,{key:'Escape'});assert(!noPopupEscape.defaultPrevented);
send('pointerout',modalTrigger);

// Outside click, removal of a dynamic anchor, and replacement with another anchor.
send('click',a);send('click',body);assert.equal(popup(),null);
send('click',a);send('click',b);assert.equal(a.getAttribute('aria-expanded'),'false');assert.equal(b.getAttribute('aria-expanded'),'true');
b.remove();observers.filter(o=>o.active).forEach(o=>o.fn());assert.equal(popup(),null);body.append(b);

// Language change clears old text and refreshes labels; the next open uses the new language.
send('click',a);language='he';emit(document,'atlas-language-change');assert.equal(popup(),null);
assert.equal(a.getAttribute('aria-label'),'מידע נוסף');send('click',a);assert.equal(popup().textContent,'הסבר');assert.equal(popup().dir,'rtl');reset();
language='en';emit(document,'atlas-language-change');

// Position stays in the viewport, and browsers without Popover still get a visible panel.
a.rect={left:970,top:670,width:28,height:28};send('click',a);assert(Number.parseFloat(popup().style.left)>=12);assert(Number.parseFloat(popup().style.left)+340<=988);assert(Number.parseFloat(popup().style.top)+92<=688);assert.equal(popup().dataset.placement,'top');reset();
fallback=true;send('click',a);assert.equal(popup().getAttribute('popover'),null);assert.equal(popup().style.visibility,'visible');reset();

// Public HTML contract safely escapes content and labels.
assert(window.AtlasHelp.button('"<script>&\'').includes('data-help="&quot;&lt;script&gt;&amp;&#39;"'));
assert(window.AtlasHelp.button('text').includes('type="button"'));
console.log('Help behavior passed: hover, focus, touch, Escape, modal, outside click, dynamic removal, language, positioning, fallback, escaping.');
