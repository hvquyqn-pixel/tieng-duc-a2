"""Tạo âm thanh cho data/more.json bằng Supertonic 3 (sherpa-onnx).
Dùng: python3 tools/build.py; python3 tools/tts.py THU_MUC_MODEL id ...; python3 tools/tts.py gop"""
import json, os, subprocess, sys
import numpy as np, sherpa_onnx, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAY = {'FÖJ': 'Eff Öh Jott'}
VOICE = {'Frau': 1, 'Herr': 8}          # chọn theo từ đầu tiên của tên; ghi "voice" trong bài để đổi

def engine(d):
    p = lambda f: os.path.join(d, f)
    c = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(num_threads=2, supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(
        duration_predictor=p('duration_predictor.int8.onnx'), text_encoder=p('text_encoder.int8.onnx'), vector_estimator=p('vector_estimator.int8.onnx'),
        vocoder=p('vocoder.int8.onnx'), tts_json=p('tts.json'), unicode_indexer=p('unicode_indexer.bin'), voice_style=p('voice.bin'))))
    return sherpa_onnx.OfflineTts(c)

def say(tts, text, sid, speed):
    for k, v in SAY.items(): text = text.replace(k, v)
    g = sherpa_onnx.GenerationConfig(); g.sid = sid; g.speed = speed; g.num_steps = 10; g.extra = {'lang': 'de'}
    a = tts.generate(text, g); return np.asarray(a.samples, dtype=np.float32), a.sample_rate

def main():
    """Mỗi bài ghi mp3 và file thời gian .json cạnh nhau; chạy song song được, rồi "gop" vào more.json."""
    f = os.path.join(ROOT, 'data/more.json'); D = json.load(open(f, encoding='utf-8')); M = os.path.join(ROOT, 'audio/m'); os.makedirs(M, exist_ok=True)
    if sys.argv[1] == 'gop':
        for x in D['h']:
            t = os.path.join(M, x['id'] + '.json')
            if os.path.exists(t): x.update(json.load(open(t))); os.remove(t)
        open(f, 'w', encoding='utf-8').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')) + '\n'); return
    tts = engine(sys.argv[1])
    for x in D['h']:
        if x['id'] not in sys.argv[2:]: continue
        parts, ts, n = [np.zeros(13230, dtype=np.float32)], [], 13230
        for who, text in x['a']:
            sid = x.get('voice', {}).get(who, VOICE.get(who.split()[0], 0)); s, sr = say(tts, text, sid, x.get('speed', 1))
            ts.append(round(n / sr, 2)); s = s / max(1e-6, np.sqrt(np.mean(s**2))) * .08; parts += [s, np.zeros(int(sr * .45), dtype=np.float32)]; n += len(s) + int(sr * .45)
        w = np.clip(np.concatenate(parts), -1, 1); wav = '/tmp/' + x['id'] + '.wav'; sf.write(wav, w, sr)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-ac', '1', '-ar', '24000', '-b:a', '40k', os.path.join(M, x['id'] + '.mp3')], check=True)
        json.dump({'au': 'm/' + x['id'], 'du': round(len(w) / sr), 'ts': ts}, open(os.path.join(M, x['id'] + '.json'), 'w')); print(x['id'], round(len(w) / sr), flush=True)

if __name__ == '__main__': main()
