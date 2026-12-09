from __future__ import annotations

from tempfile import TemporaryDirectory
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from news.models import NewsArticle, ReelContent, Section
from users.models import User


class NewsSmokeTests(APITestCase):
    def setUp(self):
        self.section = Section.objects.create(
            name_en="Sports",
            slug="sports",
            order=1,
            is_active=True,
        )
        self.editor = User.objects.create_user(
            username="editor1",
            email="editor1@example.com",
            password="StrongPass123",
        )
        self.editor.role = "EDITOR"
        self.editor.save(update_fields=["role"])

    def _access_token_for(self, username: str, password: str) -> str:
        url = reverse("token-obtain")
        res = self.client.post(url, {"username": username, "password": password}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        return res.data["access"]

    def test_public_articles_list_and_detail(self):
        # Create a published article directly via ORM
        article = NewsArticle.objects.create(
            title_en="Hello world",
            slug="hello-world",
            content_en="hello",
            section=self.section,
            author=self.editor,
            status="PUBLISHED",
        )

        list_url = reverse("news-articles-list")
        res = self.client.get(list_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.assertGreaterEqual(len(res.data.get("results", [])), 1)

        detail_url = reverse("news-articles-detail", kwargs={"slug": article.slug})
        res = self.client.get(detail_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.assertEqual(res.data["slug"], "hello-world")

    def test_editor_can_create_article_via_api(self):
        access = self._access_token_for("editor1", "StrongPass123")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        url = reverse("news-articles-list")
        payload = {
            "title_en": "API article",
            "slug": "api-article",
            "content_en": "content",
            "section": self.section.id,
            "status": "DRAFT",
        }
        res = self.client.post(url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertTrue(NewsArticle.objects.filter(slug="api-article").exists())

    def _upload_reel(self):
        self.client.force_authenticate(self.editor)
        return self.client.post(
            reverse("news-reels-list"),
            {
                "title_en": "ગુજરાતી રીલ",
                "section": self.section.pk,
                "status": "PUBLISHED",
                "file": SimpleUploadedFile(
                    "reel.mp4", b"0" * (3 * 1024 * 1024), content_type="video/mp4"
                ),
            },
            format="multipart",
        )

    @patch("news.views.clip_push_executor.submit")
    @patch("news.signals._auto_thumb")
    def test_editor_can_upload_reel_and_queue_push(self, generate_thumbnail, submit_push):
        with TemporaryDirectory() as media_dir, override_settings(MEDIA_ROOT=media_dir):
            with self.captureOnCommitCallbacks(execute=True):
                response = self._upload_reel()
            self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
            reel = ReelContent.objects.get(pk=response.data["id"])
            self.assertEqual(reel.file.size, 3 * 1024 * 1024)
            generate_thumbnail.assert_called_once()
            submit_push.assert_called_once()

    @patch("django.core.files.storage.FileSystemStorage._save", side_effect=PermissionError)
    def test_reel_storage_failure_returns_api_error(self, save_file):
        with TemporaryDirectory() as media_dir, override_settings(MEDIA_ROOT=media_dir):
            response = self._upload_reel()
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE, response.data)
        save_file.assert_called_once()
        self.assertFalse(ReelContent.objects.exists())
