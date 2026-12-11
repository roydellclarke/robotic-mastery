from scripts.crawl_modern_robotics import IndexParser,VideoParser,youtube_embed

def test_catalog_discovery_preserves_chapters_and_excludes_nonlesson_links():
    parser=IndexParser()
    parser.feed('<div class="widget_gm_table_of_contents"><h3 class="chapter-title">Chapter 2 <small>Configuration Space</small></h3><a href="https://modernrobotics.northwestern.edu/nu-gm-book-resource/lesson/#department">A lesson</a><a href="https://example.org/">External</a></div>')
    assert parser.items==[{'title':'A lesson','chapter':'Chapter 2 Configuration Space','sourceUrl':'https://modernrobotics.northwestern.edu/nu-gm-book-resource/lesson/'}]

def test_playlist_is_not_duplicated_as_its_first_video():
    media=youtube_embed('https://www.youtube.com/embed/csYtU2GY7FY?list=PLexample&autoplay=1')
    assert media['kind']=='playlist'
    assert media['youtubeUrl']=='https://www.youtube.com/playlist?list=PLexample'

def test_video_and_transcript_are_identified_without_copying_transcript_text():
    parser=VideoParser()
    parser.feed('<iframe src="https://www.youtube.com/embed/z29hYlagOYM?autoplay=1"></iframe><div id="tab-panel-transcript">Protected transcript text</div>')
    assert parser.transcript is True
    assert youtube_embed(parser.embeds[0])['videoId']=='z29hYlagOYM'
    assert not hasattr(parser,'transcript_text')

def test_unknown_media_hosts_are_rejected():
    assert youtube_embed('https://example.org/embed/z29hYlagOYM') is None
    assert youtube_embed('https://www.youtube.com/embed/invalid') is None
