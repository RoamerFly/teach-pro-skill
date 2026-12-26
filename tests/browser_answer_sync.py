from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,json,sys,subprocess,re
base=Path(__file__).resolve().parents[1]
def run(output):
    report={}
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
        br=pw.chromium.launch(channel='chrome',args=['--disable-audio-output'])
        root=Path(tmp)/'test'
        subprocess.run([sys.executable,'-B','scripts/build_interface_course.py',str(root)],cwd=base,check=True)
        proc=subprocess.Popen([sys.executable,'-B','serve_course.py','--no-browser'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
        try:
            url=proc.stdout.readline().strip().split()[-1]+'lessons/0001-actions-states-and-feedback.html'
            db=root/'learner-submissions/0001-actions-states-and-feedback.json'
            def page(ctx):
                p=ctx.new_page()
                p.set_default_timeout(4300)
                p.goto(url)
                p.wait_for_selector('.sync-status:is([data-state=ready],[data-state=saved],[data-state=revised])',state='attached')
                return p
            def edit(p,field,value,hint=False,finish=True):
                key=p.locator('#'+field).evaluate("e=>e.closest('.homework-panel').dataset.homeworkKey")
                p.locator('[data-homework-open][data-homework-key="'+key+'"]').click()
                if hint:
                    p.locator('.homework-panel.is-current .content-panel-open').first.click()
                    p.locator('.content-dialog[open]').last.wait_for()
                    p.keyboard.press('Escape')
                p.locator('#'+field).fill(value)
                p.wait_for_function("document.querySelector('.sync-status').dataset.state==='saved'")
                if finish:
                    p.locator('.homework-finish').click()
                p.wait_for_timeout(520)
                return json.loads(db.read_text(encoding='utf8'))
            for test in ['draft','direct','after_checklist']:
                if db.exists():db.unlink()
                ctx=br.new_context()
                p=page(ctx)
                report[test]=edit(p,'ui-design-answer','选择搜索后出现进度反馈。',test=='after_checklist',test!='draft')
                ctx.close()
            db.unlink()
            ctx=br.new_context()
            p1=page(ctx)
            p2=page(ctx)
            report['tab1']=edit(p1,'ui-design-answer','第一份分析')
            report['tab2']=edit(p2,'lesson-questions','第二个窗口只填写疑难')
            report['tab1_status']=p1.locator('.sync-status').text_content()
            p3=page(br.new_context())
            report['restored']=p3.locator('#ui-design-answer').input_value()
            ctx.close()
            db.unlink()
            ctx=br.new_context()
            first=page(ctx)
            report['finished']=edit(first,'ui-design-answer','搜索后出现进度反馈。')
            def state(p):
                key=p.locator('#ui-design-answer').evaluate("e=>e.closest('.homework-panel').dataset.homeworkKey")
                return [p.locator('[data-homework-open][data-homework-key="'+key+'"]').inner_text(),p.locator('#ui-design-answer').input_value()]
            report['before']=state(first)
            report['new_profile']=state(page(br.new_context()))
            lesson=next((root/'lessons').glob('0001*.html'))
            text=lesson.read_text(encoding='utf8')
            revised=re.sub(r'<p data-homework-question>.*?</p>', '<p data-homework-question>列出两种不同的导航结构。</p>', text)
            assert text!=revised
            lesson.write_text(revised,encoding='utf8')
            nxt=page(ctx)
            assert '列出两种不同的导航结构' in nxt.content()
            report['after_new_question_same_key']=state(nxt)
            report['new_answer']=edit(nxt,'ui-design-answer','树形和网状导航。')
            report['archived']=[json.loads(f.read_text('utf8')) for f in (db.parent/'history').glob('*.json')]
            key='lesson-0001-ui-design-answer'
            assert report['restored']=='第一份分析'
            assert report['tab2']['fields']['lesson-0001-questions']=='第二个窗口只填写疑难'
            assert report['new_profile']==report['before']==['已作答','搜索后出现进度反馈。']
            assert report['after_new_question_same_key']==['开始作答','']
            assert any(row['superseded'].get(key,{}).get('answer')=='搜索后出现进度反馈。' for row in report['archived'])
            assert not report['draft']['evidence'][key]['finished']
            assert report['direct']['evidence'][key]['finished']
            assert not report['direct']['evidence'][key]['reviewed']
            assert report['after_checklist']['evidence'][key]['reviewed']
            same=page(ctx)
            report['first_edit']=edit(nxt,'ui-design-answer','第一窗口的新答案')
            same.locator('[data-homework-open][data-homework-key="'+key+'"]').click()
            same.locator('#ui-design-answer').fill('另一份答案')
            same.wait_for_function("document.querySelector('.sync-status').dataset.state==='conflict'")
            report['conflict']=json.loads(db.read_text('utf8'))
            assert report['conflict']['fields'][key]=='第一窗口的新答案'
            assert any(json.loads(f.read_text('utf8'))['conflicts'].get(key,{}).get('answer')=='另一份答案'
                       for f in (db.parent/'history').glob('*.json'))
            same.reload()
            same.wait_for_function("document.querySelector('.sync-status').dataset.state==='saved'")
            assert same.locator('#ui-design-answer').input_value()=='第一窗口的新答案'
            # An ordinary browser refresh must keep a completed answer after reflow.
            offline=br.new_page()
            offline.goto(lesson.as_uri())
            offline.locator('[data-homework-open][data-homework-key="'+key+'"]').click()
            offline.locator('#ui-design-answer').fill('仅在本地作答')
            offline.locator('.homework-finish').click()
            offline.reload()
            offline.wait_for_selector('[data-homework-open]')
            assert state(offline)==['已作答','仅在本地作答']
            lesson.write_text(revised.replace('列出两种不同的导航结构。','描述标签页的用途。'),encoding='utf8')
            offline.reload()
            offline.wait_for_selector('[data-homework-open]')
            assert state(offline)==['开始作答','']
            print('PASS: draft, confirmation, review, independent edits, conflict recovery, fresh profile, revised prompts, file mode')
        finally:
            proc.terminate()
            proc.wait()
            br.close()
            output.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')

if __name__=='__main__':
    run(Path(sys.argv[1]))
