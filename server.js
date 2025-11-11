const express = require('express');
const admin = require('firebase-admin');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Initialize Firebase Admin
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Enhanced Chatbot endpoint with doctor recommendations
app.post('/api/chat', async (req, res) => {
  const { message, userId } = req.body;
  
  try {
    const result = getAdvancedBotResponse(message.toLowerCase());
    
    // Save chat history
    await db.collection('chats').add({
      userId: userId,
      message: message,
      response: result.response,
      doctorRecommendation: result.doctorRecommendation,
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get chat history
app.get('/api/chat-history/:userId', async (req, res) => {
  try {
    const snapshot = await db.collection('chats')
      .where('userId', '==', req.params.userId)
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get();
    
    const chats = [];
    snapshot.forEach(doc => {
      chats.push({ id: doc.id, ...doc.data() });
    });
    
    res.json(chats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Save user profile
app.post('/api/user-profile', async (req, res) => {
  const { userId, profile } = req.body;
  
  try {
    await db.collection('users').doc(userId).set(profile, { merge: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Advanced medical chatbot with doctor recommendations
function getAdvancedBotResponse(message) {
  const responses = {
    // Keluhan umum
    'sakit kepala': {
      response: `Sakit kepala bisa disebabkan berbagai hal. Berikut saran awal:

📋 Penyebab Umum:
- Kurang tidur atau kelelahan
- Dehidrasi
- Stress atau tekanan
- Gangguan penglihatan
- Tekanan darah tinggi

💊 Pertolongan Pertama:
- Istirahat di ruangan gelap dan tenang
- Minum air putih 2-3 gelas
- Kompres dengan air hangat di dahi
- Hindari layar HP/laptop
- Konsumsi parasetamol jika perlu

⚠️ Segera ke dokter jika:
- Sakit kepala sangat hebat dan tiba-tiba
- Disertai demam tinggi, leher kaku, muntah
- Berlangsung lebih dari 3 hari
- Makin memburuk atau berulang`,
      doctorRecommendation: {
        text: 'Untuk pemeriksaan lebih lanjut, saya rekomendasikan konsultasi dengan Dokter Penyakit Dalam atau Dokter Saraf.',
        specialty: 'Dokter Penyakit Dalam'
      }
    },

    'demam': {
      response: `Demam adalah respons tubuh melawan infeksi. Berikut panduannya:

🌡️ Kategori Demam:
- Demam ringan: 37.5-38°C
- Demam sedang: 38-39°C
- Demam tinggi: >39°C

💊 Cara Mengatasi:
- Kompres dengan air hangat (bukan dingin!)
- Minum air putih banyak (8-10 gelas/hari)
- Pakai pakaian tipis dan nyaman
- Istirahat total
- Konsumsi parasetamol sesuai dosis (dewasa: 500mg tiap 6 jam)

⚠️ Segera ke dokter jika:
- Demam >38.5°C atau berlanjut >3 hari
- Disertai kejang, sesak napas, atau ruam
- Bayi <3 bulan dengan demam
- Demam disertai muntah terus menerus`,
      doctorRecommendation: {
        text: 'Jika demam berlanjut, sebaiknya konsultasi dengan Dokter Umum atau Dokter Penyakit Dalam untuk pemeriksaan.',
        specialty: 'Dokter Umum'
      }
    },

    'batuk': {
      response: `Batuk bisa kering atau berdahak. Berikut penanganannya:

🔍 Jenis Batuk:
- Batuk kering: Tanpa dahak, tenggorokan gatal
- Batuk berdahak: Mengeluarkan lendir
- Batuk produktif: Membersihkan saluran napas

💊 Cara Meredakan:
- Minum air hangat dengan madu dan lemon
- Berkumur air garam hangat
- Hindari makanan/minuman dingin
- Istirahat cukup (8 jam)
- Jaga kelembaban ruangan
- Hindari asap rokok dan polusi

🍯 Resep Alami:
- 2 sdm madu + perasan jeruk nipis
- Jahe hangat 3x sehari
- Teh herbal dengan madu

⚠️ Segera ke dokter jika:
- Batuk berdarah
- Sesak napas atau nyeri dada
- Batuk >2 minggu
- Disertai demam tinggi`,
      doctorRecommendation: {
        text: 'Untuk batuk yang berkepanjangan atau berdahak, konsultasi dengan Dokter Penyakit Dalam atau Dokter Paru.',
        specialty: 'Dokter Penyakit Dalam'
      }
    },

    'flu': {
      response: `Flu (influenza) adalah infeksi virus. Berikut cara mengatasinya:

🦠 Gejala Flu:
- Demam, menggigil
- Nyeri otot dan sendi
- Sakit kepala
- Hidung tersumbat
- Batuk dan sakit tenggorokan
- Lemas

💊 Perawatan di Rumah:
- Istirahat total 5-7 hari
- Minum air putih 10-12 gelas/hari
- Konsumsi vitamin C 1000mg/hari
- Makan makanan bergizi (sup ayam, buah)
- Jaga kebersihan (cuci tangan sering)
- Pakai masker jika keluar

🍊 Vitamin & Nutrisi:
- Vitamin C: Jeruk, kiwi, stroberi
- Zinc: Daging, telur, kacang
- Protein: Ayam, ikan, telur

⚠️ Segera ke dokter jika:
- Flu tidak membaik setelah 5 hari
- Demam tinggi terus menerus
- Sesak napas atau nyeri dada
- Dehidrasi (mulut kering, jarang buang air kecil)`,
      doctorRecommendation: {
        text: 'Jika gejala memburuk, konsultasi dengan Dokter Umum untuk pemeriksaan dan pengobatan yang tepat.',
        specialty: 'Dokter Umum'
      }
    },

    'sakit perut': {
      response: `Sakit perut memiliki banyak penyebab. Mari kita identifikasi:

📍 Lokasi Nyeri:
- Perut atas: Mungkin maag, GERD
- Perut bawah kanan: Waspadai apendisitis
- Perut bawah: Masalah usus atau reproduksi
- Seluruh perut: Infeksi, keracunan makanan

💊 Pertolongan Pertama:
- Kompres hangat di area nyeri
- Minum air hangat sedikit-sedikit
- Hindari makanan pedas, asam, berlemak
- Istirahat dengan posisi nyaman
- Hindari obat pereda nyeri tanpa konsultasi

🥗 Makanan yang Baik:
- Pisang
- Nasi putih
- Roti tawar
- Sup hangat
- Air kelapa

⚠️ DARURAT! Segera ke RS jika:
- Nyeri hebat dan tiba-tiba
- Disertai muntah darah atau BAB berdarah
- Perut kaku dan keras
- Demam tinggi`,
      doctorRecommendation: {
        text: 'Untuk sakit perut yang berkepanjangan, segera konsultasi dengan Dokter Penyakit Dalam atau Gastroenterologi.',
        specialty: 'Dokter Penyakit Dalam'
      }
    },

    'diare': {
      response: `Diare harus diatasi segera untuk mencegah dehidrasi:

💧 Bahaya Dehidrasi:
- Mulut dan lidah kering
- Jarang buang air kecil
- Lemas dan pusing
- Mata cekung

💊 Penanganan:
- Minum oralit setiap habis BAB
- Air putih banyak (10-12 gelas)
- Hindari susu dan makanan berminyak
- Makan bubur atau nasi dengan lauk sederhana
- Zinc 20mg (1x sehari)

🥤 Resep Oralit Rumah:
- 1 liter air matang
- 8 sendok teh gula
- 1 sendok teh garam
Minum setiap 30 menit

⚠️ Segera ke dokter jika:
- Diare >3 hari
- BAB berdarah atau hitam
- Demam tinggi
- Tanda dehidrasi berat`,
      doctorRecommendation: {
        text: 'Jika diare disertai darah atau tidak membaik, segera konsultasi dengan Dokter Penyakit Dalam.',
        specialty: 'Dokter Penyakit Dalam'
      }
    },

    'diabetes': {
      response: `Diabetes memerlukan penanganan serius dan berkelanjutan:

🩸 Gula Darah Normal:
- Puasa: <100 mg/dL
- 2 jam setelah makan: <140 mg/dL
- HbA1c: <5.7%

💊 Manajemen Diabetes:
- Cek gula darah rutin
- Minum obat teratur sesuai resep
- Diet rendah gula dan karbohidrat
- Olahraga teratur 30 menit/hari
- Jaga berat badan ideal

🥗 Makanan yang Baik:
- Sayuran hijau
- Protein tanpa lemak
- Kacang-kacangan
- Buah rendah gula (apel, pir)
- Nasi merah/gandum

❌ Hindari:
- Gula, kue manis
- Minuman bersoda
- Fast food
- Nasi putih berlebihan

⚠️ Komplikasi yang Harus Diwaspadai:
- Luka sulit sembuh
- Penglihatan kabur
- Sering kesemutan`,
      doctorRecommendation: {
        text: 'Diabetes memerlukan pemantauan rutin. Konsultasi dengan Dokter Penyakit Dalam atau Endokrinologi sangat direkomendasikan.',
        specialty: 'Dokter Penyakit Dalam'
      }
    },

    'hipertensi': {
      response: `Hipertensi (tekanan darah tinggi) sering tanpa gejala:

📊 Tekanan Darah:
- Normal: <120/80 mmHg
- Pre-hipertensi: 120-139/80-89 mmHg
- Hipertensi: ≥140/90 mmHg

💊 Pengelolaan:
- Minum obat teratur (jangan berhenti sendiri!)
- Cek tekanan darah rutin
- Kurangi garam (<1 sendok teh/hari)
- Olahraga teratur
- Kelola stress dengan meditasi

🥗 Pola Makan:
- Banyak sayur dan buah
- Kurangi garam dan MSG
- Hindari makanan olahan
- Konsumsi pisang, alpukat (kaya kalium)

🚫 Hindari:
- Makanan asin (keripik, ikan asin)
- Kafein berlebihan
- Merokok dan alkohol
- Stress berlebihan

⚠️ Bahaya Hipertensi:
- Stroke
- Serangan jantung
- Gagal ginjal`,
      doctorRecommendation: {
        text: 'Hipertensi memerlukan pemantauan dan pengobatan rutin. Konsultasi dengan Dokter Jantung atau Penyakit Dalam.',
        specialty: 'Dokter Jantung'
      }
    },

    'hamil': {
      response: `Kehamilan adalah perjalanan istimewa yang memerlukan perhatian:

🤰 Tanda-tanda Kehamilan:
- Terlambat haid
- Mual (morning sickness)
- Payudara membesar dan sensitif
- Sering buang air kecil
- Lemas dan mudah lelah

💊 Perawatan Kehamilan:
- Konsumsi asam folat 400mcg/hari
- Vitamin prenatal
- Hindari alkohol, rokok, kafein berlebih
- Istirahat cukup
- Olahraga ringan (jalan kaki, yoga)

🥗 Nutrisi Penting:
- Protein (daging, ikan, telur)
- Kalsium (susu, yogurt)
- Zat besi (bayam, daging merah)
- Omega-3 (ikan salmon)
- Folat (sayuran hijau)

❌ Hindari:
- Makanan mentah (sushi, telur setengah matang)
- Ikan tinggi merkuri
- Keju tidak pasteurisasi
- Daging deli

⚠️ Segera ke dokter jika:
- Perdarahan
- Nyeri perut hebat
- Demam tinggi
- Tidak merasakan gerakan janin`,
      doctorRecommendation: {
        text: 'Sangat penting melakukan pemeriksaan kehamilan rutin. Konsultasi dengan Dokter Kandungan (SpOG) segera.',
        specialty: 'Dokter Kandungan'
      }
    },

    'anak sakit': {
      response: `Kesehatan anak memerlukan perhatian khusus:

👶 Gejala Umum pada Anak:
- Demam
- Rewel dan menangis
- Nafsu makan berkurang
- Lemas
- Diare atau muntah

💊 Perawatan di Rumah:
- Jaga suhu tubuh (kompres hangat)
- Beri ASI/susu formula cukup
- Jangan paksa makan jika menolak
- Pantau suhu rutin
- Catat gejala untuk dokter

🍼 Nutrisi:
- ASI eksklusif 0-6 bulan
- MPASI bergizi 6+ bulan
- Hindari gula berlebihan
- Cukupi cairan

⚠️ SEGERA ke dokter jika:
- Bayi <3 bulan demam
- Kejang
- Sesak napas
- Muntah terus menerus
- Diare >6x dengan dehidrasi
- Ruam dengan demam`,
      doctorRecommendation: {
        text: 'Untuk kesehatan anak, konsultasi dengan Dokter Anak (Sp.A) sangat direkomendasikan.',
        specialty: 'Dokter Anak'
      }
    },

    'jerawat': {
      response: `Jerawat bisa diatasi dengan perawatan yang tepat:

🔍 Penyebab Jerawat:
- Produksi minyak berlebih
- Pori tersumbat
- Bakteri
- Hormonal
- Stress

💊 Perawatan:
- Cuci muka 2x sehari dengan cleanser lembut
- Gunakan produk non-comedogenic
- Hindari memencet jerawat
- Ganti sarung bantal rutin
- Kelola stress

🧴 Bahan Aktif yang Efektif:
- Salicylic acid 2%
- Benzoyl peroxide 2.5-5%
- Niacinamide
- Tea tree oil

🥗 Pola Makan:
- Kurangi gula dan susu
- Banyak sayur dan buah
- Minum air putih cukup
- Hindari makanan berminyak

⚠️ Konsultasi dokter jika:
- Jerawat parah (noduler/cystic)
- Meninggalkan bekas luka
- Tidak membaik dengan perawatan rumahan`,
      doctorRecommendation: {
        text: 'Untuk jerawat yang parah atau membandel, konsultasi dengan Dokter Kulit (Sp.KK) untuk treatment yang tepat.',
        specialty: 'Dokter Kulit'
      }
    },

    'mata': {
      response: `Kesehatan mata sangat penting untuk dijaga:

👁️ Masalah Mata Umum:
- Mata merah: Iritasi, infeksi
- Mata gatal: Alergi
- Penglihatan kabur: Minus/plus/silinder
- Mata kering: Kurang air mata

💊 Perawatan:
- Kompres air hangat/dingin
- Hindari mengucek mata
- Gunakan tetes mata sesuai anjuran
- Istirahatkan mata dari layar (20-20-20 rule)
- Tidur cukup

🖥️ Tips Mata Sehat:
- Setiap 20 menit lihat objek 20 kaki (6m) selama 20 detik
- Atur jarak layar 50-60cm dari mata
- Pencahayaan ruangan cukup
- Gunakan kacamata anti radiasi

🥕 Nutrisi untuk Mata:
- Vitamin A (wortel, ubi)
- Omega-3 (ikan salmon)
- Lutein (sayuran hijau)
- Vitamin C (jeruk, kiwi)

⚠️ Segera ke dokter jika:
- Nyeri mata hebat
- Penglihatan tiba-tiba kabur
- Mata merah dengan nyeri
- Keluar cairan berlebih`,
      doctorRecommendation: {
        text: 'Untuk masalah penglihatan dan kesehatan mata, konsultasi dengan Dokter Mata (Sp.M).',
        specialty: 'Dokter Mata'
      }
    },

    'gigi': {
      response: `Kesehatan gigi dan mulut sangat penting:

🦷 Masalah Gigi Umum:
- Gigi berlubang (karies)
- Karang gigi
- Gusi berdarah
- Gigi sensitif
- Bau mulut

💊 Perawatan Harian:
- Sikat gigi 2x sehari (pagi & malam)
- Gunakan pasta gigi fluoride
- Flossing 1x sehari
- Kumur dengan mouthwash
- Ganti sikat gigi tiap 3 bulan

🦷 Cara Sikat Gigi Benar:
- Gerakan memutar lembut
- Sikat semua permukaan gigi
- Sikat lidah juga
- Durasi minimal 2 menit

🍎 Makanan untuk Gigi:
- Susu dan keju (kalsium)
- Apel dan wortel (bersihkan gigi)
- Air putih
- Hindari: Gula, soda, makanan lengket

⚠️ Segera ke dokter jika:
- Sakit gigi hebat
- Gusi bengkak
- Gigi goyang
- Abses (benjolan bernanah)`,
      doctorRecommendation: {
        text: 'Untuk masalah gigi dan mulut, konsultasi dengan Dokter Gigi (Sp.KG). Periksakan gigi rutin 6 bulan sekali.',
        specialty: 'Dokter Gigi'
      }
    }
  };
  
  // Check for keywords and return response
  for (let key in responses) {
    if (message.includes(key)) {
      return responses[key];
    }
  }
  
  // Check for doctor request
  if (message.includes('dokter') || message.includes('konsultasi')) {
    return {
      response: `Tentu! Klinik-Ku memiliki dokter spesialis berpengalaman untuk berbagai keluhan:

👨‍⚕️ Spesialisasi Tersedia:
- Dokter Umum: Konsultasi kesehatan umum
- Dokter Anak (Sp.A): Kesehatan anak & bayi
- Dokter Kandungan (Sp.OG): Kehamilan & kesehatan wanita
- Dokter Penyakit Dalam (Sp.PD): Diabetes, hipertensi, dll
- Dokter Jantung (Sp.JP): Penyakit jantung
- Dokter Kulit (Sp.KK): Jerawat, eksim, perawatan kulit
- Dokter Mata (Sp.M): Masalah penglihatan
- Dokter Gigi (Sp.KG): Kesehatan gigi & mulut

Silakan klik tombol di bawah untuk memilih dokter sesuai keluhan Anda! 💙`,
      doctorRecommendation: {
        text: 'Pilih dokter spesialis yang sesuai dengan keluhan Anda untuk konsultasi lebih lanjut.',
        specialty: 'Semua Dokter'
      }
    };
  }
  
  // Default response with health tips
  return {
    response: `Halo! Saya Asisten Kesehatan Klinik-Ku. 👋

Saya dapat membantu Anda dengan informasi tentang:
- 🤒 Sakit kepala, demam, flu, batuk
- 💊 Diabetes, hipertensi
- 👶 Kesehatan anak
- 🤰 Kehamilan
- 🦷 Kesehatan gigi
- 👁️ Kesehatan mata
- 💆 Perawatan kulit dan jerawat

Atau ketik "dokter" untuk konsultasi langsung dengan dokter spesialis kami!

Silakan ceritakan keluhan Anda dengan detail:
- Gejala apa yang dirasakan?
- Sudah berapa lama?
- Apakah ada gejala lain?

Semakin detail informasi Anda, semakin baik saran yang bisa saya berikan! 💙`,
    doctorRecommendation: null
  };
}

app.listen(PORT, () => {
  console.log(`🏥 Klinik-Ku server running on http://localhost:${PORT}`);
  console.log(`📱 Access at: http://localhost:${PORT}/login.html`);
});