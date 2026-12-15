"""Rebuild five reviewed teaching fixtures; this does not invoke an Agent or prove learning."""
from pathlib import Path
import argparse
import json
import re
from html import escape
from render_planned_course import render_course
from check_course import check_course

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'references/examples/reconstructed'
COURSES = json.loads((SOURCE / 'courses.json').read_text(encoding='utf-8'))

def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n' if isinstance(value,dict) else value, encoding='utf-8')

def author(key, directory):
    metadata = COURSES[key]
    title, exercise, summary, takeaway = (metadata[name] for name in ('title','exercise','summary','takeaway'))
    lesson='0001-'+key
    body=(SOURCE/(key+'.html')).read_text(encoding='utf-8')
    if key=='report':
        body=body.replace('../media/report-source.html','../reference/report-source.html#r1-status')
    body=body.replace('<details class="answer">', f'<label for="{exercise}-response">你的回答与理由（选填）</label><textarea id="{exercise}-response" data-save-key="{exercise}-response" rows="4"></textarea><details class="answer">')
    plan=json.loads((SOURCE/'lesson-plans'/f'{lesson}.json').read_text(encoding='utf-8'))
    manifest=dict(slug='representative-'+key,title=title,description=summary,lessons=[dict(id=lesson,title=title,summary=summary,takeaway=takeaway,review='合上正文复述核心关系，再用自测的新输入检验；不懂时返回相应章节。')])
    if key=='report':
        raw=(SOURCE/'report-source.html').read_text(encoding='utf-8')
        content=re.search(r'<body>(.*?)</body>',raw,re.S)[1]
        content=re.sub(r'<h1>.*?</h1>','',content,count=1,flags=re.S)
        save(directory/'references/report-source.html',content)
        manifest['references']=[dict(id='report-source',title='合成报告R1：共享时窗中的伙伴关系',description='作者自制原文；仅验证合成公式，供逐章对照精读。')]
    save(directory/'course.json',manifest)
    save(directory/'bodies'/f'{lesson}.html',body)
    save(directory/'lesson-plans'/f'{lesson}.json',plan)
    save(directory/'BUILD-RECORD.md','# 构建性质\n\n人工编写正文与显式知识映射的教学夹具；构建时离线渲染本次撰写的课程源文件，未调用外部模型，无真实学员作答。构建报告记录结构结果。教学内容另行复核，学习成效按实际作答评估。原始正文位于Skill的references/examples/reconstructed。\n')


def build(output):
    if output.exists(): raise FileExistsError('请选择新目录，保留现有课程记录。')
    output.mkdir(parents=True)
    reports={}
    for key,config in COURSES.items():
        authored=output/'authoring'/key
        author(key,authored)
        target=output/key
        render_course(authored,target)
        reports[key]=check_course(target,strict_plans=True)
    cards=''.join(f'<li><a href="./{key}/index.html">{escape(config["title"])}</a><p>{escape(config["summary"])}</p></li>' for key,config in COURSES.items())
    save(output/'index.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>代表课程验收入口</title><link rel="stylesheet" href="./statistics/assets/style.css"><body><main class="content course-home"><h1>五门代表课程</h1><p>从各课首页开始。离线阅读直接打开；保存本地作答和答疑请运行该课程的启动器。</p><ol class="course-list">'+cards+'</ol></main></body></html>')
    save(output/'validation.json',reports)
    return reports

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    result=build(args.output)
    print(json.dumps({key:dict(valid=not value['issues'],issues=len(value['issues'])) for key,value in result.items()},ensure_ascii=False,indent=2))
