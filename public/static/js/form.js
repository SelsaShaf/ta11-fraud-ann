// memakai fungsi dari script.js
const form = $("#formManual");
const hasilForm = $("#hasilForm");

// buat 28 kolom input
$("#fiturV").innerHTML = Array.from({ length: 28 }, (_, i) =>
  `<label>V${i + 1}<input type="number" name="V${i + 1}" step="any" required></label>`).join("");

const pesan = teks => hasilForm.innerHTML = `<p class="kosong">${teks}</p>`;

// isi form dari contoh data uji
async function isiForm(jenis) {
  try {
    const t = await ambil("/api/contoh?jenis=" + jenis);
    Object.entries(t).forEach(([nama, nilai]) => {
      const input = form.elements.namedItem(nama);
      if (input) input.value = nilai;
    });
    pesan(`Form terisi dengan contoh ${jenis}. Klik "Cek transaksi".`);
  } catch (e) { pesan(e.message); }
}

document.querySelectorAll("[data-isi]").forEach(b => b.onclick = () => isiForm(b.dataset.isi));

// buka fitur lanjutan jika ada yang kosong
form.addEventListener("invalid", e => {
  if (e.target.name.startsWith("V")) form.querySelector("details").open = true;
}, true);

form.onsubmit = async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  try {
    const h = await kirim([data]);
    const p = h.peluang[0], bahaya = p >= h.threshold;
    hasilForm.innerHTML = `<div class="hasil ${bahaya ? "bahaya" : ""}">
      <h3>${bahaya ? "Terindikasi penipuan" : "Terlihat normal"}</h3>
      <p>Skor penipuan <b>${persen(p, 2)}</b>, ambang keputusan ${persen(h.threshold)}.</p>
      <div class="meter"><span style="width:${p * 100}%"></span><i style="left:${h.threshold * 100}%"></i></div>
      <p>Nilai transaksi: €${angka(+data.Amount)}.</p></div>`;
  } catch (err) { pesan(err.message); }
};

isiForm("normal");