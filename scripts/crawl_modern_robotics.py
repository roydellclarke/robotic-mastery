#!/usr/bin/env python3
"""Bounded public metadata crawl. Temporary HTML cache is ignored by git; published data contains no transcript bodies or video/audio."""
import argparse
from datetime import datetime
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.parse import urljoin,urlsplit,urlunsplit,parse_qs
from urllib.request import Request,urlopen
from urllib.robotparser import RobotFileParser
from zoneinfo import ZoneInfo
ROOT=Path(__file__).resolve().parents[1]
BASE='https://modernrobotics.northwestern.edu/nu-gm-book-resource/'
AGENT='RoboticsMasteryAcademy/0.1'
WIKI='https://hades.mech.northwestern.edu/index.php/Modern_Robotics_Videos'
RECOVERED={'8-1-lagrangian-formulation-of-dynamics-part-2-of-2':'BjD-pL819LA'}
class IndexParser(HTMLParser):
    def __init__(self):
        super().__init__();self.in_toc=False;self.heading=False;self.chapter='Introduction';self.buffer=[];self.anchor=None;self.items=[]
    def handle_starttag(self,tag,attributes):
        attrs=dict(attributes)
        if 'widget_gm_table_of_contents' in attrs.get('class',''):self.in_toc=True
        if not self.in_toc:return
        if tag=='h3' and 'chapter-title' in attrs.get('class',''):self.heading=True;self.buffer=[]
        if tag=='a' and attrs.get('href','').startswith(BASE):self.anchor=attrs['href'];self.buffer=[]
    def handle_data(self,data):
        if self.heading or self.anchor:self.buffer.append(data)
    def handle_endtag(self,tag):
        if tag=='h3' and self.heading:self.chapter=' '.join(' '.join(self.buffer).split());self.heading=False;self.buffer=[]
        if tag=='a' and self.anchor:
            title=' '.join(' '.join(self.buffer).split());url=self.anchor.split('#')[0]
            if title and url!=BASE and '/page/' not in url:self.items.append(dict(title=title,chapter=self.chapter,sourceUrl=url))
            self.anchor=None;self.buffer=[]
class VideoParser(HTMLParser):
    def __init__(self):super().__init__();self.embeds=[];self.transcript=False
    def handle_starttag(self,tag,attributes):
        attrs=dict(attributes)
        if tag=='iframe' and ('youtube.com' in attrs.get('src','') or 'youtube-nocookie.com' in attrs.get('src','')):self.embeds.append(attrs['src'])
        if attrs.get('id')=='tab-panel-transcript':self.transcript=True

def youtube_embed(url):
    parts=urlsplit(url);host=parts.hostname or ''
    if host not in ('www.youtube.com','youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'):return None
    path=parts.path.rstrip('/').split('/')[-1];query=parse_qs(parts.query)
    playlist=query.get('list',[None])[0]
    if playlist and re.fullmatch(r'[A-Za-z0-9_-]+',playlist):return dict(kind='playlist',playlistId=playlist,youtubeUrl='https://www.youtube.com/playlist?list='+playlist)
    if re.fullmatch(r'[A-Za-z0-9_-]{11}',path):return dict(kind='video',videoId=path,youtubeUrl='https://www.youtube.com/watch?v='+path)
    return None

def fetch(url,expected_host='modernrobotics.northwestern.edu'):
    with urlopen(Request(url,headers={'User-Agent':AGENT}),timeout=30) as response:
        if urlsplit(response.url).hostname!=expected_host:raise ValueError('Unexpected off-site redirect')
        return response.read().decode('utf-8',errors='replace')

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--refresh',action='store_true');args=parser.parse_args()
    cache=ROOT/'tmp/crawl';cache.mkdir(parents=True,exist_ok=True)
    robots=RobotFileParser();robots.set_url('https://modernrobotics.northwestern.edu/robots.txt')
    try:
        with urlopen(Request(robots.url,headers={'User-Agent':AGENT}),timeout=30) as response:robots.parse(response.read().decode().splitlines())
    except HTTPError as error:
        if error.code!=404:raise
        robots.parse([])
    interval=max(.35,robots.crawl_delay(AGENT) or robots.crawl_delay('*') or 0)
    if not robots.can_fetch(AGENT,BASE):raise RuntimeError('robots.txt excludes the requested index')
    index_path=cache/'index.html'
    if args.refresh or not index_path.exists():index_path.write_text(fetch(BASE))
    index=IndexParser();index.feed(index_path.read_text());items=list({item['sourceUrl']:item for item in index.items}.values())
    if not 20<=len(items)<=150:raise RuntimeError(f'Unexpected table-of-contents size: {len(items)}')
    print(f'Discovered {len(items)} linked lesson/playlist pages',flush=True)
    wiki_path=cache/'northwestern-video-wiki.html'
    if args.refresh or not wiki_path.exists():wiki_path.write_text(fetch(WIKI,'hades.mech.northwestern.edu'))
    wiki=wiki_path.read_text()
    durations={video:duration for video,duration in re.findall(r'href="https://youtu\.be/([A-Za-z0-9_-]{11})"[^>]*>.*?</a>\s*\((\d+:\d+)\)',wiki,re.S)}
    entries=[];failures=[];recoveries=[]
    for order,item in enumerate(items):
        url=item['sourceUrl'];slug=urlsplit(url).path.rstrip('/').split('/')[-1];path=cache/(slug+'.html')
        try:
            if not robots.can_fetch(AGENT,url):raise RuntimeError('Excluded by robots.txt')
            if args.refresh or not path.exists():time.sleep(interval);path.write_text(fetch(url))
            page=VideoParser();page.feed(path.read_text())
            links=[entry for embed in page.embeds if (entry:=youtube_embed(embed))]
            recovered=RECOVERED.get(slug)
            if not links and recovered and ('https://youtu.be/'+recovered) in wiki:
                links=[dict(kind='video',videoId=recovered,youtubeUrl='https://www.youtube.com/watch?v='+recovered,verificationSourceUrl=WIKI)]
                recoveries.append({'sourceUrl':url,'videoId':recovered,'reason':'Main page has no embed; link recovered from official Northwestern video wiki.'})
            if not links:raise RuntimeError('No recognized YouTube embed')
            for link in links:
                entries.append({**item,**link,'id':slug,'order':order,'publisher':'Northwestern University · Modern Robotics','duration':durations.get(link.get('videoId')),'transcriptAvailable':page.transcript,'transcriptUrl':url+'#tab-panel-transcript' if page.transcript else None,'verification':'Recovered from official Northwestern wiki; playback not checked.' if link.get('verificationSourceUrl') else 'Embed discovered on the official lesson page; playback not checked.'})
        except Exception as error:failures.append({**item,'error':str(error)})
        if (order+1)%10==0:print(f'Checked {order+1}/{len(items)} pages; {len(entries)} entries; {len(failures)} failures',flush=True)
    # Keep one card per distinct media ID; retain alternate source-page provenance.
    unique={}
    for entry in entries:
        key=entry.get('videoId') or entry.get('playlistId')
        if key in unique:unique[key].setdefault('alternateSourceUrls',[]).append(entry['sourceUrl'])
        else:unique[key]=entry
    catalog={'sourceIndex':BASE,'crawledAt':datetime.now(ZoneInfo('America/Toronto')).isoformat(),'pagesDiscovered':len(items),'pagesChecked':len(items),'videos':list(unique.values()),'failures':failures,'recoveries':recoveries,'scope':'Public official lesson titles, chapters, embed IDs and transcript availability only. No full transcript bodies or video files included in the published catalogue. Temporary source HTML is cached outside tracked content.'}
    destination=ROOT/'apps/web/lib/video-catalog.json';destination.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
    report=ROOT/'docs/source-extracts/modern-robotics-crawl-report.json';report.write_text(json.dumps({k:v for k,v in catalog.items() if k!='videos'},ensure_ascii=False,indent=2)+'\n')
    print(f'Wrote {sum(v["kind"]=="video" for v in unique.values())} unique videos and {sum(v["kind"]=="playlist" for v in unique.values())} playlists. Failures: {len(failures)}',flush=True)
if __name__=='__main__':main()
