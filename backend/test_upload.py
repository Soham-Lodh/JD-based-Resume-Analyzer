"""Run from backend with python -m unittest test_upload."""

import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from helper import MAX_PROMPT_CHARS
from main import app


class UploadTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.resume = {"resume": ("resume.txt", b"Python developer")}

    @patch("helper._complete_json", return_value={})
    def test_file_and_text_reach_the_same_pipeline(self, complete):
        jd = "Python engineer\n• Build APIs"
        for fields, data in [
            ({"jd": ("role.md", jd.encode())}, {}),
            ({}, {"jd_text": "  " + jd.replace("\n", "\r\n") + "  "}),
        ]:
            with self.subTest(fields=fields.keys()):
                complete.reset_mock()
                response = self.client.post("/upload", files=self.resume | fields, data=data)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.json()["documents"]["jd"]["text"], jd)
                self.assertEqual(complete.call_count, 3)

    @patch("main.analyze")
    def test_invalid_inputs_never_trigger_analysis(self, analyze):
        for files, data, status in [
            (self.resume, {}, 400),
            (self.resume, {"jd_text": " \n "}, 400),
            (self.resume, {"jd_text": "a" * (MAX_PROMPT_CHARS + 1)}, 400),
            (self.resume | {"jd": ("role.txt", b"Role")}, {"jd_text": "Other"}, 400),
            (self.resume | {"jd": ("role.txt", b"")}, {}, 400),
            (self.resume | {"jd": ("role.exe", b"Role")}, {}, 400),
            ({}, {"jd_text": "Role"}, 422),
        ]:
            with self.subTest(files=files.keys(), status=status):
                response = self.client.post("/upload", files=files, data=data)
                self.assertEqual(response.status_code, status)
        analyze.assert_not_called()
