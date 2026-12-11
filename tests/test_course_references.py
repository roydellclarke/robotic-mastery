"""Run only checked-in, author-controlled reference snippets, never learner input."""
import contextlib
import io
import json
from pathlib import Path
import pytest

CONTENT=json.loads((Path(__file__).parents[1]/'apps/web/lib/course-materials.json').read_text())
@pytest.mark.parametrize('lesson_id',list(CONTENT))
def test_author_reference_code(lesson_id):
    source=CONTENT[lesson_id]['python']
    compiled=compile(source,f'lesson_{lesson_id}_reference.py','exec')
    with contextlib.redirect_stdout(io.StringIO()):
        exec(compiled,{'__name__':'__reference_test__'})
