import json
from pathlib import Path
import numpy as np
from flask import Flask, jsonify, render_template, request

BASE = Path(__file__).parent
app = Flask(__name__, static_folder="public/static", static_url_path="/static")

INFO = json.loads((BASE / "model/info.json").read_text())
CONTOH = json.loads((BASE / "model/contoh.json").read_text())
berkas = np.load(BASE / "model/bobot.npz")
W = [berkas[f"arr_{i}"] for i in range(len(berkas.files))]
FITUR, MEAN, SKALA = INFO["fitur"], np.array(INFO["mean"]), np.array(INFO["skala"])


def prediksi(X):
    """Forward propagation ANN dengan NumPy."""
    Z = (X - MEAN) / SKALA
    for i in range(0, len(W), 2):
        Z = Z @ W[i] + W[i + 1]
        Z = np.maximum(Z, 0) if i < len(W) - 2 else 1 / (1 + np.exp(-np.clip(Z, -500, 500)))
    return Z.ravel()


@app.get("/")
def beranda():
    return render_template("index.html")


@app.get("/api/info")
def info():
    return jsonify({k: INFO[k] for k in ("threshold", "metrik", "cm", "history", "data")})


@app.get("/api/contoh")
def contoh():
    kelas = 1 if request.args.get("jenis") == "penipuan" else 0
    baris = [b for b in CONTOH if b["Class"] == kelas]
    return jsonify(baris[np.random.randint(len(baris))])


@app.post("/api/prediksi")
def api_prediksi():
    data = request.get_json(silent=True) or {}
    baris = data.get("baris")
    if not isinstance(baris, list) or not 0 < len(baris) <= 200:
        return jsonify(error="Kirim 1 sampai 200 transaksi."), 400
    try:
        X = np.array([[float(b[f]) for f in FITUR] for b in baris])
    except (KeyError, TypeError, ValueError):
        return jsonify(error="Kolom harus lengkap (Time, V1-V28, Amount) dan berupa angka."), 400
    if not np.isfinite(X).all():
        return jsonify(error="Ada nilai kosong atau tidak valid."), 400
    return jsonify(threshold=INFO["threshold"], peluang=prediksi(X).tolist())


if __name__ == "__main__":
    app.run(debug=True)
