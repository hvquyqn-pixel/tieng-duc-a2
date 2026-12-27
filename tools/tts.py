"""Tạo âm thanh cho data/more.json bằng Supertonic 3 (sherpa-onnx).
Dùng: python3 tools/tts.py THU_MUC_MODEL [id ...]
Bài nào đã có file thì bỏ qua, trừ khi ghi rõ id."""
import json, os, subprocess, sys
import numpy as np, sherpa_onnx, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAY = {'FÖJ': 'Eff Öh Jott'}
VOICE = {'Frau': 1, 'Herr': 8}          # chọn theo từ đầu tiên của tên; ghi "voice" trong bài để đổi

def engine(d):
    p = lambda f: os.path.join(d, f)
    c = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(num_threads=4, supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(
        duration_predictor=p('duration_predictor.int8.onnx'), text_encoder=p('text_encoder.int8.onnx'), vector_estimator=p('vector_estimator.int8.onnx'),
        vocoder=p('vocoder.int8.onnx'), tts_json=p('tts.json'), unicode_indexer=p('unicode_indexer.bin'), voice_style=p('voice.bin'))))
    return sherpa_onnx.OfflineTts(c)

def say(tts, text, sid, speed):
    for k, v in SAY.items(): text = text.replace(k, v)
    g = sherpa_onnx.GenerationConfig(); g.sid = sid; g.speed = speed; g.num_steps = 12; g.extra = {'lang': 'de'}
    a = tts.generate(text, g); return np.asarray(a.samples, dtype=np.float32), a.sample_rate

def main():
    tts = engine(sys.argv[1]); only = sys.argv[2:]; f = os.path.join(ROOT, 'data/more.json'); D = json.load(open(f, encoding='utf-8'))
    os.makedirs(os.path.join(ROOT, 'audio/m'), exist_ok=True)
    for x in D['h']:
        out = os.path.join(ROOT, 'audio/m', x['id'] + '.mp3')
        if x['id'] not in only and os.path.exists(out): continue
        parts = []
        for who, text in x['a']:
            sid = x.get('voice', {}).get(who, VOICE.get(who.split()[0], 0)); s, sr = say(tts, text, sid, x.get('speed', 1))
            parts += [s / max(1e-6, np.sqrt(np.mean(s**2))) * .08, np.zeros(int(sr * .45), dtype=np.float32)]
        w = np.clip(np.concatenate([np.zeros(int(sr * .3), dtype=np.float32)] + parts), -1, 1); sf.write('/tmp/x.wav', w, sr)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '/tmp/x.wav', '-ac', '1', '-ar', '24000', '-b:a', '48k', out], check=True)
        x['du'] = round(len(w) / sr); x['au'] = 'm/' + x['id']; print(x['id'], x['du'], 's')
    s = json.dumps(D, ensure_ascii=False, indent=0); open(f, 'w', encoding='utf-8').write(s + '\n')

if __name__ == '__main__': main()
