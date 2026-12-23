// All temporary observations live in this call. Paint order is captured before scrolling.
({items, reading, after, paint, stopBefore}) => {
  const lesson = document.querySelector('main article.lesson-body, main article')
  const feedback = '[data-homework-feedback],[data-quiz-feedback],[data-feedback],.quiz-feedback,.answer,[data-answer],[data-solution],[data-answer-key],[data-rubric],[data-grading]'
  const privateScope = 'dialog,[contenteditable]:not([contenteditable=false]),.tutor-chat,[data-private],[data-author],[data-chat],[data-homework-response],.homework-paper'
  const secret = privateScope+',[data-save-key]'
  const skip = [feedback,secret,'nav,[data-homework-open],script,style,template,noscript,svg title,svg desc,textarea,option'].join(',')
  const blocks = 'p,h1,h2,h3,h4,h5,h6,li,td,th,caption,summary,figcaption,div,pre,dt,dd,blockquote,section'
  const scroll = new Map([[window, [scrollX, scrollY]]])
  const elements=[...document.querySelectorAll('*')]
  const aligned=elements.length===paint.names.length && elements.every((e,i)=>e.localName.toLowerCase()===paint.names[i])
  const order=new Map(elements.map((e,i)=>[e,paint.orders[i]||0]))
  const generated=new Map(), covers=[]
  const memo=new Map(), colors=new Map()
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  // A page with a transparent root inherits the UA canvas, including in dark mode.
  const scheme=getComputedStyle(document.documentElement).colorScheme.split(' ')
  const darkCanvas=scheme.includes('dark') && (!scheme.includes('light') || matchMedia('(prefers-color-scheme:dark)').matches)
  const canvas=darkCanvas?[.07,.07,.07]:[1,1,1]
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
  function flatLayer(el,style,level,box=null) {
    const fill=color(style.backgroundColor)
    if (!fill[3] && style.backgroundImage==='none') return
    let opacity=box?Number(style.opacity):1, uncertain=false
    for(let p=el;p;p=p.parentElement) {
      const cs=getComputedStyle(p)
      opacity*=Number(cs.opacity)
      if(cs.filter!=='none'||cs.mixBlendMode!=='normal'||cs.clipPath!=='none') uncertain=true
    }
    if (opacity && style.visibility==='visible')
      covers.push({el,level,box,opacity,fill,uncertain:uncertain||style.backgroundImage!=='none'||style.transform!=='none'})
  }
  // The snapshot includes generated boxes and paint-only layers even when hit testing
  // deliberately ignores them. Use document coordinates relative to the scrolling owner.
  if(aligned) for (const [i,kind,level,[x,y,width,height]] of paint.generated) {
    if (!['after','before','marker'].includes(kind)) continue
    const el=elements[i], style=getComputedStyle(el,'::'+kind), parent=el.getBoundingClientRect()
    const offsetX=x-scrollX-parent.left, offsetY=y-scrollY-parent.top
    const fixed=style.position==='fixed'
    const rect=()=>{
      const r=el.getBoundingClientRect()
      return new DOMRect(fixed?x-scroll.get(window)[0]:r.left+offsetX,
                         fixed?y-scroll.get(window)[1]:r.top+offsetY,width,height)
    }
    if (style.position!=='static' && !(Number(style.zIndex)<0)) flatLayer(el,style,level,rect)
    if (!generated.has(el)) generated.set(el,{})
    generated.get(el)[kind]={style,rect,level}
  }
  for (const el of elements) {
    const style=getComputedStyle(el)
    if (['absolute','fixed','sticky'].includes(style.position) && el.getClientRects().length)
      flatLayer(el,style,order.get(el))
  }
  const contains=(box,x,y)=>x>=box.left && x<box.right && y>=box.top && y<box.bottom
  const legible=s=>s==='visible'||s==='inspect'
  const normalized=(el,text)=>el.closest('pre,code,math') || getComputedStyle(el).whiteSpace.startsWith('pre')
    ? text : text.replace(/[\t\n\r ]+/g,' ').trim()
  const isWhite=n=>n.nodeType===8 || n.nodeType===3&&!n.data.trim()
  function duplicate(part) {
    if (legible(part.status)) return false
    const owner=part.node.parentElement
    for(let branch=owner;branch && !branch.matches(blocks+',table,article,svg,button,label');branch=branch.parentElement) {
      if (!branch.matches('[hidden]') && getComputedStyle(branch).display!=='none' &&
          getComputedStyle(branch).visibility==='visible') continue
      const value=normalized(branch,branch.textContent)
      for(const side of ['previousSibling','nextSibling']) {
        let sibling=branch[side]
        while(sibling && isWhite(sibling)) sibling=sibling[side]
        if(sibling?.nodeType===3 && !branch.closest('pre,code,math') && !branch.children.length &&
           value && normalized(branch,sibling.data)===value && legible(state(sibling))) return true
        if(!sibling || sibling.nodeType!==1 || sibling.matches(blocks+','+skip) ||
           sibling.querySelector(skip+',sup,sub,math,svg,input,select') || branch.querySelector('sup,sub,math,svg,input,select')) continue
        if (branch.closest('pre,code,math') || ['lang','data-speaker','data-step','role'].some(k=>branch.getAttribute(k)!==sibling.getAttribute(k))) continue
        if (!value || normalized(sibling,sibling.innerText||'')!==value) continue
        const iter=document.createTreeWalker(sibling,NodeFilter.SHOW_TEXT)
        let full=true
        while(iter.nextNode()) if (iter.currentNode.data.trim() && !legible(state(iter.currentNode))) full=false
        if(full) return true
      }
    }
    return false
  }
  function shapeFill(el,x,y,bg) {
    // SVG geometry has its own paint stack. HTML ancestors do not describe its background.
    const svg=el.closest('svg')
    let uncertain=false, covered=false
    for (const obj of svg.querySelectorAll('rect,circle,ellipse,path,polygon,polyline,image,use')) {
      if (obj.closest('defs,clipPath,mask,symbol')) continue
      const b=obj.getBoundingClientRect()
      if(!contains(b,x,y)) continue
      const s=getComputedStyle(obj)
      if (s.visibility!=='visible'||s.fill==='none') continue
      if (!obj.isPointInFill || s.fill.startsWith('url(')) {uncertain=true;continue}
      const matrix=obj.getScreenCTM()
      if(!matrix || !obj.isPointInFill(new DOMPoint(x,y).matrixTransform(matrix.inverse()))) continue
      const c=color(s.fill)
      let opacity=Number(s.fillOpacity)
      for(let p=obj;p && p!==svg;p=p.parentElement) {
        const cs=getComputedStyle(p)
        opacity*=Number(cs.opacity)
        if(cs.clipPath!=='none'||cs.maskImage!=='none'||cs.filter!=='none') uncertain=true
      }
      if (obj.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING) {
        bg=blend(c,bg,opacity)
      } else if(opacity*c[3]>.99) covered=true
      else if(opacity*c[3]) uncertain=true
    }
    return {bg,uncertain,covered}
  }

  function inspect(node) {
    const el=node.parentElement, style=node.style || getComputedStyle(el)
    const svg=el.closest('svg text')
    let opacity=node.style?Number(style.opacity):1, complex=!aligned, opaque=false
    const parents=[], layers=[]
    for (let p=el;p;p=p.parentElement) {
      const s=getComputedStyle(p)
      if(s.display==='none'||s.contentVisibility==='hidden'||style.visibility!=='visible') return 'hidden'
      opacity*=Number(s.opacity)
      if(s.filter!=='none'||s.mixBlendMode!=='normal'||s.maskImage!=='none') complex=true
      if(!opaque) {
        const bg=color(s.backgroundColor)
        layers.push(bg)
        opaque=bg[3]===1
        if(s.backgroundImage!=='none' && (p!==document.body||!opaque||s.backgroundImage.includes('url('))) complex=true
      }
      if(p!==document.scrollingElement && !scroll.has(p) && (p.scrollHeight>p.clientHeight||p.scrollWidth>p.clientWidth))
        scroll.set(p,[p.scrollLeft,p.scrollTop])
      parents.push(p)
    }
    const ink=color(svg?style.fill:style.webkitTextFillColor||style.color)
    if(svg) {
      opacity*=Number(style.fillOpacity)
      if(style.fill==='none') return 'transparent'
      if(style.fill.startsWith('url(')) complex=true
    }
    if(!opacity || !ink[3] || parseFloat(style.fontSize)<1) return 'transparent'
    let base=layers.reverse().reduce((b,a)=>blend(a,b),canvas)
    if(node.style) base=blend(color(style.backgroundColor),base)
    const level=node.level??order.get(el)
    el.scrollIntoView({block:'center',inline:'center',behavior:'instant'})
    const range=new Range()
    if(!node.rect) range.selectNodeContents(node)
    const lines=(node.rect?[node.rect()]:[...range.getClientRects()]).filter(b=>b.width&&b.height)
    if(!lines.length) return 'empty'
    const clips=[]
    for(const p of parents) {
      const s=getComputedStyle(p), b=p.getBoundingClientRect()
      if(s.clipPath!=='none'||s.clip!=='auto') {
        if(b.width<=1||b.height<=1||s.clipPath==='inset(50%)') return 'clipped'
        complex=true
      }
      if(s.overflowX!=='visible'||s.overflowY!=='visible') clips.push([s,b])
    }
    const front=covers.filter(c=>c.box!==node.rect && (c.box||!c.el.contains(el)) &&
      (c.level>level||c.level===level && (el.compareDocumentPosition(c.el)&Node.DOCUMENT_POSITION_FOLLOWING)))
      .map(c=>({...c,bounds:c.box?c.box():c.el.getBoundingClientRect()})).sort((a,b)=>a.level-b.level)
    for(const r of lines) {
      for(const [s,b] of clips) {
        if((['clip','hidden'].includes(s.overflowX)&&(r.left<b.left-2||r.right>b.right+2))||
           (['clip','hidden'].includes(s.overflowY)&&(r.top<b.top-3||r.bottom>b.bottom+3))) return 'clipped'
      }
      const y=r.top+r.height/2
      const n=Math.max(1,Math.ceil(r.width/Math.max(3,parseFloat(style.fontSize)/3)))
      for(let i=0;i<n;i++) {
        const x=r.left+r.width*(i+.5)/n
        if(x<0||y<0||x>=innerWidth||y>=innerHeight) {complex=true;continue}
        let bg=base
        if(svg) {
          const v=shapeFill(el,x,y,bg)
          bg=v.bg
          if(v.uncertain) complex=true
          if(v.covered) return v.uncertain?'inspect':'covered'
        }
        let fg=blend(ink,bg,opacity)
        for(const c of front) {
          if(!contains(c.bounds,x,y)) continue
          if(c.uncertain) {complex=true;continue}
          if(c.fill[3]*c.opacity>.99) return 'covered'
          bg=blend(c.fill,bg,c.opacity)
          fg=blend(c.fill,fg,c.opacity)
        }
        const ratio=luminance(fg)/luminance(bg), contrast=Math.max(ratio,1/ratio)
        if(contrast<1.5 && !complex) return 'contrast'
        if(contrast<3) complex=true
        for(const other of document.elementsFromPoint(x,y)) {
          if(other.contains(el)) break
          if(other.closest('svg')===el.closest('svg') && svg) continue
          if(covers.some(c=>!c.box&&c.el===other)) continue
          const s=getComputedStyle(other)
          if(!Number(s.opacity)) continue
          if(color(s.backgroundColor)[3]===1 && s.opacity==='1' && s.mixBlendMode==='normal') return 'covered'
          if(s.backgroundImage!=='none'||other.matches('img,video,canvas')||other.textContent.trim()) complex=true
        }
      }
    }
    return complex?'inspect':'visible'
  }
  function state(node) {
    if(!memo.has(node)) memo.set(node,inspect(node))
    return memo.get(node)
  }
  const withheld='〔来源或显示待核〕'
  const unsafeExample=elements.some(e=>
    e.matches('select:disabled') && (e.multiple||!e.selectedOptions[0]||
    !(e.selectedOptions[0].defaultSelected||(!e.querySelector('[selected]')&&e.selectedIndex===0))) ||
    e.matches('input[readonly][data-public-example]')&&(e.type!=='text'||e.value!==e.defaultValue))
  const mask=secret+','+feedback+',textarea,iframe,'+(unsafeExample?'input,select':
    'select:not(:disabled),input:not([readonly][data-public-example])')
  const closed=el=>{
    for(let p=el;p;p=p.parentElement)
      if(p!==el && p.matches('details:not([open])')&&!p.querySelector(':scope > summary')?.contains(el)) return true
    return false
  }
  function fragments(root, publicPrompt=false) {
    const parts=[]
    function add(node,text,source,status) {
      const p=node.parentElement
      if(!text.trim()) {
        if(text) parts.push({node,text,status:'space',source})
        return
      }
      const part={node,text,status:status||state(node),source}
      if(part.status==='hidden' && p.closest('[aria-hidden=true]') && /^[\p{So}\p{Po}]$/u.test(text)) return
      if(!duplicate(part)) parts.push(part)
    }
    function pseudo(el,kind) {
      const box=generated.get(el)?.[kind]
      const content=(box?.style||getComputedStyle(el,'::'+kind)).content
      if(!content||['none','normal','""'].includes(content)) return
      if(!box && !el.getClientRects().length) return
      let value
      if(/^"(?:[^"\\]|\\.)*"$/.test(content)) {
        try {value=JSON.parse(content)} catch {}
      }
      const node={parentElement:el,...box}
      if(value!==undefined&&box) add(node,value,'css')
      else add(node,withheld,'css','inspect')
    }
    function visit(el) {
      if(el.nodeType===3) return add(el,el.data,'text')
      if(el.nodeType!==1||closed(el)) return
      const inline=el.closest('p,td,th,blockquote') && !el.closest('[data-homework],[data-quiz],[data-exercise]')
      if(el.matches(skip)) {
        if(inline && el.matches('[data-private],[data-chat],[contenteditable],textarea') && el.getClientRects().length)
          add({parentElement:el},withheld,'redacted','inspect')
        return
      }
      if(el.matches('td,th') && !el.textContent.trim() && !el.children.length) {
        add({parentElement:el,rect:()=>el.getBoundingClientRect()},'〔空格〕','cell')
        return
      }
      if(el.matches('input,select')) {
        const pick=el.localName==='select', selected=pick && el.selectedOptions[0]
        const fixed=pick ? el.disabled && !el.multiple && selected &&
          (selected.defaultSelected||(!el.querySelector('[selected]')&&el.selectedIndex===0)) :
          el.type==='text'&&el.readOnly&&el.hasAttribute('data-public-example')&&el.value===el.defaultValue
        const node={parentElement:el,rect:()=>el.getBoundingClientRect()}
        if(fixed) add(node,pick?selected.label:el.defaultValue,'example')
        else if((el.readOnly||el.disabled||inline) && el.type!=='hidden' && el.closest('p,li,td,th') && el.getClientRects().length)
          add(node,withheld,'control','inspect')
        return
      }
      if(el.matches('br')) return add({parentElement:el},'\n','break')
      pseudo(el,'before')
      if(el.matches('details:not([open])')) {
        const heading=el.querySelector(':scope > summary')
        if(heading) visit(heading)
      } else if(!el.matches('audio,video,canvas')) {
        for(const child of el.childNodes) visit(child)
      }
      pseudo(el,'after')
    }
    if((publicPrompt || !root.closest(skip)) && !closed(root)) visit(root)
    return parts
  }
  function formatted(part) {
    const el=part.node.parentElement, t=part.text
    if(part.status==='space') return part.source==='break'||el.closest('pre,code')?t:' '
    if(!legible(part.status)) return ''
    const power=el.closest('sup,sub')
    return power?(power.matches('sup')?'^':'_')+'{'+t+'}':t
  }
  try {
    const leaked=!after && !!lesson && [...lesson.querySelectorAll(feedback)].some(el=>
      !el.matches('details:not([open])')&&!closed(el)&&el.getClientRects().length && getComputedStyle(el).visibility==='visible' &&
      (el.innerText?.trim()||el.querySelector('img,svg,input,canvas')||generated.has(el)))
    if(reading) {
      if(!lesson) return {text:'',incomplete:true,issues:[]}
      const chunks=[], issues=[], inactive=[], sources=[], layout=[]
      const panels=new Map(), alternateFrames=new Map()
      for(const op of lesson.querySelectorAll('[aria-controls]')) {
        if(op.matches(':disabled')||op.tabIndex<0||!op.getClientRects().length) continue
        for(const id of op.getAttribute('aria-controls').split(/\s+/)) {
          const panel=document.getElementById(id)
          if(panel && lesson.contains(panel) && !panel.closest(skip)) panels.set(id,panel.hidden?'awaiting_action':'shown')
        }
      }
      const index=[...lesson.querySelectorAll(blocks)]
      const stop=stopBefore && document.getElementById(stopBefore)
      let previous, row, cut
      for(const part of fragments(lesson)) {
        const p=part.node.parentElement
        const block=p.closest('svg text')||p.closest(blocks)||p
        if(stop && cut===undefined && stop.contains(p)) {
          // Do not include the selection or the subsequent demonstration in the opening.
          cut=previous===block ? chunks.length-1 : chunks.length
        }
        const group=p.closest('[hidden]')
        if(part.status==='space' && previous!==block && !p.closest('pre,code')) continue
        if(part.status==='hidden' && group && panels.get(group.id)==='awaiting_action') continue
        if(part.status==='hidden' && !p.closest('p,blockquote,td,th') &&
            (p.closest('button[type=button][data-interactive-action],[data-walkthrough-controls] button') ||
             group && p.closest('button,label') && group.querySelector('input,select'))) {
          inactive.push({anchor:p.closest('[id]')?.id||'',status:'inactive_control'})
          continue
        }
        const ref={anchor:p.closest('[id]')?.id || '',paragraph:index.indexOf(block)+1}
        // V2 retains a full print fallback per preset. Keep every fragment location,
        // but report one review item per frame. A mounted control is not proof of use.
        if(part.status==='hidden' && group?.matches('figure.learning-view[data-model] > section[data-scene-frame="example"]')) {
          const scene=group.parentElement
          if(scene.querySelector(':scope > [data-scene-frame="live"]:not([hidden])') &&
             scene.querySelector('.scene-actions button:not(:disabled)')?.getClientRects().length) {
            if(!alternateFrames.has(group)) {
              const preset=[...scene.querySelectorAll(':scope > [data-scene-frame="example"]')].indexOf(group)+1
              const item={...ref,status:'hidden',accessibility:'unverified',preset,fragments:[]}
              alternateFrames.set(group,item)
              issues.push(item)
              chunks.push({sep:'\n',value:'〔图解预设 '+preset+' 待切换核对〕'})
              previous=undefined
            }
            alternateFrames.get(group).fragments.push({...ref,source:part.source})
            continue
          }
        }
        if(part.status!=='space' && (part.source!=='text'||p.closest('[aria-hidden=true],sup,sub,svg'))) {
          sources.push({...ref,source:part.source,aria_hidden:!!p.closest('[aria-hidden=true]')})
        }
        if(previous!==block) {
          const cell=p.closest('td,th'), sameRow=cell && previous?.closest('tr')===cell.closest('tr')
          row={sep:sameRow?'\t':'\n',value:'',gap:false,pre:!!p.closest('pre,code')}
          chunks.push(row)
          previous=block
          if(block.matches('li')&&block.parentElement.matches('ol')) {
            const list=block.parentElement, rows=[...list.children].filter(e=>e.matches('li'))
            let number=list.hasAttribute('start')?list.start:list.reversed?rows.length:1
            for(const item of rows) {
              if(item.hasAttribute('value')) number=item.value
              if(item===block) break
              number+=list.reversed?-1:1
            }
            row.sep+='〔序 '+number+'〕'
          }
          if(p.closest('svg text')) {
            const svg=p.closest('svg'), box=block.getBoundingClientRect(), base=svg.getBoundingClientRect()
            row.sep='\n〔图中文字，位置 '+Math.round(box.left-base.left)+','+Math.round(box.top-base.top)+'〕'
          }
          const style=getComputedStyle(p)
          if(style.order!=='0'||style.writingMode!=='horizontal-tb'||style.position==='absolute'||
             p.closest('td[rowspan],td[colspan],th[rowspan],th[colspan],[dir=rtl]') ||
             getComputedStyle(block).writingMode!=='horizontal-tb'||getComputedStyle(block).order!=='0')
            layout.push({...ref,review:'按原画面核对跨格、方向与阅读次序'})
        }
        if(part.status!=='space' && part.status!=='visible') {
          issues.push({...ref,status:part.status,accessibility:p.closest('.sr-only')?'check':'unverified'})
          if(!legible(part.status)||part.text===withheld) row.gap=true
        }
        if(part.source==='text' && part.status!=='space' && !row.pre && /[\r\n]/.test(part.text))
          part.text=part.text.replace(/[\t\n\r ]+/g,' ')
        row.value+=formatted(part)
      }
      const graphics=[...lesson.querySelectorAll('svg,img,video,audio,canvas,math')].filter(e=>!e.closest(skip)&&!closed(e))
      const media=graphics.map(e=>({anchor:e.closest('[id]')?.id||'',type:e.localName,review:'核对图示、声音或过程与文字的对应关系'}))
      // Geometry only. A figure fitting the initial screen says nothing about comprehension.
      const graphic=graphics.find(e=>e.matches('figure > svg,figure > img,figure > canvas') &&
        e.getBoundingClientRect().width && getComputedStyle(e).visibility==='visible')
      if(graphic && !leaked) {
        const fig=graphic.parentElement, box=fig.getBoundingClientRect()
        const sizes=[]
        for(const t of graphic.querySelectorAll('text,tspan')) {
          const m=t.getScreenCTM?.(), style=getComputedStyle(t)
          if(m && t.getBoundingClientRect().width && style.visibility==='visible')
            sizes.push(parseFloat(style.fontSize)*Math.hypot(m.c,m.d))
        }
        media[graphics.indexOf(graphic)].firstFigure={
          bottomPx:Math.ceil(box.bottom+scrollY), viewportPx:innerHeight,
          overflowX:Math.max(0,fig.scrollWidth-fig.clientWidth),
          minSvgTextPx:sizes.length?Math.round(Math.min(...sizes)*10)/10:null
        }
      }
      const lines=chunks.map(r=>r.sep+(r.gap?'〔此处未读到〕':r.pre?r.value:r.value.replace(/[ \t\r]+/g,' ').trim()))
      const text=lines.join('').replace(/^\n|\n$/g,'')
      const opening=cut>0 && !leaked ? lines.slice(0,cut).join('').trim() : undefined
      return {text,opening,issues,inactive,sources,layout,panels:Object.fromEntries(panels),media,leaked,
              fidelity:leaked?'blocked':issues.length?'review':media.length||layout.length?'needs_original':'text_observed',
              incomplete:!!(issues.length||leaked),mask}
    }
    // Homework moves a live quiz into a dialog. Measure its public prompt in reading order.
    // A saved wrapper still masks the options, answers and notes in the full reading.
    function quizPrompt(quiz) {
      const prompts=quiz.querySelectorAll(':scope > [data-homework-question]')
      if(prompts.length!==1 || quiz.matches(privateScope+','+feedback)) return null
      const prompt=prompts[0]
      if(prompt.matches(skip) || prompt.querySelector(skip+',input,select')) return null
      if(lesson.contains(quiz)) return quiz.parentElement.closest(skip)?null:prompt
      if(!quiz.closest('dialog[data-homework-dialog]')) return null
      const matches=[...lesson.querySelectorAll('.homework-entry > .homework-question > *')]
        .filter(e=>!e.closest(skip) && e.textContent.trim()===prompt.textContent.trim())
      return matches.length===1?matches[0]:null
    }
    let previous
    const rows=items.map(item=>{
      const target=document.getElementById(item.id)
      const prompt=item.roles?.includes('question') && target?.matches('[data-quiz]') && quizPrompt(target)
      const el=prompt||target
      const row={...item,text:'',status:'visible'}
      if (!el || !lesson?.contains(el)) row.status='missing'
      else if (previous && (previous.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_PRECEDING)) row.status='order'
      else {
        const pieces=fragments(el,!!prompt).filter(p=>p.status!=='space')
        const bad=pieces.filter(p=>!legible(p.status))
        const rect=el.getBoundingClientRect()
        row.box=[rect.width,rect.height].map(Math.round)
        row.text=pieces.map(formatted).join('')
        row.fragments=pieces.length
        if (!pieces.length) row.status='hidden'
        else if (bad.length) {
          row.status=bad.length===pieces.length ? bad[0].status : 'partial'
          row.loss=bad.map(p=>({fragment:pieces.indexOf(p)+1,reason:p.status}))
        } else if (pieces.some(p=>p.status==='inspect')) row.status='inspect'
      }
      if (el && lesson?.contains(el)) previous=el
      return row
    })
    if (leaked && rows.length) {rows[0].status='leak';rows[0].premature_feedback=true}
    return rows
  } finally {
    for(const [el,[left,top]] of [...scroll].reverse()) el.scrollTo({left,top,behavior:'instant'})
  }
}
