"""Replay the historical inputs through today's strict authoring path in a fresh directory."""
import sys
from pathlib import Path
import controls
import replay

def adapt(author):
    lesson = replay.read(author / 'course.json')
    if (author / 'learner.json').is_file():
        # The learner asks for fraction addition/subtraction with recipes as an application.
        profile = replay.read(author / 'learner.json')
        profile['intent']['breadth'] = 'focused'
        controls.put(author / 'learner.json', profile)
        return
    # Scale to walking distance and route length is one focused progression.
    if lesson['slug'] in ('a', 'c'):
        lesson['intent']['breadth'] = 'focused'
    else:
        assert lesson['slug'] == 'b'
        lesson['intent'].update(breadth='field', sequence=['保持稳定拍点','安排一拍内的声音','与同伴配合进出'])
        p = author / 'lesson-plans/0001-b.json'
        plan = replay.read(p)
        entry = plan['course_entry']
        entry['stages'].insert(1, dict(id='divide',title='一拍中的长短',requires=['begin'],
                                      capability='在脚步等间隔时比较一拍一下和一拍两下'))
        entry['stages'][-1]['requires'].append('divide')
        plan['concepts'][0].update(name='拍点和休止', teaching_anchor='#parts')
        entry['landscape'] = dict(overview='#pulse',contrast='#duo',transfer='#response',
            foundations=[dict(concept_id='relation', distinction='#pulse')],
            later='合奏稳定后再尝试改变重音', areas=[
                dict(name='拍点与时值',question='停顿和短音占多长时间？',stages=['begin','divide'],intro='#pulse'),
                dict(name='合奏配合',question='不同的人如何听到进入的时机？',stages=['continue'],intro='#duo')])
        controls.put(p,plan)
        body = author / 'bodies/0001-b.html'
        controls.put(body,body.read_text(encoding='utf8').replace('<p id="why">',
            '<p id="pulse">节奏安排声音和停顿的长短。脚步给出均匀的参照，拍手可以每步一下，也可以在两步之间加一下。</p>'
            '<p id="duo">独奏时对着脚步检查长短。轮流演奏还要约好听谁的信号，数得再准也可能与同伴同时抢进来。</p>'
            '<p id="why">').replace('</section>',
            '<p id="response">换成接龙，你听到同伴连续三响后接第四拍。若同伴第三拍休止，别数响声，先一起踏脚，再对齐第四步。</p></section>'))
    controls.put(author / 'course.json',lesson)

if __name__=='__main__':
    {'controls':controls,'replay':replay}[sys.argv[1]].run(Path(sys.argv[2]), adapt)
