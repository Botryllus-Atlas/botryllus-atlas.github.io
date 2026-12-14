// Self-contained Web Worker. Input {q, db:[{id,seq}], progress?:true}.
// Local Smith–Waterman–Gotoh scoring. A gap of length L costs 11 + (L - 1).
// Raw scores only. No composition adjustment, E-values or significance calls.
(function () {
  'use strict';
  const alphabet = 'ARNDCQEGHILKMFPSTWYVBZX';
  const OPEN = 11, EXT = 1, MAX = 6000;
  // Standard BLOSUM62, lower triangle in alphabet order.
  const tri = [
    [ 4],
    [-1, 5],
    [-2, 0, 6],
    [-2,-2, 1, 6],
    [ 0,-3,-3,-3, 9],
    [-1, 1, 0, 0,-3, 5],
    [-1, 0, 0, 2,-4, 2, 5],
    [ 0,-2, 0,-1,-3,-2,-2, 6],
    [-2, 0, 1,-1,-3, 0, 0,-2, 8],
    [-1,-3,-3,-3,-1,-3,-3,-4,-3, 4],
    [-1,-2,-3,-4,-1,-2,-3,-4,-3, 2, 4],
    [-1, 2, 0,-1,-3, 1, 1,-2,-1,-3,-2, 5],
    [-1,-1,-2,-3,-1, 0,-2,-3,-2, 1, 2,-1, 5],
    [-2,-3,-3,-3,-2,-3,-3,-3,-1, 0, 0,-3, 0, 6],
    [-1,-2,-2,-1,-3,-1,-1,-2,-2,-3,-3,-1,-2,-4, 7],
    [ 1,-1, 1, 0,-1, 0, 0, 0,-1,-2,-2, 0,-1,-2,-1, 4],
    [ 0,-1, 0,-1,-1,-1,-1,-2,-2,-1,-1,-1,-1,-2,-1, 1, 5],
    [-3,-3,-4,-4,-2,-2,-3,-2,-2,-3,-2,-3,-1, 1,-4,-3,-2,11],
    [-2,-2,-2,-3,-2,-1,-2,-3, 2,-1,-1,-2,-1, 3,-3,-2,-2, 2, 7],
    [ 0,-3,-3,-3,-1,-2,-2,-3,-3, 3, 1,-2, 1,-1,-2,-2, 0,-3,-1, 4],
    [-2,-1, 3, 4,-3, 0, 1,-1, 0,-3,-4, 0,-3,-3,-2, 0,-1,-4,-3,-3, 4],
    [-1, 0, 0, 1,-3, 3, 4,-2, 0,-3,-3, 1,-1,-3,-1, 0,-1,-3,-2,-2, 1, 4],
    [ 0,-1,-1,-1,-2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-2, 0, 0,-2,-1,-1,-1,-1,-1]
  ];
  const B = tri.map((_,i) => Int8Array.from(tri.map((r,j)=>i>=j?tri[i][j]:r[i])));
  const idx = new Int8Array(128).fill(-1);
  for (let i=0; i<alphabet.length; ++i) idx[alphabet.charCodeAt(i)]=i;

  function clean(s) {
    if (typeof s!=='string' || s.length>100000) throw Error('Enter one protein sequence up to 6,000 residues.');
    s=s.trim().replace(/\r\n?/g,'\n');
    if (s[0]==='>') s=s.replace(/^>[^\n]*/, '');
    if (s.includes('>')) throw Error('Enter a single FASTA record.');
    s=s.replace(/\s/g,'').replace(/\*$/,'');
    if (!s || s.length>MAX) throw Error('Enter one protein sequence up to 6,000 residues.');
    if (/[^ARNDCQEGHILKMFPSTWYVBZX]/i.test(s)) throw Error('Use the 20 standard protein letters, B, Z or X. Remove gaps and internal stops.');
    return s.toUpperCase();
  }

  function search(data) {
    const q=clean(data.q), n=q.length;
    if (!Array.isArray(data.db) || !data.db.length || data.db.length>500) throw Error('Invalid protein panel.');
    let total=0;
    const db=data.db.map(({id,seq},index) => {
      const t=clean(seq);
      if ((total+=t.length)>300000) throw Error('Protein panel too large.');
      return {id,t,index};
    });
    const prof=B.map(row=>{
      const p=new Int8Array(n+1);
      for(let j=1;j<=n;j++) p[j]=row[idx[q.charCodeAt(j-1)]];
      return p;
    });
    const h=new Int32Array(n+1), f=new Int32Array(n+1);
    // Fast pass uses O(query length) score storage. Only the ten best targets
    // are rescored for traceback. Ties prefer the first row-major endpoint.
    function score(t) {
      h.fill(0); f.fill(-OPEN);
      let best=0;
      for(let i=0;i<t.length;i++) {
        const p=prof[idx[t.charCodeAt(i)]];
        let left=0, diag=0, e=-OPEN;
        for(let j=1; j<=n; j++) {
          const up=h[j];
          e=Math.max(e-EXT,left-OPEN);
          const v=Math.max(f[j]-EXT,up-OPEN);
          f[j]=v;
          left=Math.max(0,diag+p[j],e,v);
          h[j]=left;
          diag=up;
          best=Math.max(best,left);
        }
      }
      return best;
    }
    let done=0, last=0;
    for(const r of db) {
      r.score=score(r.t);
      done+=r.t.length;
      if(data.progress && done/total*95>=last+3) {
        last=Math.floor(done/total*95);
        self.postMessage({progress:last});
      }
    }
    const top=db.filter(r=>r.score>0).sort((a,b)=>b.score-a.score || a.index-b.index).slice(0,10);
    // One reusable byte per cell. Bits 0–1 select stop, diagonal, left or up.
    // Bits 2 and 3 track extensions inside horizontal and vertical gaps.
    const trace=new Uint8Array(n*Math.max(0,...top.map(r=>r.t.length)));
    function align({id,t,score}) {
      h.fill(0); f.fill(-OPEN);
      let endI=0,endJ=0, best=0;
      for(let i=0;i<t.length;i++) {
        const p=prof[idx[t.charCodeAt(i)]];
        let left=0,diag=0,e=-OPEN;
        for(let j=1;j<=n;j++){
          const up=h[j],d=diag+p[j];
          let flag=(e-EXT>left-OPEN?4:0)|(f[j]-EXT>up-OPEN?8:0);
          e=Math.max(e-EXT,left-OPEN);
          const v=Math.max(f[j]-EXT,up-OPEN);
          f[j]=v;
          left=Math.max(0,d,e,v);
          h[j]=left;
          diag=up;
          trace[i*n+j-1]=flag | (left===0?0:left===d?1:left===e?2:3);
          if(left>best){best=left; endI=i+1; endJ=j;}
        }
      }
      if(best!==score) throw Error('Score verification failed.');
      let i=endI,j=endJ,state=0,identities=0,positives=0;
      const qa=[],ta=[],ma=[];
      while(i && j) {
        const bits=trace[(i-1)*n+j-1];
        state=state || (bits&3);
        if(state===0) break;
        if(state===1) {
          const a=q[--j], b=t[--i], positive=prof[idx[b.charCodeAt(0)]][j+1]>0;
          qa.push(a); ta.push(b); ma.push(a===b?a:positive?'+':' ');
          if(a===b) identities++;
          if(positive) positives++;
          state=0;
        } else if(state===2) {
          qa.push(q[--j]); ta.push('-'); ma.push(' ');
          state=(bits&4)?2:0;
        } else {
          qa.push('-'); ta.push(t[--i]); ma.push(' ');
          state=(bits&8)?3:0;
        }
      }
      const length=qa.length;
      return {id,score,identity:100*identities/length,identities,positives,length,
        qStart:j+1,qEnd:endJ,tStart:i+1,tEnd:endI,qLen:n,tLen:t.length,
        qAln:qa.reverse().join(''),tAln:ta.reverse().join(''),mid:ma.reverse().join('')};
    }
    return top.map(align);
  }
  self.onmessage = function ({data}) {
    try {self.postMessage({hits:search(data)});}
    catch(err){self.postMessage({error:err.message || 'Could not align this sequence.'});}
  };
})();
