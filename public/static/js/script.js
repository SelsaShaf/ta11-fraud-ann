const $ = s => document.querySelector(s);
const persen = (x, d = 1) => (x * 100).toLocaleString("id-ID", { maximumFractionDigits: d }) + "%";
const angka = x => x.toLocaleString("id-ID", { maximumFractionDigits: 2 });
const keluaran = $("#keluaran");

// status berdasarkan skor model
const statusSkor = (p, batas) =>
  p >= batas ? ["bahaya", "Terindikasi penipuan"]
  : p >= 0.5 ? ["waspada", "Mencurigakan, perlu diperiksa"]
  : ["", "Terlihat normal"];

// sembunyikan gambar yang belum ada
document.querySelectorAll("img").forEach(g => {
  const hapus = () => g.remove();
  g.complete && !g.naturalWidth ? hapus() : g.addEventListener("error", hapus);
});

async function ambil(url, opsi) {
  const r = await fetch(url, opsi);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Server tidak dapat dihubungi. Coba lagi.");
  return d;
}
const kirim = baris => ambil("/api/prediksi", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ baris }) });
const galat = e => keluaran.innerHTML = `<p class="kosong">${e.message}</p>`;

// tombol contoh
const tombolContoh = document.querySelectorAll("[data-jenis]");
tombolContoh.forEach(b => b.onclick = async () => {
  const jenis = b.dataset.jenis;
  tombolContoh.forEach(t => t.classList.toggle("aktif", t === b));
  b.disabled = true;
  try {
    const t = await ambil("/api/contoh?jenis=" + jenis);
    const h = await kirim([t]);
    const p = h.peluang[0], terdeteksi = p >= h.threshold, asli = t.Class === 1;
    const [kelas, judul] = statusSkor(p, h.threshold);
    keluaran.innerHTML = `<div class="hasil dari-${jenis} ${kelas}">
      <span class="label">Contoh ${jenis}</span>
      <h3>${judul}</h3>
      <p>Skor penipuan <b>${persen(p, 2)}</b>, ambang keputusan ${persen(h.threshold)}.</p>
      <div class="meter"><span style="width:${p * 100}%"></span><i style="left:${h.threshold * 100}%"></i></div>
      <p>Nilai transaksi: €${angka(t.Amount)}. Waktu: ${angka(t.Time / 3600)} jam sejak awal pencatatan.</p>
      <p>Data sebenarnya: <b>${asli ? "penipuan" : "normal"}</b>. Tebakan model ${asli === terdeteksi ? "benar" : "keliru"}.</p></div>`;
  } catch (e) { galat(e); }
  b.disabled = false;
});

// unggah CSV
$("#file").onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const [kepala, ...isi] = (await f.text()).trim().split(/\r?\n/).map(l => l.split(",").map(s => s.replace(/"/g, "").trim()));
    const baris = isi.slice(0, 200).map(k => Object.fromEntries(kepala.map((n, i) => [n, k[i] === "" ? null : k[i]])));
    const h = await kirim(baris);
    const n = h.peluang.filter(p => p >= h.threshold).length;
    keluaran.innerHTML = `<div class="hasil ${n ? "bahaya" : ""}"><h3>${n} dari ${baris.length} transaksi terindikasi penipuan</h3>
      ${isi.length > 200 ? "<p>Hanya 200 baris pertama yang diperiksa.</p>" : ""}
      <div class="gulir"><table><tr><th>Baris</th><th>Nilai (€)</th><th>Skor</th><th>Hasil</th></tr>
      ${h.peluang.map((p, i) => `<tr><td>${i + 1}</td><td>${angka(+baris[i].Amount)}</td><td>${persen(p, 2)}</td><td>${statusSkor(p, h.threshold)[1]}</td></tr>`).join("")}
      </table></div></div>`;
  } catch (err) { galat(err); }
  e.target.value = "";
};

// grafik training
function grafik(el, a, b) {
  const min = Math.min(...a, ...b), max = Math.max(...a, ...b);
  const garis = (d, warna) => `<polyline fill="none" stroke="${warna}" stroke-width="2.5" points="${d.map((v, i) =>
    `${55 + i * 335 / (d.length - 1 || 1)},${170 - (v - min) / (max - min || 1) * 155}`).join(" ")}"/>`;
  el.innerHTML = garis(a, "#6c5ce7") + garis(b, "#e4574a") +
    `<text x="0" y="18">${max.toFixed(4)}</text><text x="0" y="172">${min.toFixed(4)}</text>
     <text x="55" y="194">epoch 1</text><text x="335" y="194">epoch ${a.length}</text>`;
}

ambil("/api/info").then(({ metrik: m, cm, history: h, data: d }) => {
  const [[tn, fp], [fn, tp]] = cm;
  $("#nTotal").textContent = angka(d.total);
  $("#nFraud").textContent = angka(d.penipuan);
  $("#nRecall").textContent = persen(m.recall);
  $("#nPrec").textContent = persen(m.precision);
  grafik($("#gLoss"), h.loss, h.val_loss);
  grafik($("#gAcc"), h.accuracy, h.val_accuracy);
  $("#cm").innerHTML = [[tn, "Normal, ditebak normal", ""], [fp, "Normal, ditebak penipuan", "salah"],
    [fn, "Penipuan, ditebak normal (lolos)", "salah"], [tp, "Penipuan, berhasil terdeteksi", ""]]
    .map(([v, t, k]) => `<div class="${k}"><b>${angka(v)}</b>${t}</div>`).join("");
  $("#istilah").innerHTML = [
    ["Akurasi", m.akurasi, "(TP+TN) / semua data", "Porsi semua tebakan yang benar. Bisa menipu karena penipuan sangat jarang."],
    ["Precision", m.precision, `${tp} / (${tp}+${fp})`, "Dari semua yang ditandai penipuan, berapa yang benar penipuan."],
    ["Recall", m.recall, `${tp} / (${tp}+${fn})`, "Dari semua penipuan, berapa yang berhasil ditemukan."],
    ["F1-score", m.f1, "2 × P × R / (P + R)", "Rata-rata harmonis precision dan recall."]]
    .map(([n, v, r, t]) => `<div><h3>${n}</h3><b>${persen(v, 2)}</b><p>${t}</p><p>Hitungan: ${r}</p></div>`).join("");
}).catch(galat);
