// Measure the rendered lesson without detaching any text, styling or controls.
({items, reading, after}) => {
  const lesson = document.querySelector('main article.lesson-body, main article')
  const feedback = '[data-homework-feedback],[data-quiz-feedback],[data-feedback],.quiz-feedback,.answer,[data-answer],[data-solution],[data-answer-key],[data-rubric]'
  const privateArea = 'input,textarea,select,dialog,[contenteditable],[data-save-key],.tutor-chat,[data-private],[data-author],script,style,template,noscript,svg title,svg desc,[data-chat]'
  const skip = feedback + ',' + privateArea + ',nav,[data-homework-open],.homework-paper,[aria-hidden=true]'
  const blocks = 'p,h1,h2,h3,h4,h5,h6,li,td,th,figcaption,div,pre,dt,dd,blockquote,section'
  const scroll = new Map([[window, [scrollX, scrollY]]])
  const restore = document.adoptedStyleSheets.slice()
  const sample = new CSSStyleSheet()
  // Include paint-only layers in hit testing. The rule has no box or visibility properties.
  sample.replaceSync('*{pointer-events:auto!important}')
  const memo = new Map()
  const colors = new Map()
  const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true})
  function color(value) {
    if (!colors.has(value)) {
      ctx.clearRect(0,0,1,1)
      ctx.fillStyle = value
      ctx.fillRect(0,0,1,1)
      colors.set(value, Array.from(ctx.getImageData(0,0,1,1).data, n => n / 255))
    }
    return colors.get(value)
  }
  const blend = (a,b,opacity=1) => b.map((v,i) => v + (a[i]-v)*a[3]*opacity)
  function luminance(rgb) {
    return rgb.reduce((v,x,i) => v + [.2126,.7152,.0722][i] *
      (x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4), .05)
  }
  function nodes(el, excluded) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const all = []
    while (walker.nextNode()) {
      const n = walker.currentNode
      if (!n.textContent.trim() || n.parentElement.closest(excluded)) continue
      if (n.parentElement.closest('details:not([open])')) continue
      all.push(n)
    }
    return all
  }
  function inspect(node) {
    const el = node.parentElement
    const style = getComputedStyle(el)
    let opacity = 1, complex = false, opaque = false
    const parents = [], layers = []
    for (let p=el; p; p=p.parentElement) {
      const s = getComputedStyle(p)
      if (s.display === 'none' || s.contentVisibility === 'hidden' || s.visibility !== 'visible') return 'hidden'
      opacity *= Number(s.opacity)
      if (s.filter !== 'none' || s.mixBlendMode !== 'normal') complex = true
      if (!opaque) {
        const bg = color(s.backgroundColor)
        layers.push(bg)
        opaque = bg[3] === 1
        if (s.backgroundImage !== 'none' && (p !== document.body || !opaque || s.backgroundImage.includes('url('))) complex = true
      }
      if (p.scrollHeight > p.clientHeight || p.scrollWidth > p.clientWidth)
        if (!scroll.has(p) && p !== document.scrollingElement) scroll.set(p, [p.scrollLeft,p.scrollTop])
      parents.push(p)
    }
    const ink = color(el.closest('svg') ? style.fill : (style.webkitTextFillColor || style.color))
    if (opacity*ink[3] === 0 || parseFloat(style.fontSize)<1) return 'transparent'
    const bg = layers.reverse().reduce((b,a) => blend(a,b),[1,1,1])
    const ratio = luminance(blend(ink,bg,opacity))/luminance(bg)
    const contrast = Math.max(ratio,1/ratio)
    if (contrast < 1.5 && !complex) return 'contrast'
    if (contrast < 3) complex = true
    el.scrollIntoView({block:'center', inline:'center', behavior:'instant'})
    const range = new Range()
    range.selectNodeContents(node)
    const lines = [...range.getClientRects()].filter(r=>r.width && r.height)
    if (!lines.length) return 'empty'
    const clips = []
    for (const p of parents) {
      const s = getComputedStyle(p), b = p.getBoundingClientRect()
      if (s.clipPath !== 'none' || s.clip !== 'auto') {
        if (b.width<=1 || b.height<=1 || s.clipPath === 'inset(50%)') return 'clipped'
        complex = true
      }
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') clips.push([s,b])
    }
    for (const r of lines) {
      for (const [s,b] of clips) {
        if ((['clip','hidden'].includes(s.overflowX) && (r.left<b.left-2 || r.right>b.right+2)) ||
            (['clip','hidden'].includes(s.overflowY) && (r.top<b.top-3 || r.bottom>b.bottom+3))) return 'clipped'
      }
      const y = r.top+r.height/2
      const n = Math.max(1,Math.ceil(r.width/Math.max(10,parseFloat(style.fontSize))))
      for (let i=0;i<n;i++) {
        const x = r.left+r.width*(i+.5)/n
        if (x<0 || y<0 || x>=innerWidth || y>=innerHeight) {complex=true; continue}
        for (const front of document.elementsFromPoint(x,y)) {
          if (el.contains(front) || front.contains(el)) break
          let alpha=1
          for (let p=front;p;p=p.parentElement) alpha*=Number(getComputedStyle(p).opacity)
          if (!alpha) continue
          const s = getComputedStyle(front)
          if (color(s.backgroundColor)[3]*alpha>.99 && s.mixBlendMode==='normal') return 'covered'
          if (color(s.backgroundColor)[3] || s.backgroundImage!=='none' || s.filter!=='none' ||
              front.matches('canvas,svg,img,video') || front.textContent.trim()) complex=true
        }
      }
    }
    return complex ? 'inspect' : 'visible'
  }
  function state(t) {
    if (!memo.has(t)) memo.set(t,inspect(t))
    return memo.get(t)
  }
  const legible = s => s==='visible' || s==='inspect'
  const compact = s => s.replace(/\s+/g,'')
  function fragments(el) {
    const pieces=nodes(el,skip).map(t=>({node:t,status:state(t),text:t.textContent}))
    // Only suppress a whole, adjacent alternative whose complete wording is present.
    return pieces.filter(({node,status,text})=>{
      if (legible(status)) return true
      const parent=node.parentElement
      if (parent===el || compact(parent.textContent)!==compact(text)) return true
      const before=parent.previousSibling, next=parent.nextSibling
      return ![before,next].some(s=>s && compact(s.textContent)===compact(text) &&
        pieces.some(p=>legible(p.status) && (p.node===s || s.contains(p.node)) && compact(p.text)===compact(text)))
    })
  }
  try {
    document.adoptedStyleSheets=[...restore,sample]
    const leaked = !after && lesson && [...lesson.querySelectorAll(feedback)].some(e=>
      nodes(e,privateArea+',summary').some(t=>legible(state(t))))
    if (reading) {
      if (!lesson) return {text:'',incomplete:true,issues:[]}
      const chunks=[], issues=[], inactive=[]
      const controlled = new Set([...lesson.querySelectorAll('[aria-controls]')].filter(e=>
        !e.matches(':disabled') && e.tabIndex>=0 && e.getClientRects().length
      ).flatMap(e=>e.getAttribute('aria-controls').split(/\s+/)))
      const panels = new Map()
      for (const id of controlled) {
        const panel=document.getElementById(id)
        if (panel && lesson.contains(panel) && !panel.closest(privateArea+','+feedback))
          panels.set(id,panel.hidden?'awaiting_action':'shown')
      }
      let previous
      for (const part of fragments(lesson)) {
        const p=part.node.parentElement, block=p.closest(blocks) || p
        // Offline enhancement controls are unavailable, not missing prose. Critical
        // anchors above are always checked, including text used as an interactive quote.
        const group = p.closest('[hidden]')
        if (part.status==='hidden' && group && panels.get(group.id)==='awaiting_action') continue
        if (part.status==='hidden' && p.closest('button[type=button][data-interactive-action]') &&
            !p.closest('p,blockquote,td,th')) {
          inactive.push({anchor:p.closest('[id]')?.id||'',status:'inactive_action'})
          continue
        }
        if (part.status==='hidden' && group && p.closest('button,label') &&
            group.querySelector('input,select') && !group.closest('p,blockquote,td,th')) {
          inactive.push({anchor:p.closest('[id]')?.id||'',status:'inactive_control'})
          continue
        }
        if (block!==previous) chunks.push('\n')
        previous=block
        if (part.status!=='visible') {
          issues.push({anchor:p.closest('[id]')?.id || '', paragraph:[...lesson.querySelectorAll(blocks)].indexOf(block)+1,
                       status:part.status, accessibility:p.closest('.sr-only')?'check':'unverified'})
        }
        if (legible(part.status)) {
          if (p.closest('svg text')) chunks.push(' ')
          chunks.push(part.text)
        }
        else chunks.push('〔此处未读到〕')
      }
      const media=[...lesson.querySelectorAll('svg,img,video,audio,canvas,math')].filter(e=>!e.closest(feedback+','+privateArea+',details:not([open])'))
        .map(e=>({anchor:e.closest('[id]')?.id||'',type:e.localName,review:'核对图示、声音或过程与文字的对应关系'}))
      return {text:chunks.join('').trim(),issues,inactive,panels:Object.fromEntries(panels),media,leaked,incomplete:!!(issues.length || leaked),
              mask:privateArea+','+feedback}
    }
    let previous
    const rows=items.map(item=>{
      const el=document.getElementById(item.id)
      const row={...item,text:'',status:'visible'}
      if (!el || !lesson?.contains(el)) row.status='missing'
      else if (previous && (previous.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_PRECEDING)) row.status='order'
      else {
        const pieces=fragments(el)
        const bad=pieces.filter(p=>!legible(p.status))
        const rect=el.getBoundingClientRect()
        row.box=[rect.width,rect.height].map(Math.round)
        row.text=pieces.filter(p=>legible(p.status)).map(p=>p.text).join('')
        row.fragments=pieces.length
        if (!pieces.length) row.status='hidden'
        else if (bad.length) {
          row.status=bad.length===pieces.length ? bad[0].status : 'partial'
          row.loss=bad.map(p=>({fragment:pieces.indexOf(p)+1,reason:p.status}))
        } else if (pieces.some(p=>p.status==='inspect')) row.status='inspect'
      }
      if (el) previous=el
      return row
    })
    if (leaked && rows.length) {rows[0].status='leak';rows[0].premature_feedback=true}
    return rows
  } finally {
    document.adoptedStyleSheets=restore
    for (const [el,[left,top]] of scroll) el.scrollTo({left,top,behavior:'instant'})
  }
}
