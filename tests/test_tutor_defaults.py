"""Default deployment is inert until the learner explicitly configures AI."""
import importlib.util
import json
import tempfile
import sys
import subprocess
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ASSETS = Path(__file__).resolve().parents[1] / 'teach-pro' / 'assets'
sys.path.insert(0, str(ASSETS))


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


tutor = load('defaults_tutor', ASSETS / 'tutor_chat.py')
server = load('defaults_server', ASSETS / 'serve_course.py')
server.tutor_chat = tutor


class DefaultTutorTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name).resolve()
        (self.root / 'lessons').mkdir()
        (self.root / 'practice').mkdir()
        (self.root / 'lessons/0001-intro.html').write_text(
            '<main><h1>Lesson</h1><p>Teaching content</p></main>', encoding='utf-8')
        (self.root / 'practice/entry-assessment.html').write_text('<main>Assessment</main>', encoding='utf-8')
        (self.root / 'settings.html').write_text(
            (ASSETS / 'course-settings.html').read_text(encoding='utf-8'), encoding='utf-8')
        server.ROOT = self.root
        server.SUBMISSIONS = self.root / 'learner-submissions'
        tutor.CONFIG = None
        self.service = ThreadingHTTPServer(('127.0.0.1', 0), server.CourseHandler)
        self.thread = threading.Thread(target=self.service.serve_forever, daemon=True)
        self.thread.start()
        self.base = f'http://127.0.0.1:{self.service.server_port}'

    def test_local_media_and_byte_ranges(self):
        media = self.root / 'media'
        media.mkdir()
        for name in ['track.mp3', 'track.wav', 'track.mp4', 'track.m4a', 'track.ogg', 'track.webm']:
            (media / name).write_bytes(b'0123456789')
            url = self.base + '/media/' + name
            for value, expected in [('1-3',b'123'),('8-99',b'89'),('7-',b'789'),('-2',b'89')]:
                with urlopen(Request(url, headers={'Range':'bytes='+value})) as r:
                    self.assertEqual((r.status, r.read()), (206, expected))
                    self.assertEqual(r.headers['Accept-Ranges'], 'bytes')
            for value in ['10-', '-0', '8-1', '-','0-1,3-5']:
                with self.assertRaises(HTTPError) as caught:
                    urlopen(Request(url, headers={'Range':'bytes='+value}))
                self.assertEqual(caught.exception.code, 416)
                self.assertEqual(caught.exception.headers['Content-Range'], 'bytes */10')
        (media / 'private.json').write_text('{}')
        self.assertIsNone(server.allowed_static('/media/private.json'))

    def tearDown(self):
        self.service.shutdown()
        self.service.server_close()
        self.thread.join(2)
        tutor.CONFIG = None
        self.temp.cleanup()

    def request(self, route, data=None, token=''):
        headers = {'Origin': self.base, 'Sec-Fetch-Site': 'same-origin', 'X-Teach-Token': token}
        body = None
        if data is not None:
            headers['Content-Type'] = 'application/json'
            body = json.dumps(data).encode()
        with urlopen(Request(self.base + route, data=body, headers=headers), timeout=5) as response:
            return json.load(response)

    def test_default_browsing_has_no_provider_calls_or_empty_chat_files(self):
        with patch.object(tutor, 'connection', side_effect=AssertionError('Unexpected provider request')) as connection:
            with urlopen(self.base + '/settings.html', timeout=5) as response:
                self.assertEqual(response.status, 200)
            boot = self.request('/api/tutor/bootstrap')
            self.assertFalse(boot['configured'])
            self.assertEqual(boot['settings'], {})
            token = boot['token']
            self.assertIn('Teaching content', self.request('/api/tutor/context/0001-intro', token=token)['text'])
            self.assertEqual(self.request('/api/tutor/history/0001-intro', token=token)['messages'], [])
            connection.assert_not_called()
        self.assertFalse((self.root / 'learner-chats').exists())
        self.assertFalse((self.root / '.tutor-settings.json').exists())

    def test_answer_sync_works_without_model_configuration(self):
        fields = {'entry-q1': 'My own answer'}
        result = self.request('/api/submissions/entry-assessment', {'fields': fields})
        self.assertTrue(result['ok'])
        saved = json.loads((self.root / 'learner-submissions/entry-assessment.json').read_text(encoding='utf-8'))
        self.assertEqual(saved['fields'], fields)
        self.assertFalse(self.request('/api/tutor/bootstrap')['configured'])

    def test_field_merge_conflict_clear_and_legacy_clients(self):
        endpoint = '/api/submissions/entry-assessment'
        def patch_for(k, value, version=0):
            meta = dict(question='q1-01', prompt='Describe one observation.', finished=False, reviewed=False)
            return dict(sync_version=2, fields={k:value}, versions={k:version}, evidence={k:meta})
        self.assertEqual(self.request(endpoint)['sync_version'], 2)
        edit = patch_for('answer', 'alpha')
        self.assertEqual(self.request(endpoint, edit)['versions'], {'answer':1})
        self.assertEqual(self.request(endpoint, edit)['versions'], {'answer':1})
        self.request(endpoint, patch_for('note', 'beta'))
        self.assertEqual(self.request(endpoint)['fields'], {'answer':'alpha','note':'beta'})
        for stale in [patch_for('answer', 'other'), {'fields': {'answer':''}}]:
            with self.assertRaises(HTTPError) as raised:
                self.request(endpoint, stale)
            self.assertEqual(raised.exception.code, 409)
            result = json.load(raised.exception)
            archive = self.root / 'learner-submissions/history' / result['backup']
            saved = json.loads(archive.read_text(encoding='utf8'))
            self.assertEqual(saved['conflicts']['answer']['answer'], stale['fields']['answer'])
            self.assertEqual(self.request(endpoint)['fields']['answer'], 'alpha')
        self.request(endpoint, patch_for('answer','',1))
        self.assertEqual(self.request(endpoint)['fields'], {'answer':'','note':'beta'})

    def test_invalid_evidence_cannot_replace_record(self):
        route = '/api/submissions/entry-assessment'
        self.request(route, {'fields': {'note':'keep'}})
        for data in [dict(versions={}, evidence={}),
                     dict(versions={'note':True}, evidence={'note':{}}),
                     dict(versions={'note':1}, evidence={'note':{'finished':'yes'}})]:
            with self.assertRaises(HTTPError) as raised:
                self.request(route, dict(sync_version=2, fields={'note':''}, **data))
            self.assertEqual(raised.exception.code, 400)
            self.assertEqual(self.request(route)['fields'], {'note':'keep'})

    def test_legacy_install_flag_exits_without_install_or_start(self):
        with patch.object(sys, 'argv', ['serve_course.py', '--install-keyring']), \
                patch.object(subprocess, 'Popen', side_effect=AssertionError), \
                patch.object(server, 'ThreadingHTTPServer', side_effect=AssertionError), \
                patch('sys.stderr'), self.assertRaises(SystemExit) as exit_status:
            server.main()
        self.assertEqual(exit_status.exception.code, 2)
        self.assertFalse((self.root / '.teach-runtime').exists())

    def test_supplement_reuses_sync_and_keeps_context_and_history_separate(self):
        slug = '0001-s01-review'
        (self.root / f'lessons/{slug}.html').write_text(
            '<main data-lesson-kind="supplement" data-related-lesson="0001">'
            '<h1>第 1 课补充 · 检查位置</h1><p>Supplement-only content</p></main>', encoding='utf-8')
        fields = {'lesson-0001-s01-evidence': 'Synthetic supplementary answer'}
        self.assertTrue(self.request(f'/api/submissions/{slug}', {'fields': fields})['ok'])
        self.assertTrue(self.request('/api/submissions/0001-intro', {'fields': {'lesson-0001-evidence': 'Synthetic formal answer'}})['ok'])
        self.assertEqual(json.loads((self.root / f'learner-submissions/{slug}.json').read_text(encoding='utf-8'))['fields'], fields)
        token = self.request('/api/tutor/bootstrap')['token']
        context = self.request(f'/api/tutor/context/{slug}', token=token)
        self.assertIn('Supplement-only content', context['text'])
        self.assertNotIn('Teaching content', context['text'])
        self.assertIn('Teaching content', self.request('/api/tutor/context/0001-intro', token=token)['text'])
        chats = self.root / 'learner-chats'
        chats.mkdir()
        for current, content in [(slug, 'Supplement history'), ('0001-intro', 'Formal history')]:
            (chats / f'{current}.json').write_text(json.dumps({'schema': 1, 'course': self.root.name, 'lesson': current,
                'messages': [{'role': 'user', 'content': content, 'status': 'complete'}]}), encoding='utf-8')
        self.assertEqual(self.request(f'/api/tutor/history/{slug}', token=token)['messages'][0]['content'], 'Supplement history')
        self.assertEqual(self.request('/api/tutor/history/0001-intro', token=token)['messages'][0]['content'], 'Formal history')
        self.assertFalse((self.root / '.tutor-settings.json').exists())

    def test_start_ignores_copied_interpreter_and_does_not_install_or_reexec(self):
        executable = self.root / '.teach-runtime' / ('Scripts/python.exe' if server.os.name == 'nt' else 'bin/python')
        executable.parent.mkdir(parents=True)
        executable.write_bytes(b'ignored')
        for options in ([], ['--session-only']):
            with self.subTest(options=options), patch.object(sys, 'argv', ['serve_course.py', '--no-browser', *options]), \
                    patch.object(server.os, 'execv', side_effect=AssertionError), \
                    patch.object(subprocess, 'Popen', side_effect=AssertionError), \
                    patch.object(server, 'ThreadingHTTPServer') as http:
                server.main()
                http.assert_called_once_with(('127.0.0.1', 0), server.CourseHandler)
        self.assertEqual(executable.read_bytes(), b'ignored')

    def test_unconfigured_chat_is_rejected_without_writing_or_calling_provider(self):
        token = self.request('/api/tutor/bootstrap')['token']
        with patch.object(tutor, 'connection', side_effect=AssertionError('Unexpected provider request')) as connection:
            with self.assertRaises(HTTPError) as raised:
                self.request('/api/tutor/chat/0001-intro', {'message': 'Help?', 'consent': True}, token)
            self.assertEqual(raised.exception.code, 409)
            raised.exception.close()
            connection.assert_not_called()
        self.assertFalse((self.root / 'learner-chats').exists())

    def test_stream_flushes_before_completion_and_survives_reader_disconnect(self):
        tutor.CONFIG = {'kind': 'custom', 'provider': 'Synthetic', 'model': 'demo', 'mode': 'local',
                        'base_url': 'http://127.0.0.1:11434/v1', 'api_key': '', 'max_tokens': 4096}
        token = self.request('/api/tutor/bootstrap')['token']
        release = threading.Event()
        committed = threading.Event()
        save = tutor.save_history
        def write(root, data):
            # A polling reader can hold the target open during atomic replacement on Windows.
            result = save(root, data)
            if data['messages'][-1]['role'] == 'assistant':
                committed.set()
            return result
        def model(config, messages, emit):
            emit('分段中文')
            if not release.wait(3):
                raise AssertionError('reader did not release synthetic model')
            return tutor.parse_answer({'choices': [{'message': {'content': '分段中文完整回答'}, 'finish_reason': 'stop'}]})
        headers = {'Origin': self.base, 'Sec-Fetch-Site': 'same-origin', 'X-Teach-Token': token, 'Content-Type': 'application/json'}
        request = Request(self.base + '/api/tutor/chat-stream/0001-intro', data=b'{"message":"Help?"}', headers=headers)
        with patch.object(tutor, 'model_request', side_effect=model), patch.object(tutor, 'save_history', side_effect=write):
            try:
                reader = urlopen(request, timeout=5)
                self.assertIn('application/x-ndjson', reader.headers['Content-Type'])
                self.assertEqual(json.loads(reader.readline())['event'], 'pending')
                self.assertEqual(json.loads(reader.readline()), {'event': 'delta', 'data': {'text': '分段中文'}})
                self.assertEqual(tutor.history(self.root, '0001-intro')['messages'][0]['status'], 'pending')
                with self.assertRaises(HTTPError) as raised:
                    self.request('/api/tutor/forget', {}, token)
                self.assertEqual(raised.exception.code, 409)
                raised.exception.close()
                reader.close()
            finally:
                release.set()
            self.assertTrue(committed.wait(2), 'assistant reply was not persisted after disconnect')
            saved = tutor.history(self.root, '0001-intro')
            self.assertEqual(saved['messages'][-1]['role'], 'assistant')
            self.assertEqual(saved['messages'][-1]['content'], '分段中文完整回答')
            self.assertEqual(saved['messages'][-1]['status'], 'complete')

    def test_stream_validation_errors_remain_json_and_do_not_create_records(self):
        token = self.request('/api/tutor/bootstrap')['token']
        for credential, code in [('', 403), (token, 409)]:
            with self.subTest(code=code), self.assertRaises(HTTPError) as raised:
                self.request('/api/tutor/chat-stream/0001-intro', {'message': 'Help?'}, credential)
            self.assertEqual(raised.exception.code, code)
            raised.exception.close()
        self.assertFalse((self.root / 'learner-chats').exists())

    def test_stream_never_reports_done_when_final_save_fails(self):
        tutor.CONFIG = {'kind': 'custom', 'provider': 'Synthetic', 'model': 'demo', 'mode': 'local',
                        'base_url': 'http://127.0.0.1:11434/v1', 'api_key': '', 'max_tokens': 4096}
        token = self.request('/api/tutor/bootstrap')['token']
        save = tutor.save_history
        def write(root, record):
            if any(m['role'] == 'assistant' for m in record['messages']):
                raise OSError('synthetic save failure')
            save(root, record)
        def model(config, messages, emit):
            emit('回答正文')
            return tutor.parse_answer({'choices': [{'message': {'content': '回答正文'}, 'finish_reason': 'stop'}]})
        headers = {'Origin': self.base, 'Sec-Fetch-Site': 'same-origin', 'X-Teach-Token': token, 'Content-Type': 'application/json'}
        request = Request(self.base + '/api/tutor/chat-stream/0001-intro', data=b'{"message":"Help?"}', headers=headers)
        with patch.object(tutor, 'model_request', side_effect=model), patch.object(tutor, 'save_history', side_effect=write):
            with urlopen(request, timeout=5) as reader:
                events = [json.loads(line) for line in reader]
        self.assertEqual([item['event'] for item in events], ['pending', 'delta', 'error'])
        self.assertEqual(tutor.history(self.root, '0001-intro')['messages'][0]['status'], 'pending')


if __name__ == '__main__':
    unittest.main()
