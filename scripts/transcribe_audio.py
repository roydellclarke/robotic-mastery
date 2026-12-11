"""Optional local-only transcription. Run with faster-whisper installed separately.
Speech model download requires network; source audio never leaves this machine.
Output is unverified machine transcription, not validated curriculum content.
"""
from pathlib import Path
from faster_whisper import WhisperModel
root=Path(__file__).resolve().parents[1]
model=WhisperModel('tiny.en',device='cpu',compute_type='int8',download_root=str(root/'tmp/speech-models'))
segments,info=model.transcribe(str(root/'Robotics_Kinematics/How_Robotic_Arms_Calculate_Motion.m4a'),beam_size=3,vad_filter=True)
path=root/'docs/source-extracts/audio-transcript.txt'
with path.open('w') as out:
    out.write('UNVERIFIED MACHINE TRANSCRIPT — tiny.en. Equations and names require source validation.\n\n')
    for i,segment in enumerate(segments):
        out.write(f'[{segment.start:.1f}–{segment.end:.1f}] {segment.text.strip()}\n')
        out.flush()
        if i%50==0:print(f'Transcribed through {segment.end:.0f}s',flush=True)
print(f'Complete: {path}',flush=True)
