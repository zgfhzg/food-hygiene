"""Collect source references for private review. This worker never writes public incidents."""
import argparse
import datetime as dt
import json
import os
import re
import sys
import time
from urllib.parse import urldefrag, urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree

import requests
from bs4 import BeautifulSoup
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

AGENT = 'JapanFoodWatchCollector'
KEYWORDS = re.compile('食中毒|営業停止|行政処分|食品衛生法|異物混入|回収|訂正|改善|お詫び|報道発表')
SOURCE_HOSTS = {'www.mhlw.go.jp', 'www.caa.go.jp'}
MAX_BYTES = 2_000_000


def validate_url(url, hosts):
    value = urlsplit(url)
    if value.scheme != 'https' or value.hostname not in hosts or value.username or value.password or value.port not in (None, 443):
        raise ValueError('Source host has not been approved')
    return url


def session():
    client = requests.Session()
    policy = Retry(total=2, connect=2, read=1, backoff_factor=0.8,
                   allowed_methods={'GET'}, status_forcelist=[500, 502, 503, 504],
                   respect_retry_after_header=False, raise_on_status=False)
    client.mount('https://', HTTPAdapter(max_retries=policy))
    client.headers['User-Agent'] = AGENT
    return client


def download(client, url, hosts, robots=None):
    for _ in range(4):
        validate_url(url, hosts)
        if robots and not robots.can_fetch(AGENT, url):
            raise PermissionError('robots.txt disallows this path')
        with client.get(url, timeout=(8, 20), allow_redirects=False, stream=True) as response:
            if response.is_redirect:
                url = urljoin(url, response.headers['Location'])
                continue
            response.raise_for_status()
            data = bytearray()
            for block in response.iter_content(16384):
                data.extend(block)
                if len(data) > MAX_BYTES:
                    raise ValueError('Source response exceeds size limit')
            charset = response.encoding if response.encoding and response.encoding.lower() != 'iso-8859-1' else 'utf-8'
            return bytes(data).decode(charset, errors='replace'), url
    raise ValueError('Too many redirects')


def candidates(markup, base, adapter):
    rows = {}
    if adapter == 'html':
        document = BeautifulSoup(markup, 'html.parser')
        for anchor in document.select('main a[href], #content a[href], article a[href], a[href]'):
            title = ' '.join(anchor.stripped_strings)
            url = urldefrag(urljoin(base, anchor['href']))[0]
            if KEYWORDS.search(title) and url != base and urlsplit(url).hostname == urlsplit(base).hostname:
                rows[url] = {'title': title[:300], 'excerpt': ''}
    elif adapter == 'rss':
        try:
            document = ElementTree.fromstring(markup)
        except ElementTree.ParseError as error:
            raise ValueError('Invalid RSS or Atom') from error
        for item in document.iter():
            if item.tag.split('}')[-1] not in ('item', 'entry'):
                continue
            title_node = item.find('{*}title')
            title = ''.join(title_node.itertext()).strip() if title_node is not None else ''
            link = next((el for el in item.findall('{*}link') if el.get('rel', 'alternate') == 'alternate'), None)
            href = link.get('href') or (link.text or '').strip() if link is not None else ''
            url = urldefrag(urljoin(base, href))[0]
            if title and url != base and KEYWORDS.search(title) and urlsplit(url).hostname == urlsplit(base).hostname:
                rows[url] = {'title': title[:300], 'excerpt': ''}
    else:
        raise ValueError('Unsupported source adapter')
    return [{'url': url, **fields} for url, fields in list(rows.items())[:100]]


def harvest(client, source, hosts):
    url = validate_url(source['url'], hosts)
    robots_url = urljoin(url, '/robots.txt')
    robots = RobotFileParser(robots_url)
    try:
        text, _ = download(client, robots_url, hosts)
        robots.parse(text.splitlines())
    except requests.HTTPError as error:
        if error.response.status_code not in (404, 410):
            raise
        robots.parse([])
    delay = max(1, robots.crawl_delay(AGENT) or robots.crawl_delay('*') or 1)
    if delay > 60:
        raise PermissionError('Source crawl delay exceeds job policy')
    time.sleep(delay)
    text, resolved = download(client, url, hosts, robots)
    rows = candidates(text, resolved, source['adapter'])
    result = []
    for row in rows:
        try:
            validate_url(row['url'], hosts)
        except ValueError:
            continue
        result.append({'source_id': source['id'], **row})
    return result


def rest(method, endpoint, **kwargs):
    url = os.environ['SUPABASE_URL'].rstrip('/')
    key = os.environ['SUPABASE_SERVICE_ROLE_KEY']
    response = requests.request(method, f'{url}/rest/v1/{endpoint}', timeout=20,
                                headers={'apikey': key, 'Authorization': f'Bearer {key}',
                                         'Prefer': 'resolution=ignore-duplicates,return=minimal'},
                                **kwargs)
    response.raise_for_status()
    return response.json() if response.content else None


def stamp():
    return dt.datetime.now(dt.timezone.utc).isoformat()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--probe', choices=('mhlw', 'caa'))
    args = parser.parse_args()
    hosts = SOURCE_HOSTS | set(filter(None, os.getenv('COLLECTOR_ALLOWED_HOSTS', '').split(',')))
    with session() as client:
        if args.probe:
            urls = {
                'mhlw': 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/index.html',
                'caa': 'https://www.caa.go.jp/policies/policy/consumer_safety/food_safety/',
            }
            try:
                rows = harvest(client, {'id': args.probe, 'url': urls[args.probe], 'adapter': 'html'}, hosts)
                print(json.dumps({'status': 'connected', 'candidates': rows}, ensure_ascii=False))
                return 0
            except (requests.RequestException, PermissionError, ValueError) as error:
                print(f'{args.probe}: {type(error).__name__}', file=sys.stderr)
                return 1
        sources = rest('GET', 'collection_sources', params={'enabled': 'eq.true', 'select': 'id,url,adapter'})
        failed = False
        for source in sources:
            source_id = source['id']
            try:
                rows = harvest(client, source, hosts)
                if rows:
                    rest('POST', 'collection_candidates?on_conflict=url', json=rows)
                fields, detail = {'state': 'connected', 'last_success': stamp()}, f'{len(rows)} candidate references'
            except (requests.RequestException, PermissionError, ValueError) as error:
                code = error.response.status_code if isinstance(error, requests.HTTPError) else None
                restricted = isinstance(error, (PermissionError, requests.exceptions.ProxyError)) or code in (401, 403, 429)
                fields, detail = {'state': 'restricted' if restricted else 'failed'}, type(error).__name__
                failed = True
            rest('PATCH', 'collection_sources', params={'id': f'eq.{source_id}'}, json=fields)
            rest('POST', 'collection_logs', json={'source_id': source_id, 'status': fields['state'], 'detail': detail})
            print(source_id, fields['state'], detail)
    return int(failed)


if __name__ == '__main__':
    sys.exit(main())
