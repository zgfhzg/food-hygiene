from unittest import TestCase
from scripts.collect import candidates, validate_url


class CandidateTests(TestCase):
    def test_html_filters_and_deduplicates(self):
        markup = ('<main><a href="/notice">食中毒発生について</a>'
                  '<a href="/notice#source">食中毒発生について</a>'
                  '<a href="https://outside.example/a">営業停止</a>'
                  '<a href="/other">一般案内</a></main>')
        rows = candidates(markup, 'https://www.mhlw.go.jp/index', 'html')
        self.assertEqual([r['url'] for r in rows], ['https://www.mhlw.go.jp/notice'])

    def test_rss_and_atom(self):
        feed = '<rss><channel><item><title>営業停止</title><link>https://www.mhlw.go.jp/test</link></item></channel></rss>'
        atom = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>営業停止</title><link href="/test"/></entry></feed>'
        for document in [feed, atom]:
            rows = candidates(document, 'https://www.mhlw.go.jp/rss', 'rss')
            self.assertEqual([r['url'] for r in rows], ['https://www.mhlw.go.jp/test'])

    def test_url_policy(self):
        hosts = {'www.mhlw.go.jp'}
        for url in ['https://outside.example/a', 'http://www.mhlw.go.jp/test', 'https://www.mhlw.go.jp:8443/']:
            with self.assertRaises(ValueError):
                validate_url(url, hosts)
