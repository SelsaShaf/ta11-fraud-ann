# CekKartu: Klasifikasi Penipuan Kartu Kredit dengan ANN

TA-11 Praktikum Pembelajaran Mesin
Selsa Shafana Alfiyani, NIM 301240041, Kelas 5B
Dosen: Mohammad Bayu Anggara, S.Kom., M.Kom.

## 1. Tentang proyek
Aplikasi web yang memperkirakan apakah transaksi kartu kredit normal (0) atau penipuan (1) memakai Artificial Neural Network.

## 2. Dataset
[Credit Card Fraud Detection (Kaggle)](https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud)

| Keterangan | Nilai |
|---|---|
| Baris awal | 284.807 (492 penipuan) |
| Setelah duplikat dihapus | 283.726 (473 penipuan) |
| Fitur | 30: Time, V1-V28, Amount |
| Missing values | 0 |

CSV (sekitar 151 MB) tidak diunggah ke GitHub karena melebihi batas 100 MB.

## 3. Metode
1. Imputasi median (pengaman) dan penghapusan duplikat.
2. Encoding tidak diperlukan: semua fitur numerik, target sudah 0/1.
3. Split stratified: 64% train, 16% validation, 20% test.
4. StandardScaler, di-fit hanya pada data train.
5. Arsitektur: 30 → Dense 16 (ReLU) → Dense 8 (ReLU) → Dense 1 (Sigmoid).
6. Adam, binary_crossentropy, batch 1024, maksimal 80 epoch, early stopping (patience 10), class_weight 1:10.
7. Threshold dipilih dari data validation (F1 tertinggi).

## 4. Hasil pada data test (56.746 transaksi)
| Metrik | Nilai |
|---|---|
| Akurasi | 99,93% |
| Precision | 87,32% |
| Recall | 65,26% |
| F1-score | 74,70% |

| | Prediksi normal | Prediksi penipuan |
|---|---|---|
| Aktual normal | 56.642 | 9 |
| Aktual penipuan | 33 | 62 |

Artinya 62 dari 95 penipuan terdeteksi dan 33 lolos. Untuk menaikkan recall, turunkan threshold, dengan risiko alarm palsu bertambah. Lakukan percobaan pada data validation, bukan data test.

## 5. Struktur folder
```
app.py                   Backend Flask dan prediksi NumPy
model/bobot.npz          Bobot ANN
model/info.json          Scaler, threshold, metrik, riwayat training
model/contoh.json        Contoh transaksi dari data test
model/model_ann.keras    Model Keras asli
templates/index.html     Halaman web
public/static/css        Tampilan
public/static/js         Interaksi
public/static/img        Gambar Anda
public/static/contoh.csv CSV untuk mencoba fitur unggah
notebook/                Notebook .ipynb
dataset/                 Tempat creditcard.csv
requirements.txt         Kebutuhan web
requirements-train.txt   Kebutuhan notebook
```

## 6. Menjalankan web di VS Code
Pasang Python 3.12, ekstrak ZIP, lalu buka folder `ta11-fraud-ann` di VS Code dan buka Terminal.

Windows (PowerShell):
```
python -m venv venv
venv\Scripts\Activate
pip install -r requirements.txt
python app.py
```
Mac/Linux:
```
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```
Buka http://127.0.0.1:5000. Hentikan dengan Ctrl+C.

## 7. Menjalankan notebook (opsional, model sudah tersedia)
1. Salin `creditcard.csv` ke folder `dataset`.
2. `pip install -r requirements-train.txt`
3. Pasang ekstensi Python dan Jupyter di VS Code.
4. Buka `notebook/TA11_ANN_Fraud.ipynb`, pilih kernel `venv`, klik Run All.

Menjalankan ulang akan menimpa file di `model/`. Angka bisa sedikit berbeda, jadi perbarui tabel di README.

## 8. Gambar
Taruh di `public/static/img`: `atm.png` (hero), `kartu-aman.png`, `kartu-curiga.png`. Gunakan gambar milik sendiri atau berlisensi bebas. Tanpa gambar, web tetap tampil rapi.

## 9. Upload ke GitHub
```
git init
git add .
git commit -m "TA-11 ANN fraud detection"
git branch -M main
git remote add origin https://github.com/USERNAME/ta11-fraud-ann.git
git push -u origin main
```

## 10. Deploy ke Vercel
1. Masuk ke vercel.com dengan akun GitHub.
2. Add New, Project, lalu Import repositori ini.
3. Biarkan pengaturan bawaan (Flask terdeteksi), klik Deploy.
4. Buka URL yang diberikan dan coba ketiga kartu pengecekan.

TensorFlow tidak dipakai di server, sehingga ukuran aplikasi kecil.

## 11. API
| Alamat | Fungsi |
|---|---|
| GET /api/info | Metrik dan riwayat training |
| GET /api/contoh?jenis=normal atau penipuan | Satu contoh transaksi |
| POST /api/prediksi | Body `{"baris":[{Time, V1..V28, Amount}]}`, maksimal 200 |

## 12. Kendala umum
| Masalah | Solusi |
|---|---|
| Aktivasi venv ditolak PowerShell | `Set-ExecutionPolicy -Scope Process RemoteSigned` |
| No module named flask | Aktifkan venv, ulangi pip install |
| TensorFlow gagal dipasang | Gunakan Python 3.12 |
| Gambar tidak muncul | Cek nama dan ekstensi file |
| Build Vercel gagal | Pastikan app.py ada di root repositori |
| CSV ditolak | Pastikan kolom lengkap dan tidak kosong |

## 13. Keterbatasan
Data hanya dua hari transaksi (2013), V1-V28 hasil PCA sehingga tidak bisa dijelaskan maknanya, dan skor bukan bukti pasti penipuan.

