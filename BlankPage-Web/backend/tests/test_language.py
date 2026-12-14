import json
import unittest

from starlette.requests import Request

from api.common import ApiError, _ZH_ERRORS, error_response


class LanguageTests(unittest.TestCase):
    def test_known_messages_keep_legacy_field(self):
        for source, translated in _ZH_ERRORS.items():
            for language in (b'en', b'zh', b'unsupported'):
                with self.subTest(source=source, language=language):
                    request = Request({'type': 'http', 'headers': [(b'x-blankpage-language', language)]})
                    result = error_response(request, ApiError(400, source))
                    self.assertEqual(result.status_code, 400)
                    expected = {'error': source}
                    if language == b'zh':
                        self.assertTrue(translated.strip())
                        expected['message'] = translated
                    self.assertEqual(json.loads(result.body), expected)

    def test_default_and_unknown_message(self):
        error = ApiError(403, 'Example failure')
        default = error_response(Request({'type': 'http', 'headers': []}), error)
        self.assertEqual(json.loads(default.body), {'error': str(error)})
        request = Request({'type': 'http', 'headers': [(b'x-blankpage-language', b'zh')]})
        translated = error_response(request, error)
        self.assertEqual(translated.status_code, 403)
        self.assertEqual(json.loads(translated.body)['message'], '请求失败，请检查输入和访问权限。')

