"""Listen to WAV files and write down the sounds heard, as IPA.

usage: ear.py MODEL_DIR WAV_DIR   (prints one JSON object: {file: [[token, seconds], ...]})
A phoneme recognizer trained on human speech, used here to check a synthetic voice.
"""
import json, sys, wave
from pathlib import Path
import numpy as np
import onnxruntime as ort

model, wavs = Path(sys.argv[1]), Path(sys.argv[2])
vocab = {v: k for k, v in json.loads((model / "vocab.json").read_text("utf-8")).items()}
opt = ort.SessionOptions()
opt.intra_op_num_threads = 10
sess = ort.InferenceSession(str(model / "model.onnx"), opt, providers=["CPUExecutionProvider"])
name = sess.get_inputs()[0].name

# 24 kHz to 16 kHz: up by 2, low-pass, down by 3
n = np.arange(-60, 61)
fir = np.sinc(n / 3) * np.hamming(121)
fir *= 2 / fir.sum()

def load(p):
    with wave.open(str(p)) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
    up = np.zeros(len(x) * 2, np.float32); up[::2] = x
    y = np.convolve(up, fir, "same")[::3]
    y = np.concatenate([np.zeros(3200), y, np.zeros(3200)]).astype(np.float32)
    return (y - y.mean()) / (y.std() + 1e-7)

out = {}
for p in sorted(wavs.glob("*.wav")):
    ids = sess.run(None, {name: load(p)[None]})[0][0].argmax(-1)
    heard, prev = [], -1
    for t, i in enumerate(ids):
        if i != prev and vocab[int(i)] not in ("<pad>", "<s>", "</s>", "<unk>", "|"):
            heard.append([vocab[int(i)], round(t * 0.02 - 0.2, 2)])
        prev = i
    out[p.stem] = heard
sys.stdout.reconfigure(encoding="utf-8")
print(json.dumps(out, ensure_ascii=False))
