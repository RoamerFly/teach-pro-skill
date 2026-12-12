TeachInteractive.register('local-layouts', (root,c)=>{
  const original=root.innerHTML, get=c.find;
  c.cleanup(()=>{root.innerHTML=original});
  const rows=[['访谈',9,'橙色圆环'],['校园',2,'紫色网格'],['排版',14,'绿色方块'],['片尾',5,'蓝色条纹']];
  function show(mode){
    for(const b of root.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    const board=get('[data-board]');
    if(mode==='table') board.innerHTML='<table><thead><tr><th>素材</th><th>MB</th><th>状态</th></tr></thead><tbody>'+rows.map(([name,size],i)=>'<tr><td>'+name+'</td><td>'+size+'</td><td>'+(i===1?'已归档':'编辑中')+'</td></tr>').join('')+'</tbody></table>';
    else if(mode==='cards') board.innerHTML='<div class="covers">'+rows.map(([name,size,pattern])=>'<div><i></i><b>'+name+'</b><br>'+pattern+'</div>').join('')+'</div>';
    else board.innerHTML='<ul>'+rows.map(([name])=>'<li>'+name+'</li>').join('')+'</ul>';
    get('[role=status]').textContent={list:'沿左侧扫读名称，注意这里缺少封面和大小。',cards:'比较图案，再看对应标题。',table:'先沿一列缩小范围，再沿行确认状态。'}[mode];
  }
  for(const b of root.querySelectorAll('[data-mode]')) c.listen(b,'click',()=>show(b.dataset.mode));
  c.listen(get('[data-reset]'),'click',()=>show('list'));
  show('list');
});
