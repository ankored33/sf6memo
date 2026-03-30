import requests
from bs4 import BeautifulSoup

def get_character_links(url):
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36'
        # これは一般的なChromeのUser-Agentの例です。
        # 最新のUser-Agentはウェブで検索して確認すると良いでしょう。
    }
    try:
        response = requests.get(url, headers=headers)
        response.raise_for_status()
    except requests.exceptions.RequestException as e:
        print(f"URLへのアクセス中にエラーが発生しました: {e}")
        return []

    # 以降のBeautifulSoupによる解析部分は同じ
    soup = BeautifulSoup(response.text, 'html.parser')
    character_links = []
    for link in soup.find_all('a', href=True):
        href = link['href']
        if href.startswith('/'):
            href = url.rstrip('/') + href
        elif not (href.startswith('http://') or href.startswith('https://')):
            continue

        if 'character' in href:
            character_links.append(href)
    return character_links

# 使用例
url = "https://www.streetfighter.com/6/ja-jp/character"
links = get_character_links(url)

if links:
    print(f"'{url}'から検出された'character'を含むリンク:")
    for link in links:
        print(link)
else:
    print(f"'{url}'から'character'を含むリンクは見つかりませんでした。")