import { DifficultyLevel, GameMeta, GradeFilter, QuestionBank, SubjectFilter } from '../types/game';

export const SUBJECT_LIST: SubjectFilter[] = [
  'Semua Mapel',
  'Matematika',
  'IPA',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'IPS & Sejarah',
  'PPKn',
];

export const GRADE_LIST: GradeFilter[] = ['Semua Jenjang', 'SD', 'SMP', 'SMA'];

export const GAME_CATALOG: GameMeta[] = [
  {
    id: 'jempol',
    number: 1,
    title: 'Benar / Salah Jempol',
    shortDesc: 'Acungkan jempol ke atas (Benar) atau ke bawah (Salah) di depan kamera.',
    usesCamera: true,
    multiplayerLabel: '1 Pemain',
    difficulty: 'Mudah',
    controlHint: 'Jempol Atas = Benar · Jempol Bawah = Salah · Tombol B / S sebagai cadangan',
    instructions: [
      'Izinkan akses kamera. Video hanya diproses di perangkat dan tidak direkam.',
      'Arahkan jempol ke atas untuk BENAR, atau jempol ke bawah untuk SALAH.',
      'Tahan gestur selama 1,5 detik hingga lingkaran penuh, lalu turunkan tangan sebelum soal berikutnya.',
    ],
  },
  {
    id: 'multiplayer-room',
    number: 0,
    title: 'Arena Kuis Live (Room)',
    shortDesc: 'Multiplayer real-time antar HP/laptop dengan kode room & papan skor langsung.',
    usesCamera: false,
    multiplayerLabel: 'Multiplayer Online',
    difficulty: 'Mudah',
    controlHint: 'Buat Room (Host) atau Gabung dengan Kode 6 Huruf · Skor otomatis tersinkron',
    instructions: [
      'Satu guru atau ketua membuat Room dan membagikan kode room 6 huruf ke peserta.',
      'Siswa lain membuka aplikasi di HP/laptop masing-masing lalu memasukkan kode room.',
      'Jawab pilihan ganda A–D secepat mungkin untuk meraih bonus kecepatan di papan skor langsung.',
    ],
  },
  {
    id: 'pindah-zona',
    number: 3,
    title: 'Benar / Salah Pindah Zona',
    shortDesc: 'Multiplayer 2–4 siswa di depan satu kamera: berdiri di zona kiri atau kanan.',
    usesCamera: true,
    multiplayerLabel: '2–4 Pemain Kamera',
    difficulty: 'Sulit',
    controlHint: 'Kiri = SALAH · Kanan = BENAR · Hitung mundur 5 detik per soal',
    instructions: [
      'Arahkan kamera ke 2–4 siswa yang berdiri sejajar agar seluruh bahu terlihat.',
      'Saat hitung mundur 5 detik berjalan, berpindahlah ke sisi kiri (SALAH) atau kanan (BENAR).',
      'Skor dihitung terpisah untuk setiap nomor pemain, atau gunakan tombol cadangan per pemain.',
    ],
  },
  {
    id: 'miring-kepala',
    number: 2,
    title: 'Benar / Salah Miring Kepala',
    shortDesc: 'Miringkan kepala ke kanan untuk Benar atau ke kiri untuk Salah.',
    usesCamera: true,
    multiplayerLabel: '1 Pemain',
    difficulty: 'Sedang',
    controlHint: 'Miring Kanan = Benar · Miring Kiri = Salah · Tombol B / S sebagai cadangan',
    instructions: [
      'Duduk tegak lalu tekan tombol Kalibrasi Posisi Tegak di awal.',
      'Miringkan kepala >= 15° ke kanan (layar cermin) untuk BENAR, ke kiri untuk SALAH.',
      'Tahan 1 detik untuk mengunci jawaban, lalu tegakkan kepala kembali.',
    ],
  },
  {
    id: 'tangkap',
    number: 5,
    title: 'Tangkap Jawaban',
    shortDesc: 'Gerakkan ujung telunjuk atau pointer untuk menangkap jawaban yang jatuh.',
    usesCamera: true,
    multiplayerLabel: '1 Pemain',
    difficulty: 'Sedang',
    controlHint: 'Gerakkan Ujung Telunjuk / Pointer · 3 Nyawa · Kecepatan Meningkat',
    instructions: [
      'Baca soal di bagian atas layar, lalu tangkap gelembung jawaban yang tepat.',
      'Gunakan ujung jari telunjuk di depan kamera atau geser langsung dengan mouse/sentuhan.',
      'Jawaban benar menambah 10 poin; jawaban salah mengurangi 1 dari 3 nyawa.',
    ],
  },
  {
    id: 'tulis-udara',
    number: 6,
    title: 'Tulis di Udara',
    shortDesc: 'Cubit jempol dan telunjuk untuk menebalkan huruf atau angka di udara.',
    usesCamera: true,
    multiplayerLabel: '1 Pemain',
    difficulty: 'Sulit',
    controlHint: 'Cubit Jempol & Telunjuk untuk Menulis · Sentuhan/Mouse sebagai cadangan',
    instructions: [
      'Satukan ujung jempol dan telunjuk (mencubit) untuk mulai menggores di layar.',
      'Tebalkan huruf atau angka putus-putus serapi mungkin sebelum waktu habis.',
      'Tekan Periksa untuk mendapatkan penilaian ketepatan 1 sampai 3 bintang.',
    ],
  },
  {
    id: 'pilihan-ganda',
    number: 7,
    title: 'Kuis Pilihan Ganda',
    shortDesc: 'Main solo atau Duel 2 Pemain di satu layar: pilih A–D sebelum waktu habis.',
    usesCamera: false,
    multiplayerLabel: 'Solo / Duel 2P',
    difficulty: 'Mudah',
    controlHint: 'Klik A–D atau tekan 1–4 · Mendukung mode 1 Pemain & Duel 2 Pemain',
    instructions: [
      'Pilih mode 1 Pemain atau Duel 2 Pemain bergantian di satu perangkat.',
      'Tersedia 10 soal sesuai mata pelajaran dengan batas waktu 15 detik per soal.',
      'Semakin cepat menjawab benar, semakin besar bonus poin yang didapat.',
    ],
  },
  {
    id: 'cocok-kartu',
    number: 8,
    title: 'Cocokkan Kartu',
    shortDesc: 'Balik kartu dan pasangkan soal dengan jawaban yang tepat sesuai mapel.',
    usesCamera: false,
    multiplayerLabel: '1–2 Pemain',
    difficulty: 'Mudah',
    controlHint: 'Klik atau ketuk dua kartu untuk mencari pasangan soal dan jawaban',
    instructions: [
      'Kartu tertutup berisi pasangan pertanyaan dan jawaban sesuai mapel pilihan.',
      'Buka dua kartu sekaligus untuk mencocokkan soal dengan jawaban yang benar.',
      'Selesaikan semua pasangan dengan jumlah langkah sesedikit mungkin.',
    ],
  },
  {
    id: 'kelompok',
    number: 9,
    title: 'Seret & Kelompokkan',
    shortDesc: 'Seret atau ketuk item untuk mengelompokkannya ke dalam 3 kategori.',
    usesCamera: false,
    multiplayerLabel: '1 Pemain',
    difficulty: 'Mudah',
    controlHint: 'Seret kartu ke kotak kelompok · Atau ketuk kartu lalu ketuk kelompok di HP',
    instructions: [
      'Tersedia item bergambar sesuai tema pelajaran yang harus masuk ke 3 kelompok.',
      'Di laptop, seret kartu ke kelompok tujuan. Di HP, cukup ketuk kartu lalu ketuk kelompoknya.',
      'Kumpulkan skor tertinggi dengan meminimalkan kesalahan penempatan.',
    ],
  },
  {
    id: 'susun-kata',
    number: 10,
    title: 'Susun Kata',
    shortDesc: 'Urutkan huruf acak menjadi kata istilah pelajaran dengan petunjuk bergambar.',
    usesCamera: false,
    multiplayerLabel: '1 Pemain',
    difficulty: 'Mudah',
    controlHint: 'Ketuk huruf acak untuk menyusun kata · Ketuk huruf terpasang untuk membatalkan',
    instructions: [
      'Perhatikan gambar ikon dan petunjuk singkat di bagian atas.',
      'Ketuk ubin huruf satu per satu untuk membentuk kata istilah yang benar.',
      'Gunakan tombol Bantu 1 Huruf jika membutuhkan petunjuk.',
    ],
  },
  {
    id: 'roda-putar',
    number: 11,
    title: 'Roda Putar',
    shortDesc: 'Putar roda keberuntungan berisi nomor soal atau nama siswa tanpa pengulangan.',
    usesCamera: false,
    multiplayerLabel: 'Kelas / Kelompok',
    difficulty: 'Mudah',
    controlHint: 'Putar Roda · Jawab soal yang keluar · Pilihan terpakai otomatis dihapus',
    instructions: [
      'Pilih mode isi roda: Nomor Soal atau Nama Siswa (diatur di Menu Guru).',
      'Tekan Putar Roda! Setelah berhenti, peserta menjawab pertanyaan sesuai mapel.',
      'Nomor atau nama yang sudah keluar tidak akan diulang pada putaran berikutnya.',
    ],
  },
  {
    id: 'ular-tangga',
    number: 12,
    title: 'Ular Tangga Kuis',
    shortDesc: 'Permainan 2–4 pemain: jawab benar untuk melempar dadu dan maju ke petak 30.',
    usesCamera: false,
    multiplayerLabel: '2–4 Pemain',
    difficulty: 'Sedang',
    controlHint: '2–4 Pemain Bergantian · Jawab Benar = Lempar Dadu · Tangga Naik, Ular Turun',
    instructions: [
      'Atur 2 sampai 4 pemain yang bermain bergantian di satu perangkat.',
      'Setiap giliran, pemain harus menjawab 1 soal kuis dengan benar untuk membuka dadu.',
      'Mendarat di kaki tangga akan naik, sementara kepala ular membuat pion turun!',
    ],
  },
];

export const DEFAULT_QUESTION_BANK: QuestionBank = {
  trueFalse: [
    // IPA
    {
      id: 'tf-ipa-1',
      statement: 'Fotosintesis pada tumbuhan hijau menghasilkan oksigen yang dibutuhkan manusia untuk bernapas.',
      answer: true,
      explanation: 'Tumbuhan mengubah air dan CO₂ dengan bantuan cahaya matahari menjadi glukosa dan oksigen (O₂).',
      subject: 'IPA',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-ipa-2',
      statement: 'Matahari mengelilingi Bumi sehingga terjadi siang dan malam.',
      answer: false,
      explanation: 'Siang dan malam terjadi karena rotasi Bumi pada porosnya, sedangkan Bumi mengelilingi Matahari.',
      subject: 'IPA',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-ipa-3',
      statement: 'Air murni mendidih pada suhu 80 derajat Celcius di tekanan permukaan laut normal.',
      answer: false,
      explanation: 'Pada tekanan 1 atmosfer (permukaan laut), air murni mendidih pada suhu 100°C.',
      subject: 'IPA',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-ipa-4',
      statement: 'Paus dan lumba-lumba termasuk kelompok ikan karena hidup di air dan bernapas dengan insang.',
      answer: false,
      explanation: 'Paus dan lumba-lumba adalah mamalia laut yang bernapas menggunakan paru-paru dan menyusui anaknya.',
      subject: 'IPA',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-ipa-5',
      statement: 'Planet terbesar di tata surya kita adalah Jupiter.',
      answer: true,
      explanation: 'Jupiter merupakan planet raksasa gas dengan diameter sekitar 11 kali diameter Bumi.',
      subject: 'IPA',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-ipa-6',
      statement: 'Bunyi dapat merambat dengan cepat di ruang hampa udara.',
      answer: false,
      explanation: 'Bunyi adalah gelombang mekanik yang memerlukan medium (padat, cair, atau gas) untuk merambat.',
      subject: 'IPA',
      grade: 'SMP / SMA',
    },
    // Matematika
    {
      id: 'tf-mat-1',
      statement: 'Hasil dari 12 × 8 adalah 96.',
      answer: true,
      explanation: '12 dikali 8 sama dengan (10 × 8) + (2 × 8) = 80 + 16 = 96.',
      subject: 'Matematika',
      grade: 'SD',
    },
    {
      id: 'tf-mat-2',
      statement: 'Segitiga sama sisi memiliki tiga sudut yang masing-masing besarnya 60 derajat.',
      answer: true,
      explanation: 'Jumlah sudut segitiga adalah 180°. Karena ketiga sisinya sama, 180° ÷ 3 = 60°.',
      subject: 'Matematika',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-mat-3',
      statement: 'Bilangan prima terkecil adalah angka 2.',
      answer: true,
      explanation: '2 hanya memiliki dua faktor pembagi (1 dan 2) serta merupakan satu-satunya bilangan prima genap.',
      subject: 'Matematika',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-mat-4',
      statement: 'Jika sebuah persegi memiliki sisi 9 cm, maka kelilingnya adalah 36 cm.',
      answer: true,
      explanation: 'Keliling persegi = 4 × sisi = 4 × 9 cm = 36 cm.',
      subject: 'Matematika',
      grade: 'SD',
    },
    {
      id: 'tf-mat-5',
      statement: 'Nilai pecahan 3/5 lebih kecil daripada 1/2.',
      answer: false,
      explanation: '3/5 sama dengan 0,6 sedangkan 1/2 sama dengan 0,5, sehingga 3/5 lebih besar.',
      subject: 'Matematika',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-mat-6',
      statement: 'Hasil dari (-6) × (-4) adalah -24.',
      answer: false,
      explanation: 'Perkalian dua bilangan negatif menghasilkan bilangan positif, yaitu +24.',
      subject: 'Matematika',
      grade: 'SMP',
    },
    // Bahasa Indonesia
    {
      id: 'tf-bin-1',
      statement: 'Kata baku dalam bahasa Indonesia yang benar adalah "apotik", bukan "apotek".',
      answer: false,
      explanation: 'Menurut KBBI, penulisan baku yang benar adalah "apotek", demikian pula "praktik" dan "atlet".',
      subject: 'Bahasa Indonesia',
      grade: 'SMP / SMA',
    },
    {
      id: 'tf-bin-2',
      statement: 'Kalimat perintah diakhiri dengan tanda baca seru (!).',
      answer: true,
      explanation: 'Sesuai EYD, kalimat perintah atau seruan ditutup dengan tanda seru (!).',
      subject: 'Bahasa Indonesia',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-bin-3',
      statement: 'Antonim dari kata "optimis" adalah "pesimis".',
      answer: true,
      explanation: 'Optimis berarti berpengharapan baik, sedangkan lawan katanya (antonim) adalah pesimis.',
      subject: 'Bahasa Indonesia',
      grade: 'SD / SMP / SMA',
    },
    {
      id: 'tf-bin-4',
      statement: 'Pantun satu bait selalu terdiri dari 6 baris.',
      answer: false,
      explanation: 'Satu bait pantun terdiri dari 4 baris: baris 1–2 sampiran dan baris 3–4 isi dengan rima a-b-a-b.',
      subject: 'Bahasa Indonesia',
      grade: 'SD / SMP',
    },
    // Bahasa Inggris
    {
      id: 'tf-ing-1',
      statement: 'Dalam bahasa Inggris, bentuk lampau (past tense) dari kata kerja "go" adalah "went".',
      answer: true,
      explanation: '"Go" adalah irregular verb dengan bentuk Verb-2 "went" dan Verb-3 "gone".',
      subject: 'Bahasa Inggris',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-ing-2',
      statement: 'Kalimat "She don\'t like apples" sudah benar secara tata bahasa Inggris.',
      answer: false,
      explanation: 'Untuk subjek orang ketiga tunggal "She", kata bantu negatif yang tepat adalah "doesn\'t" (She doesn\'t like apples).',
      subject: 'Bahasa Inggris',
      grade: 'SMP / SMA',
    },
    {
      id: 'tf-ing-3',
      statement: 'Arti kata "library" dalam bahasa Indonesia adalah perpustakaan.',
      answer: true,
      explanation: '"Library" berarti perpustakaan, sedangkan toko buku disebut "bookstore".',
      subject: 'Bahasa Inggris',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-ing-4',
      statement: '"Wednesday" adalah nama hari dalam bahasa Inggris yang berarti hari Kamis.',
      answer: false,
      explanation: '"Wednesday" berarti hari Rabu, sedangkan hari Kamis adalah "Thursday".',
      subject: 'Bahasa Inggris',
      grade: 'SD',
    },
    // IPS & Sejarah
    {
      id: 'tf-ips-1',
      statement: 'Proklamasi Kemerdekaan Indonesia dibacakan pada tanggal 17 Agustus 1945.',
      answer: true,
      explanation: 'Ir. Soekarno didampingi Drs. Moh. Hatta membacakan naskah Proklamasi di Jalan Pegangsaan Timur 56.',
      subject: 'IPS & Sejarah',
      grade: 'SD / SMP / SMA',
    },
    {
      id: 'tf-ips-2',
      statement: 'Sumpah Pemuda diikrarkan pada tanggal 28 Oktober 1928.',
      answer: true,
      explanation: 'Kongres Pemuda II pada 28 Oktober 1928 melahirkan ikrar bertanah air, berbangsa, dan berbahasa satu: Indonesia.',
      subject: 'IPS & Sejarah',
      grade: 'SD / SMP / SMA',
    },
    {
      id: 'tf-ips-3',
      statement: 'Gunung tertinggi di Pulau Jawa adalah Gunung Semeru.',
      answer: true,
      explanation: 'Puncak Mahameru di Gunung Semeru memiliki ketinggian sekitar 3.676 meter di atas permukaan laut.',
      subject: 'IPS & Sejarah',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-ips-4',
      statement: 'Garis khatulistiwa tidak melewati wilayah negara Indonesia.',
      answer: false,
      explanation: 'Garis khatulistiwa melintasi Indonesia, salah satunya melewati Kota Pontianak di Kalimantan Barat.',
      subject: 'IPS & Sejarah',
      grade: 'SD / SMP',
    },
    // PPKn
    {
      id: 'tf-ppkn-1',
      statement: 'Lambang sila kedua Pancasila pada perisai Garuda adalah Rantai Emas.',
      answer: true,
      explanation: 'Sila kedua "Kemanusiaan yang adil dan beradab" dilambangkan dengan rantai emas bermata persegi dan lingkaran.',
      subject: 'PPKn',
      grade: 'SD / SMP',
    },
    {
      id: 'tf-ppkn-2',
      statement: 'Semboyan Bhinneka Tunggal Ika diambil dari kitab Sutasoma karya Mpu Tantular.',
      answer: true,
      explanation: 'Bhinneka Tunggal Ika berarti "Berbeda-beda tetapi tetap satu jua" dari kitab Sutasoma.',
      subject: 'PPKn',
      grade: 'SD / SMP / SMA',
    },
    {
      id: 'tf-ppkn-3',
      statement: 'Musyawarah untuk mufakat merupakan pencerminan sila ketiga Pancasila.',
      answer: false,
      explanation: 'Musyawarah untuk mufakat merupakan nilai utama sila keempat Pancasila (Kerakyatan).',
      subject: 'PPKn',
      grade: 'SD / SMP',
    },
    // Ekspansi Berjenjang Semua Mapel (TF)
    // IPA
    { id: 'tf-ipa-10', statement: 'Klorofil berada di dalam kloroplas dan berperan menyerap energi cahaya matahari.', answer: true, explanation: 'Klorofil adalah pigmen hijau pada kloroplas yang menangkap cahaya untuk fotosintesis.', subject: 'IPA', grade: 'SMP', difficulty: 'Mudah' },
    { id: 'tf-ipa-11', statement: 'Bunyi merambat paling cepat di ruang hampa udara.', answer: false, explanation: 'Bunyi memerlukan medium (zat padat, cair, atau gas) untuk merambat sehingga tidak bisa merambat di ruang hampa.', subject: 'IPA', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'tf-ipa-12', statement: 'Pada rangkaian listrik paralel, jika satu lampu putus maka lampu lainnya tetap menyala.', answer: true, explanation: 'Rangkaian paralel memiliki jalur arus bercabang sehingga arus tetap mengalir ke lampu lain.', subject: 'IPA', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'tf-ipa-13', statement: 'Pembelahan mitosis menghasilkan empat sel anak yang bersifat haploid.', answer: false, explanation: 'Mitosis menghasilkan dua sel anak yang identik dan diploid; meiosis yang menghasilkan empat sel haploid.', subject: 'IPA', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'tf-ipa-14', statement: 'Semakin tinggi ketinggian suatu tempat dari permukaan laut, tekanan udaranya semakin rendah.', answer: true, explanation: 'Kerapatan molekul udara berkurang di dataran tinggi sehingga tekanan atmosfer menurun.', subject: 'IPA', grade: 'SMP / SMA', difficulty: 'Sedang' },
    { id: 'tf-ipa-15', statement: 'Reaksi endoterm melepaskan kalor ke lingkungan sehingga suhu sekitar meningkat.', answer: false, explanation: 'Reaksi endoterm menyerap kalor dari lingkungan; reaksi eksoterm yang melepaskan kalor.', subject: 'IPA', grade: 'SMA', difficulty: 'Sulit' },
    // Matematika
    { id: 'tf-mtk-10', statement: 'Jumlah ketiga sudut dalam setiap segitiga adalah 180 derajat.', answer: true, explanation: 'Pada geometri datar (Euclidean), total sudut dalam segitiga selalu 180°.', subject: 'Matematika', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'tf-mtk-11', statement: 'Bilangan 1 merupakan bilangan prima terkecil.', answer: false, explanation: 'Bilangan prima terkecil adalah 2 karena bilangan prima tepat memiliki dua faktor positif berbeda.', subject: 'Matematika', grade: 'SD', difficulty: 'Mudah' },
    { id: 'tf-mtk-12', statement: 'Jika diagonal-diagonal sebuah jajar genjang saling tegak lurus dan sama panjang, bangun itu adalah persegi.', answer: true, explanation: 'Sifat diagonal sama panjang dan saling tegak lurus sekaligus dimiliki oleh persegi.', subject: 'Matematika', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'tf-mtk-13', statement: 'Dua garis lurus di bidang datar yang memiliki gradien sama dan berbeda konstanta akan berpotongan di satu titik.', answer: false, explanation: 'Dua garis dengan gradien sama dan konstanta berbeda bersifat sejajar dan tidak pernah berpotongan.', subject: 'Matematika', grade: 'SMP / SMA', difficulty: 'Sedang' },
    { id: 'tf-mtk-14', statement: 'Turunan pertama fungsi f(x) = 3x² + 5x − 7 adalah f\'(x) = 6x + 5.', answer: true, explanation: 'Menggunakan aturan pangkat: d/dx(3x²)=6x, d/dx(5x)=5, dan turunan konstanta adalah 0.', subject: 'Matematika', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'tf-mtk-15', statement: 'Peluang munculnya jumlah mata dadu 13 saat melempar dua dadu bersisi enam adalah 1/36.', answer: false, explanation: 'Jumlah maksimum dua dadu bersisi enam adalah 12, sehingga peluang mendapat 13 adalah 0.', subject: 'Matematika', grade: 'SMP / SMA', difficulty: 'Sulit' },
    // Bahasa Indonesia
    { id: 'tf-bindo-10', statement: 'Kalimat aktif memiliki subjek yang melakukan tindakan.', answer: true, explanation: 'Pada kalimat aktif, subjek berperan sebagai pelaku pekerjaan (biasanya berimbuhan me- atau ber-).', subject: 'Bahasa Indonesia', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'tf-bindo-11', statement: 'Tanda titik digunakan di akhir kalimat tanya.', answer: false, explanation: 'Kalimat tanya diakhiri tanda tanya (?), bukan tanda titik.', subject: 'Bahasa Indonesia', grade: 'SD', difficulty: 'Mudah' },
    { id: 'tf-bindo-12', statement: 'Majas personifikasi memberikan sifat-sifat manusia kepada benda mati.', answer: true, explanation: 'Contohnya: "Angin malam berbisik lembut di telingaku."', subject: 'Bahasa Indonesia', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'tf-bindo-13', statement: 'Paragraf induktif meletakkan kalimat utama di awal paragraf.', answer: false, explanation: 'Paragraf induktif meletakkan kalimat utama di akhir paragraf; paragraf deduktif di awal.', subject: 'Bahasa Indonesia', grade: 'SMP / SMA', difficulty: 'Sedang' },
    { id: 'tf-bindo-14', statement: 'Kohesi dalam wacana berkaitan dengan kepaduan bentuk antar kalimat melalui kata hubung dan rujukan.', answer: true, explanation: 'Kohesi adalah keserasian bentuk gramatikal/leksikal, sedangkan koherensi adalah kepaduan makna.', subject: 'Bahasa Indonesia', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'tf-bindo-15', statement: 'Frasa "ambang pintu" merupakan contoh kata majemuk bermakna kias yang disebut idiom murni.', answer: false, explanation: 'Ambang pintu bermakna lugas (bagian bawah pintu); contoh idiom murni misalnya "kambing hitam" atau "banting tulang".', subject: 'Bahasa Indonesia', grade: 'SMA', difficulty: 'Sulit' },
    // Bahasa Inggris
    { id: 'tf-bing-10', statement: 'Kata "children" adalah bentuk jamak (plural) dari "child".', answer: true, explanation: '"Child" memiliki bentuk jamak tidak beraturan (irregular plural), yaitu "children".', subject: 'Bahasa Inggris', grade: 'SD', difficulty: 'Mudah' },
    { id: 'tf-bing-11', statement: 'Kalimat "She don\'t like apples" sudah benar secara tata bahasa Inggris.', answer: false, explanation: 'Untuk subjek orang ketiga tunggal (he/she/it), bentuk negatifnya menggunakan "doesn\'t", bukan "don\'t".', subject: 'Bahasa Inggris', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'tf-bing-12', statement: 'Bentuk lampau (past tense) dari kata kerja "write" adalah "wrote".', answer: true, explanation: 'Write (V1) – Wrote (V2) – Written (V3).', subject: 'Bahasa Inggris', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'tf-bing-13', statement: 'Kata "expensive" membentuk tingkat perbandingan (comparative) menjadi "expensiver".', answer: false, explanation: 'Kata sifat panjang (≥3 suku kata) menggunakan "more", yaitu "more expensive".', subject: 'Bahasa Inggris', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'tf-bing-14', statement: 'Kalimat "If I had studied harder, I would have passed the exam" adalah Conditional Sentence Type 3.', answer: true, explanation: 'Type 3 memakai pola If + Past Perfect, would have + V3 untuk pengandaian masa lampau.', subject: 'Bahasa Inggris', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'tf-bing-15', statement: 'Pada Passive Voice, kata kerja utama selalu berbentuk Present Participle (Verb-ing).', answer: false, explanation: 'Passive Voice menggunakan pola be + Past Participle (Verb 3).', subject: 'Bahasa Inggris', grade: 'SMP / SMA', difficulty: 'Sulit' },
    // IPS & Sejarah
    { id: 'tf-ips-10', statement: 'Indonesia terletak di antara dua samudra, yaitu Samudra Hindia dan Samudra Pasifik.', answer: true, explanation: 'Letak geografis Indonesia diapit dua samudra (Hindia & Pasifik) dan dua benua (Asia & Australia).', subject: 'IPS & Sejarah', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'tf-ips-11', statement: 'Garis khatulistiwa membagi bumi menjadi belahan barat dan belahan timur.', answer: false, explanation: 'Garis khatulistiwa (lintang 0°) membagi bumi menjadi belahan utara dan selatan; garis bujur 0° membagi barat-timur.', subject: 'IPS & Sejarah', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'tf-ips-12', statement: 'Sumpah Pemuda diikrarkan pada tanggal 28 Oktober 1928.', answer: true, explanation: 'Kongres Pemuda II menghasilkan ikrar satu tanah air, satu bangsa, dan satu bahasa Indonesia.', subject: 'IPS & Sejarah', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'tf-ips-13', statement: 'Inflasi adalah kondisi ketika nilai uang naik dan harga barang secara umum turun.', answer: false, explanation: 'Inflasi adalah kenaikan harga barang dan jasa secara umum dan terus-menerus sehingga nilai uang turun.', subject: 'IPS & Sejarah', grade: 'SMA', difficulty: 'Sedang' },
    { id: 'tf-ips-14', statement: 'Sistem tanam paksa (Cultuurstelsel) pada masa kolonial Belanda diperkenalkan oleh Johannes van den Bosch.', answer: true, explanation: 'Van den Bosch menerapkan Cultuurstelsel tahun 1830 untuk menutup kas Belanda yang defisit.', subject: 'IPS & Sejarah', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'tf-ips-15', statement: 'Elastisitas permintaan inelastis terjadi ketika persentase perubahan jumlah barang diminta lebih besar daripada perubahan harga.', answer: false, explanation: 'Permintaan inelastis berarti perubahan jumlah diminta lebih kecil dari perubahan harga (contoh: kebutuhan pokok).', subject: 'IPS & Sejarah', grade: 'SMA', difficulty: 'Sulit' },
    // PPKn
    { id: 'tf-ppkn-10', statement: 'Lambang negara Indonesia adalah Garuda Pancasila dengan semboyan Bhinneka Tunggal Ika.', answer: true, explanation: 'Bhinneka Tunggal Ika berarti berbeda-beda tetapi tetap satu jua.', subject: 'PPKn', grade: 'SD', difficulty: 'Mudah' },
    { id: 'tf-ppkn-11', statement: 'Warna merah pada bendera Sang Saka Merah Putih melambangkan kesucian.', answer: false, explanation: 'Merah melambangkan keberanian, sedangkan putih melambangkan kesucian.', subject: 'PPKn', grade: 'SD', difficulty: 'Mudah' },
    { id: 'tf-ppkn-12', statement: 'Sistem pemerintahan Indonesia menurut UUD 1945 adalah presidensial.', answer: true, explanation: 'Presiden berkedudukan sebagai kepala negara sekaligus kepala pemerintahan.', subject: 'PPKn', grade: 'SMP / SMA', difficulty: 'Sedang' },
    { id: 'tf-ppkn-13', statement: 'Mahkamah Agung berwenang menguji undang-undang terhadap Undang-Undang Dasar 1945.', answer: false, explanation: 'Pengujian UU terhadap UUD 1945 (judicial review) adalah kewenangan Mahkamah Konstitusi (MK).', subject: 'PPKn', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'tf-ppkn-14', statement: 'Hak asasi manusia berlaku universal tanpa membedakan suku, agama, ras, atau golongan.', answer: true, explanation: 'HAM melekat pada setiap manusia sejak lahir dan wajib dihormati oleh negara maupun masyarakat.', subject: 'PPKn', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'tf-ppkn-15', statement: 'Dalam konsep otonomi daerah, kebijakan pertahanan negara dan moneter sepenuhnya diserahkan ke pemerintah kabupaten.', answer: false, explanation: 'Pertahanan, keamanan, moneter, yustisi, agama, dan politik luar negeri merupakan urusan absolut pemerintah pusat.', subject: 'PPKn', grade: 'SMA', difficulty: 'Sulit' },
  ],

  multipleChoice: [
    // IPA
    {
      id: 'mc-ipa-1',
      question: 'Bagian tumbuhan yang berfungsi utama menyerap air dan mineral dari dalam tanah adalah...',
      options: ['Daun', 'Akar', 'Bunga', 'Buah'],
      correctIndex: 1,
      explanation: 'Akar memiliki rambut akar yang memperluas bidang penyerapan air dan unsur hara dari tanah.',
      subject: 'IPA',
      grade: 'SD',
    },
    {
      id: 'mc-ipa-2',
      question: 'Perubahan wujud benda dari gas langsung menjadi padat disebut...',
      options: ['Mengembun', 'Menyublim', 'Mengkristal', 'Membeku'],
      correctIndex: 2,
      explanation: 'Gas menjadi padat disebut mengkristal (deposisi), contohnya terbentuknya salju dari uap air.',
      subject: 'IPA',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-ipa-3',
      question: 'Satuan Internasional (SI) untuk kuat arus listrik adalah...',
      options: ['Volt', 'Watt', 'Ohm', 'Ampere'],
      correctIndex: 3,
      explanation: 'Ampere (A) adalah satuan kuat arus listrik, Volt untuk tegangan, Ohm untuk hambatan, Watt untuk daya.',
      subject: 'IPA',
      grade: 'SMP / SMA',
    },
    {
      id: 'mc-ipa-4',
      question: 'Organel sel yang berfungsi sebagai pusat penghasil energi (ATP) melalui respirasi sel adalah...',
      options: ['Ribosom', 'Mitokondria', 'Lisosom', 'Vakuola'],
      correctIndex: 1,
      explanation: 'Mitokondria menghasilkan ATP melalui proses respirasi seluler.',
      subject: 'IPA',
      grade: 'SMP / SMA',
    },
    {
      id: 'mc-ipa-5',
      question: 'Gas terbanyak penyusun atmosfer Bumi (sekitar 78%) adalah...',
      options: ['Oksigen', 'Nitrogen', 'Karbon dioksida', 'Argon'],
      correctIndex: 1,
      explanation: 'Atmosfer Bumi tersusun sekitar 78% nitrogen, 21% oksigen, dan 1% gas lainnya.',
      subject: 'IPA',
      grade: 'SMP / SMA',
    },
    // Matematika
    {
      id: 'mc-mat-1',
      question: 'Berapakah hasil dari (24 ÷ 3) + 17?',
      options: ['23', '25', '27', '29'],
      correctIndex: 1,
      explanation: 'Kerjakan pembagian terlebih dahulu: 24 ÷ 3 = 8, lalu 8 + 17 = 25.',
      subject: 'Matematika',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-mat-2',
      question: 'Luas segitiga dengan alas 14 cm dan tinggi 10 cm adalah...',
      options: ['140 cm²', '70 cm²', '48 cm²', '24 cm²'],
      correctIndex: 1,
      explanation: 'Luas segitiga = ½ × alas × tinggi = ½ × 14 × 10 = 70 cm².',
      subject: 'Matematika',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-mat-3',
      question: 'Jika harga sebuah buku Rp40.000 mendapat diskon 25%, harga yang harus dibayar adalah...',
      options: ['Rp10.000', 'Rp25.000', 'Rp30.000', 'Rp35.000'],
      correctIndex: 2,
      explanation: 'Diskon 25% dari 40.000 adalah 10.000, sehingga harga bayar = 40.000 - 10.000 = Rp30.000.',
      subject: 'Matematika',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-mat-4',
      question: 'Bilangan pecahan yang senilai dengan ¾ adalah...',
      options: ['6/8', '4/6', '9/16', '5/8'],
      correctIndex: 0,
      explanation: 'Pembilang dan penyebut ¾ dikali 2 menghasilkan 6/8.',
      subject: 'Matematika',
      grade: 'SD',
    },
    {
      id: 'mc-mat-5',
      question: 'Jika 3x + 5 = 20, maka nilai x yang memenuhi adalah...',
      options: ['3', '4', '5', '6'],
      correctIndex: 2,
      explanation: '3x = 20 - 5 = 15, maka x = 15 ÷ 3 = 5.',
      subject: 'Matematika',
      grade: 'SMP / SMA',
    },
    // Bahasa Indonesia
    {
      id: 'mc-bin-1',
      question: 'Kalimat yang menggunakan kata baku dengan tepat adalah...',
      options: [
        'Atlit itu berlatih di stadion.',
        'Saya membeli obat di apotik.',
        'Jadwal ujian telah diumumkan guru.',
        'Ia meminta ijin tidak masuk sekolah.',
      ],
      correctIndex: 2,
      explanation: 'Kata "jadwal" sudah baku. Bentuk baku lainnya adalah atlet, apotek, dan izin.',
      subject: 'Bahasa Indonesia',
      grade: 'SMP / SMA',
    },
    {
      id: 'mc-bin-2',
      question: 'Majas yang menggambarkan benda mati seolah-olah memiliki sifat seperti manusia disebut...',
      options: ['Hiperbola', 'Metafora', 'Personifikasi', 'Simile'],
      correctIndex: 2,
      explanation: 'Contoh personifikasi: "Angin malam berbisik lembut di antara dedaunan."',
      subject: 'Bahasa Indonesia',
      grade: 'SMP / SMA',
    },
    {
      id: 'mc-bin-3',
      question: 'Ide pokok dari suatu paragraf biasanya termuat di dalam...',
      options: ['Kalimat utama', 'Kalimat tanya', 'Daftar pustaka', 'Catatan kaki'],
      correctIndex: 0,
      explanation: 'Kalimat utama memuat gagasan pokok yang kemudian dijelaskan oleh kalimat-kalimat penjelas.',
      subject: 'Bahasa Indonesia',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-bin-4',
      question: 'Kata berimbuhan yang bermakna melakukan pekerjaan dengan alat terdapat pada...',
      options: ['Memotong dengan pisau', 'Menggunting kertas', 'Berlari kencang', 'Tertawa riang'],
      correctIndex: 1,
      explanation: 'Kata "menggunting" berarti memotong menggunakan alat gunting.',
      subject: 'Bahasa Indonesia',
      grade: 'SD / SMP',
    },
    // Bahasa Inggris
    {
      id: 'mc-ing-1',
      question: 'Complete the sentence: "My brother _____ football every Sunday morning."',
      options: ['play', 'plays', 'playing', 'played'],
      correctIndex: 1,
      explanation: 'Simple Present Tense dengan subjek tunggal "My brother" menggunakan verb + s (plays).',
      subject: 'Bahasa Inggris',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-ing-2',
      question: 'What is the opposite (antonim) of the word "expensive"?',
      options: ['Big', 'Fast', 'Cheap', 'Heavy'],
      correctIndex: 2,
      explanation: '"Expensive" berarti mahal, sedangkan lawan katanya "cheap" berarti murah.',
      subject: 'Bahasa Inggris',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-ing-3',
      question: 'Choose the correct greeting when you meet your teacher at 07:30 AM:',
      options: ['Good night', 'Good morning', 'Good evening', 'Good afternoon'],
      correctIndex: 1,
      explanation: 'Pukul 07:30 pagi menggunakan sapaan "Good morning".',
      subject: 'Bahasa Inggris',
      grade: 'SD',
    },
    {
      id: 'mc-ing-4',
      question: 'They _____ studying English when the bell rang.',
      options: ['was', 'is', 'were', 'are'],
      correctIndex: 2,
      explanation: 'Past Continuous Tense dengan subjek jamak "They" menggunakan "were".',
      subject: 'Bahasa Inggris',
      grade: 'SMP / SMA',
    },
    // IPS & Sejarah
    {
      id: 'mc-ips-1',
      question: 'Selat yang memisahkan Pulau Jawa dan Pulau Sumatra adalah...',
      options: ['Selat Bali', 'Selat Sunda', 'Selat Malaka', 'Selat Makassar'],
      correctIndex: 1,
      explanation: 'Selat Sunda menghubungkan Laut Jawa dan Samudra Hindia di antara Pulau Jawa dan Sumatra.',
      subject: 'IPS & Sejarah',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-ips-2',
      question: 'Kerajaan Hindu tertua di Indonesia yang terletak di Kalimantan Timur adalah...',
      options: ['Majapahit', 'Kutai', 'Tarumanegara', 'Sriwijaya'],
      correctIndex: 1,
      explanation: 'Kerajaan Kutai Martadipura berdiri sekitar abad ke-4 Masehi dengan peninggalan prasasti Yupa.',
      subject: 'IPS & Sejarah',
      grade: 'SD / SMP / SMA',
    },
    {
      id: 'mc-ips-3',
      question: 'Lembaga kerja sama negara-negara di kawasan Asia Tenggara disebut...',
      options: ['PBB', 'ASEAN', 'APEC', 'OPEC'],
      correctIndex: 1,
      explanation: 'ASEAN didirikan pada 8 Agustus 1967 di Bangkok oleh 5 negara pendiri termasuk Indonesia.',
      subject: 'IPS & Sejarah',
      grade: 'SD / SMP / SMA',
    },
    // PPKn
    {
      id: 'mc-ppkn-1',
      question: 'Simbol sila keempat Pancasila pada perisai Garuda Pancasila adalah...',
      options: ['Pohon Beringin', 'Rantai Emas', 'Kepala Banteng', 'Padi dan Kapas'],
      correctIndex: 2,
      explanation: 'Kepala banteng melambangkan musyawarah dan mufakat dalam sila keempat Pancasila.',
      subject: 'PPKn',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-ppkn-2',
      question: 'Menghormati teman yang sedang beribadah merupakan pengamalan Pancasila sila ke...',
      options: ['Satu', 'Dua', 'Tiga', 'Lima'],
      correctIndex: 0,
      explanation: 'Toleransi antarumat beragama merupakan wujud pengamalan sila pertama: Ketuhanan Yang Maha Esa.',
      subject: 'PPKn',
      grade: 'SD / SMP',
    },
    {
      id: 'mc-ppkn-3',
      question: 'Undang-Undang Dasar Negara Republik Indonesia tahun 1945 disahkan oleh PPKI pada tanggal...',
      options: ['17 Agustus 1945', '18 Agustus 1945', '1 Juni 1945', '28 Oktober 1928'],
      correctIndex: 1,
      explanation: 'Sehari setelah Proklamasi, yaitu 18 Agustus 1945, PPKI mengesahkan UUD 1945.',
      subject: 'PPKn',
      grade: 'SMP / SMA',
    },
    // Ekspansi Berjenjang Semua Mapel (MC)
    // IPA
    { id: 'mc-ipa-10', question: 'Hewan pemakan tumbuhan sekaligus daging disebut...', options: ['Herbivora', 'Karnivora', 'Omnivora', 'Insektivora'], correctIndex: 2, explanation: 'Omnivora adalah pemakan segala (tumbuhan dan hewan), contohnya ayam dan beruang.', subject: 'IPA', grade: 'SD', difficulty: 'Mudah' },
    { id: 'mc-ipa-11', question: 'Perubahan wujud zat dari padat langsung menjadi gas disebut...', options: ['Membeku', 'Mencair', 'Menyublim', 'Mengembun'], correctIndex: 2, explanation: 'Contoh peristiwa menyublim adalah kapur barus yang lama-kelamaan habis.', subject: 'IPA', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'mc-ipa-12', question: 'Jika benda bermassa 4 kg diberi percepatan 3 m/s², besar gaya yang bekerja adalah...', options: ['7 N', '12 N', '1,3 N', '24 N'], correctIndex: 1, explanation: 'Berdasarkan Hukum II Newton: F = m × a = 4 × 3 = 12 Newton.', subject: 'IPA', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-ipa-13', question: 'Bagian jantung yang memompa darah kaya oksigen ke seluruh tubuh adalah...', options: ['Serambi kanan', 'Bilik kanan', 'Serambi kiri', 'Bilik kiri'], correctIndex: 3, explanation: 'Bilik kiri memiliki dinding paling tebal karena memompa darah melalui aorta ke seluruh tubuh.', subject: 'IPA', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-ipa-14', question: 'Enzim yang bekerja mengubah protein menjadi pepton di lambung adalah...', options: ['Amilase', 'Pepsin', 'Lipase', 'Ptialin'], correctIndex: 1, explanation: 'Pepsin diaktifkan oleh HCl di lambung untuk memecah protein menjadi pepton.', subject: 'IPA', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'mc-ipa-15', question: 'Sebuah hambatan 6 Ω dan 3 Ω disusun paralel. Hambatan penggantinya adalah...', options: ['9 Ω', '4,5 Ω', '2 Ω', '1,5 Ω'], correctIndex: 2, explanation: '1/Rp = 1/6 + 1/3 = 3/6 = 1/2, sehingga Rp = 2 Ω.', subject: 'IPA', grade: 'SMP / SMA', difficulty: 'Sulit' },
    // Matematika
    { id: 'mc-mtk-10', question: 'Hasil dari 15 × 6 − 20 adalah...', options: ['60', '70', '80', '90'], correctIndex: 1, explanation: 'Kerjakan perkalian dulu: 15 × 6 = 90, lalu 90 − 20 = 70.', subject: 'Matematika', grade: 'SD', difficulty: 'Mudah' },
    { id: 'mc-mtk-11', question: 'KPK dari bilangan 6 dan 8 adalah...', options: ['12', '16', '24', '48'], correctIndex: 2, explanation: 'Kelipatan 6: 6,12,18,24. Kelipatan 8: 8,16,24. KPK terkecilnya 24.', subject: 'Matematika', grade: 'SD', difficulty: 'Mudah' },
    { id: 'mc-mtk-12', question: 'Luas segitiga dengan alas 12 cm dan tinggi 9 cm adalah...', options: ['21 cm²', '42 cm²', '54 cm²', '108 cm²'], correctIndex: 2, explanation: 'Luas segitiga = 1/2 × alas × tinggi = 1/2 × 12 × 9 = 54 cm².', subject: 'Matematika', grade: 'SD / SMP', difficulty: 'Sedang' },
    { id: 'mc-mtk-13', question: 'Jika 3x − 5 = 16, maka nilai x adalah...', options: ['5', '6', '7', '8'], correctIndex: 2, explanation: '3x = 16 + 5 = 21, sehingga x = 21 / 3 = 7.', subject: 'Matematika', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-mtk-14', question: 'Akar-akar dari persamaan kuadrat x² − 5x + 6 = 0 adalah...', options: ['1 dan 6', '2 dan 3', '-2 dan -3', '2 dan -3'], correctIndex: 1, explanation: 'Faktorkan menjadi (x − 2)(x − 3) = 0, sehingga x = 2 atau x = 3.', subject: 'Matematika', grade: 'SMP / SMA', difficulty: 'Sulit' },
    { id: 'mc-mtk-15', question: 'Nilai dari log₂(32) + log₃(9) adalah...', options: ['5', '6', '7', '8'], correctIndex: 2, explanation: 'log₂(32) = 5 karena 2⁵=32, dan log₃(9) = 2 karena 3²=9. Jumlahnya 7.', subject: 'Matematika', grade: 'SMA', difficulty: 'Sulit' },
    // Bahasa Indonesia
    { id: 'mc-bindo-10', question: 'Sinonim dari kata "cerdas" adalah...', options: ['Lambat', 'Pandai', 'Malas', 'Gelap'], correctIndex: 1, explanation: 'Cerdas memiliki arti yang sama dengan pandai atau pintar.', subject: 'Bahasa Indonesia', grade: 'SD', difficulty: 'Mudah' },
    { id: 'mc-bindo-11', question: 'Antonim dari kata "abadi" adalah...', options: ['Kekal', 'Sementara', 'Lama', 'Tinggi'], correctIndex: 1, explanation: 'Abadi berarti kekal selamanya, lawannya adalah sementara atau fana.', subject: 'Bahasa Indonesia', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'mc-bindo-12', question: 'Kalimat "Suaranya menggelegar membelah angkasa" menggunakan majas...', options: ['Litotes', 'Hiperbola', 'Simile', 'Eufemisme'], correctIndex: 1, explanation: 'Hiperbola melebih-lebihkan kenyataan untuk efek dramatis.', subject: 'Bahasa Indonesia', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-bindo-13', question: 'Penulisan kata baku yang benar sesuai KBBI adalah...', options: ['Apotik', 'Aktifitas', 'Analisis', 'Resiko'], correctIndex: 2, explanation: 'Bentuk baku KBBI adalah analisis, apotek, aktivitas, dan risiko.', subject: 'Bahasa Indonesia', grade: 'SMP / SMA', difficulty: 'Sedang' },
    { id: 'mc-bindo-14', question: 'Bagian teks eksplanasi yang memaparkan sebab-akibat terjadinya fenomena disebut...', options: ['Pernyataan umum', 'Deretan penjelas', 'Resolusi', 'Reorientasi'], correctIndex: 1, explanation: 'Deretan penjelas (urutan sebab-akibat) menjelaskan proses terjadinya suatu fenomena.', subject: 'Bahasa Indonesia', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'mc-bindo-15', question: 'Konjungsi yang tepat untuk menyatakan hubungan pertentangan antar kalimat adalah...', options: ['Oleh karena itu', 'Selain itu', 'Akan tetapi', 'Dengan demikian'], correctIndex: 2, explanation: '"Akan tetapi" atau "Namun" digunakan untuk menyatakan pertentangan.', subject: 'Bahasa Indonesia', grade: 'SMA', difficulty: 'Sulit' },
    // Bahasa Inggris
    { id: 'mc-bing-10', question: 'What is the English word for "perpustakaan"?', options: ['Laboratory', 'Library', 'Canteen', 'Classroom'], correctIndex: 1, explanation: 'Library artinya perpustakaan tempat meminjam dan membaca buku.', subject: 'Bahasa Inggris', grade: 'SD', difficulty: 'Mudah' },
    { id: 'mc-bing-11', question: 'They ___ football in the schoolyard every afternoon.', options: ['plays', 'play', 'played', 'playing'], correctIndex: 1, explanation: 'Subjek jamak "They" pada Simple Present Tense memakai kata kerja dasar "play".', subject: 'Bahasa Inggris', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'mc-bing-12', question: 'Choose the correct past tense: "Yesterday, Rani ___ a new bicycle."', options: ['buy', 'buys', 'bought', 'buying'], correctIndex: 2, explanation: 'Penanda waktu "yesterday" memakai Verb 2 dari buy, yaitu bought.', subject: 'Bahasa Inggris', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-bing-13', question: 'Mount Everest is the ___ mountain in the world.', options: ['high', 'higher', 'highest', 'most high'], correctIndex: 2, explanation: 'Superlative untuk kata sifat satu suku kata "high" adalah "highest".', subject: 'Bahasa Inggris', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-bing-14', question: 'The letter ___ by the secretary before the meeting started.', options: ['has sent', 'had been sent', 'is sending', 'will send'], correctIndex: 1, explanation: 'Past Perfect Passive (had been + V3) dipakai untuk aksi yang selesai sebelum peristiwa lampau lain.', subject: 'Bahasa Inggris', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'mc-bing-15', question: 'What is the closest meaning of the word "resilient"?', options: ['Fragile', 'Adaptable and strong', 'Careless', 'Temporary'], correctIndex: 1, explanation: 'Resilient berarti tangguh dan cepat bangkit kembali menghadapi kesulitan.', subject: 'Bahasa Inggris', grade: 'SMA', difficulty: 'Sulit' },
    // IPS & Sejarah
    { id: 'mc-ips-10', question: 'Ibukota Provinsi Jawa Barat adalah...', options: ['Semarang', 'Bandung', 'Surabaya', 'Serang'], correctIndex: 1, explanation: 'Bandung adalah ibukota Provinsi Jawa Barat.', subject: 'IPS & Sejarah', grade: 'SD', difficulty: 'Mudah' },
    { id: 'mc-ips-11', question: 'Kerajaan Hindu tertua di Indonesia yang terletak di Kalimantan Timur adalah...', options: ['Majapahit', 'Tarumanegara', 'Kutai', 'Sriwijaya'], correctIndex: 2, explanation: 'Kerajaan Kutai di tepi Sungai Mahakam dikenal dari tujuh prasasti yupa.', subject: 'IPS & Sejarah', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'mc-ips-12', question: 'Organisasi pergerakan nasional pertama yang berdiri pada 20 Mei 1908 adalah...', options: ['Sarekat Islam', 'Budi Utomo', 'Indische Partij', 'Perhimpunan Indonesia'], correctIndex: 1, explanation: 'Berdirinya Budi Utomo diperingati sebagai Hari Kebangkitan Nasional.', subject: 'IPS & Sejarah', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-ips-13', question: 'Skala peta 1 : 200.000 berarti jarak 3 cm pada peta sama dengan jarak sebenarnya...', options: ['0,6 km', '6 km', '60 km', '600 km'], correctIndex: 1, explanation: '3 × 200.000 cm = 600.000 cm = 6 km.', subject: 'IPS & Sejarah', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-ips-14', question: 'Konferensi Asia-Afrika tahun 1955 diselenggarakan di kota...', options: ['Jakarta', 'Bandung', 'Yogyakarta', 'Bogor'], correctIndex: 1, explanation: 'KAA 1955 di Bandung melahirkan Dasasila Bandung sebagai semangat negara berkembang.', subject: 'IPS & Sejarah', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'mc-ips-15', question: 'Kebijakan Bank Sentral menaikkan suku bunga acuan untuk meredam inflasi disebut kebijakan...', options: ['Fiskal ekspansif', 'Moneter kontraktif', 'Subsidi langsung', 'Devaluasi'], correctIndex: 1, explanation: 'Menaikkan suku bunga mengurangi jumlah uang beredar sehingga termasuk kebijakan moneter kontraktif.', subject: 'IPS & Sejarah', grade: 'SMA', difficulty: 'Sulit' },
    // PPKn
    { id: 'mc-ppkn-10', question: 'Sila kedua Pancasila dilambangkan dengan gambar...', options: ['Bintang', 'Rantai emas', 'Pohon beringin', 'Kepala banteng'], correctIndex: 1, explanation: 'Rantai emas melambangkan hubungan kemanusiaan yang adil dan beradab.', subject: 'PPKn', grade: 'SD', difficulty: 'Mudah' },
    { id: 'mc-ppkn-11', question: 'Contoh perilaku yang mencerminkan sila kelima Pancasila adalah...', options: ['Menghormati ibadah teman', 'Bersikap adil dan gemar menabung', 'Memaksakan kehendak', 'Berbicara kasar saat diskusi'], correctIndex: 1, explanation: 'Keadilan sosial mendorong sikap adil, hemat, dan menghargai hak orang lain.', subject: 'PPKn', grade: 'SD / SMP', difficulty: 'Mudah' },
    { id: 'mc-ppkn-12', question: 'Lembaga negara yang memegang kekuasaan legislatif di tingkat pusat meliputi DPR dan...', options: ['MA', 'DPD', 'BPK', 'MK'], correctIndex: 1, explanation: 'Fungsi legislatif dan perwakilan daerah dilaksanakan bersama oleh DPR dan DPD (dalam MPR).', subject: 'PPKn', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-ppkn-13', question: 'Sikap menghargai keberagaman budaya, suku, dan agama di sekolah disebut...', options: ['Etnosentrisme', 'Toleransi', 'Individualisme', 'Eksklusivisme'], correctIndex: 1, explanation: 'Toleransi menumbuhkan kerukunan dan persatuan dalam bingkai Bhinneka Tunggal Ika.', subject: 'PPKn', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'mc-ppkn-14', question: 'Asas kewarganegaraan yang menentukan kewarganegaraan seseorang berdasarkan tempat kelahiran disebut...', options: ['Ius sanguinis', 'Ius soli', 'Bipatride', 'Apatride'], correctIndex: 1, explanation: 'Ius soli berdasarkan tempat lahir, sedangkan ius sanguinis berdasarkan keturunan darah.', subject: 'PPKn', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'mc-ppkn-15', question: 'Lembaga negara yang berwenang memutus sengketa kewenangan antarlembaga negara menurut UUD 1945 adalah...', options: ['Komisi Yudisial', 'Mahkamah Konstitusi', 'Ombudsman', 'KPK'], correctIndex: 1, explanation: 'Pasal 24C UUD 1945 menegaskan MK memutus sengketa kewenangan lembaga negara.', subject: 'PPKn', grade: 'SMA', difficulty: 'Sulit' },
  ],

  matchPairs: [
    // IPA
    { id: 'mp-ipa-1', prompt: 'Gas hasil fotosintesis', match: 'Oksigen (O₂)', subject: 'IPA' },
    { id: 'mp-ipa-2', prompt: 'Alat pengukur suhu', match: 'Termometer', subject: 'IPA' },
    { id: 'mp-ipa-3', prompt: 'Planet terdekat Matahari', match: 'Merkurius', subject: 'IPA' },
    { id: 'mp-ipa-4', prompt: 'Satuan gaya (SI)', match: 'Newton', subject: 'IPA' },
    { id: 'mp-ipa-5', prompt: 'Zat hijau daun', match: 'Klorofil', subject: 'IPA' },
    { id: 'mp-ipa-6', prompt: 'Organ pemompa darah', match: 'Jantung', subject: 'IPA' },
    // Matematika
    { id: 'mp-mat-1', prompt: 'Rumus luas persegi', match: 'sisi × sisi', subject: 'Matematika' },
    { id: 'mp-mat-2', prompt: 'Hasil dari 15²', match: '225', subject: 'Matematika' },
    { id: 'mp-mat-3', prompt: 'Akar kuadrat dari 144', match: '12', subject: 'Matematika' },
    { id: 'mp-mat-4', prompt: 'Sudut siku-siku', match: '90°', subject: 'Matematika' },
    { id: 'mp-mat-5', prompt: 'Keliling lingkaran', match: '2 × π × r', subject: 'Matematika' },
    { id: 'mp-mat-6', prompt: 'Hasil 25% dari 200', match: '50', subject: 'Matematika' },
    // Bahasa Indonesia
    { id: 'mp-bin-1', prompt: 'Sinonim kata "rajin"', match: 'Giat', subject: 'Bahasa Indonesia' },
    { id: 'mp-bin-2', prompt: 'Bentuk baku "ijin"', match: 'Izin', subject: 'Bahasa Indonesia' },
    { id: 'mp-bin-3', prompt: 'Antonim "dermawan"', match: 'Kikir', subject: 'Bahasa Indonesia' },
    { id: 'mp-bin-4', prompt: 'Bentuk baku "apotik"', match: 'Apotek', subject: 'Bahasa Indonesia' },
    // Bahasa Inggris
    { id: 'mp-ing-1', prompt: 'Bookstore', match: 'Toko buku', subject: 'Bahasa Inggris' },
    { id: 'mp-ing-2', prompt: 'Verb-2 dari "eat"', match: 'Ate', subject: 'Bahasa Inggris' },
    { id: 'mp-ing-3', prompt: 'Brave', match: 'Berani', subject: 'Bahasa Inggris' },
    { id: 'mp-ing-4', prompt: 'Tomorrow', match: 'Besok', subject: 'Bahasa Inggris' },
    // IPS & Sejarah
    { id: 'mp-ips-1', prompt: 'Ibu kota Jawa Barat', match: 'Bandung', subject: 'IPS & Sejarah' },
    { id: 'mp-ips-2', prompt: 'Hari Pendidikan Nasional', match: '2 Mei', subject: 'IPS & Sejarah' },
    { id: 'mp-ips-3', prompt: 'Candi Buddha terbesar', match: 'Borobudur', subject: 'IPS & Sejarah' },
    { id: 'mp-ips-4', prompt: 'Mata uang Indonesia', match: 'Rupiah', subject: 'IPS & Sejarah' },
    // PPKn
    { id: 'mp-ppkn-1', prompt: 'Simbol sila ke-1', match: 'Bintang', subject: 'PPKn' },
    { id: 'mp-ppkn-2', prompt: 'Simbol sila ke-3', match: 'Pohon Beringin', subject: 'PPKn' },
    { id: 'mp-ppkn-3', prompt: 'Simbol sila ke-5', match: 'Padi dan Kapas', subject: 'PPKn' },
    { id: 'mp-ppkn-4', prompt: 'Dasar negara RI', match: 'Pancasila', subject: 'PPKn' },
  ],

  sortDecks: [
    {
      id: 'sd-ipa-1',
      title: 'Kelompokkan Hewan Berdasarkan Jenis Makanannya',
      subject: 'IPA',
      categories: ['Herbivora (Tumbuhan)', 'Karnivora (Daging)', 'Omnivora (Segala)'],
      items: [
        { id: 'si-1', label: 'Sapi', emoji: '🐄', categoryIndex: 0 },
        { id: 'si-2', label: 'Harimau', emoji: '🐯', categoryIndex: 1 },
        { id: 'si-3', label: 'Ayam', emoji: '🐔', categoryIndex: 2 },
        { id: 'si-4', label: 'Kelinci', emoji: '🐇', categoryIndex: 0 },
        { id: 'si-5', label: 'Elang', emoji: '🦅', categoryIndex: 1 },
        { id: 'si-6', label: 'Beruang', emoji: '🐻', categoryIndex: 2 },
        { id: 'si-7', label: 'Jerapah', emoji: '🦒', categoryIndex: 0 },
        { id: 'si-8', label: 'Buaya', emoji: '🐊', categoryIndex: 1 },
        { id: 'si-9', label: 'Tikus', emoji: '🐭', categoryIndex: 2 },
      ],
    },
    {
      id: 'sd-ipa-2',
      title: 'Kelompokkan Benda Berdasarkan Wujudnya',
      subject: 'IPA',
      categories: ['Benda Padat', 'Benda Cair', 'Benda Gas'],
      items: [
        { id: 'si-10', label: 'Buku Tulis', emoji: '📘', categoryIndex: 0 },
        { id: 'si-11', label: 'Air Mineral', emoji: '💧', categoryIndex: 1 },
        { id: 'si-12', label: 'Uap Air', emoji: '💨', categoryIndex: 2 },
        { id: 'si-13', label: 'Pensil Kayu', emoji: '✏️', categoryIndex: 0 },
        { id: 'si-14', label: 'Minyak Goreng', emoji: '🫗', categoryIndex: 1 },
        { id: 'si-15', label: 'Oksigen', emoji: '🫧', categoryIndex: 2 },
        { id: 'si-16', label: 'Batu Kerikil', emoji: '🪨', categoryIndex: 0 },
        { id: 'si-17', label: 'Sirup Jeruk', emoji: '🧃', categoryIndex: 1 },
        { id: 'si-18', label: 'Asap Pabrik', emoji: '🌫️', categoryIndex: 2 },
      ],
    },
    {
      id: 'sd-ing-1',
      title: 'Kelompokkan Kata Bahasa Inggris (Word Classes)',
      subject: 'Bahasa Inggris',
      categories: ['Noun (Kata Benda)', 'Verb (Kata Kerja)', 'Adjective (Kata Sifat)'],
      items: [
        { id: 'si-ing-1', label: 'Teacher', emoji: '👩‍🏫', categoryIndex: 0 },
        { id: 'si-ing-2', label: 'Run', emoji: '🏃', categoryIndex: 1 },
        { id: 'si-ing-3', label: 'Happy', emoji: '😄', categoryIndex: 2 },
        { id: 'si-ing-4', label: 'School', emoji: '🏫', categoryIndex: 0 },
        { id: 'si-ing-5', label: 'Write', emoji: '✍️', categoryIndex: 1 },
        { id: 'si-ing-6', label: 'Tall', emoji: '📏', categoryIndex: 2 },
        { id: 'si-ing-7', label: 'Bicycle', emoji: '🚲', categoryIndex: 0 },
        { id: 'si-ing-8', label: 'Read', emoji: '📖', categoryIndex: 1 },
        { id: 'si-ing-9', label: 'Smart', emoji: '💡', categoryIndex: 2 },
      ],
    },
    {
      id: 'sd-mat-1',
      title: 'Kelompokkan Bilangan (Genap, Ganjil, Prima)',
      subject: 'Matematika',
      categories: ['Genap (>2)', 'Ganjil Komposit', 'Bilangan Prima'],
      items: [
        { id: 'si-mat-1', label: '4', emoji: '4️⃣', categoryIndex: 0 },
        { id: 'si-mat-2', label: '9', emoji: '9️⃣', categoryIndex: 1 },
        { id: 'si-mat-3', label: '7', emoji: '7️⃣', categoryIndex: 2 },
        { id: 'si-mat-4', label: '12', emoji: '🔢', categoryIndex: 0 },
        { id: 'si-mat-5', label: '15', emoji: '🔟', categoryIndex: 1 },
        { id: 'si-mat-6', label: '11', emoji: '✨', categoryIndex: 2 },
        { id: 'si-mat-7', label: '20', emoji: '🎯', categoryIndex: 0 },
        { id: 'si-mat-8', label: '21', emoji: '🎲', categoryIndex: 1 },
        { id: 'si-mat-9', label: '13', emoji: '⭐', categoryIndex: 2 },
      ],
    },
  ],

  wordScramble: [
    { id: 'ws-1', word: 'KLOROFIL', clue: 'Zat hijau daun pada tumbuhan', emoji: '🌿', subject: 'IPA' },
    { id: 'ws-2', word: 'GRAVITASI', clue: 'Gaya tarik Bumi terhadap benda', emoji: '🍎', subject: 'IPA' },
    { id: 'ws-3', word: 'PERISKOP', clue: 'Alat pengintai pada kapal selam', emoji: '🔭', subject: 'IPA' },
    { id: 'ws-4', word: 'TERMOMETER', clue: 'Alat untuk mengukur suhu benda', emoji: '🌡️', subject: 'IPA' },
    { id: 'ws-5', word: 'SEGITIGA', clue: 'Bangun datar dengan tiga sisi', emoji: '📐', subject: 'Matematika' },
    { id: 'ws-6', word: 'DIAMETER', clue: 'Garis tengah yang membelah lingkaran', emoji: '⭕', subject: 'Matematika' },
    { id: 'ws-7', word: 'PERKALIAN', clue: 'Penjumlahan berulang dalam aritmetika', emoji: '✖️', subject: 'Matematika' },
    { id: 'ws-8', word: 'SINONIM', clue: 'Kata-kata yang memiliki makna sama', emoji: '📝', subject: 'Bahasa Indonesia' },
    { id: 'ws-9', word: 'ANTONIM', clue: 'Kata yang berlawanan artinya', emoji: '🔄', subject: 'Bahasa Indonesia' },
    { id: 'ws-10', word: 'LIBRARY', clue: 'Tempat meminjam buku (Bahasa Inggris)', emoji: '📚', subject: 'Bahasa Inggris' },
    { id: 'ws-11', word: 'ELEPHANT', clue: 'Hewan darat berbelalai besar (Bahasa Inggris)', emoji: '🐘', subject: 'Bahasa Inggris' },
    { id: 'ws-12', word: 'BOROBUDUR', clue: 'Candi megah di Magelang, Jawa Tengah', emoji: '🛕', subject: 'IPS & Sejarah' },
    { id: 'ws-13', word: 'KOMPAS', clue: 'Alat penunjuk arah mata angin', emoji: '🧭', subject: 'IPS & Sejarah' },
    { id: 'ws-14', word: 'PANCASILA', clue: 'Dasar negara Republik Indonesia', emoji: '🇮🇩', subject: 'PPKn' },
    { id: 'ws-15', word: 'MUSYAWARAH', clue: 'Berdiskusi bersama untuk mencapai mufakat', emoji: '🤝', subject: 'PPKn' },
    // Ekspansi Kata Berjenjang Semua Mapel
    { id: 'ws-16', word: 'HIPOTENUSA', clue: 'Sisi miring terpanjang pada segitiga siku-siku', emoji: '📐', subject: 'Matematika', grade: 'SMP / SMA', difficulty: 'Sulit' },
    { id: 'ws-17', word: 'ALJABAR', clue: 'Cabang matematika yang menggunakan variabel huruf', emoji: '🧮', subject: 'Matematika', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'ws-18', word: 'FOTOSINTESIS', clue: 'Proses tumbuhan membuat makanan dengan cahaya', emoji: '🌿', subject: 'IPA', grade: 'SD / SMP', difficulty: 'Sedang' },
    { id: 'ws-19', word: 'KROMOSOM', clue: 'Struktur pembawa informasi genetik dalam sel', emoji: '🧬', subject: 'IPA', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'ws-20', word: 'HIPERBOLA', clue: 'Majas yang melebih-lebihkan kenyataan', emoji: '🗣️', subject: 'Bahasa Indonesia', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'ws-21', word: 'KOHERENSI', clue: 'Kepaduan makna antar kalimat dalam paragraf', emoji: '📖', subject: 'Bahasa Indonesia', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'ws-22', word: 'ADVENTURE', clue: 'Petualangan seru dalam bahasa Inggris', emoji: '🧭', subject: 'Bahasa Inggris', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'ws-23', word: 'RESILIENT', clue: 'Tangguh dan cepat bangkit dalam bahasa Inggris', emoji: '💪', subject: 'Bahasa Inggris', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'ws-24', word: 'PROKLAMASI', clue: 'Pengumuman kemerdekaan Indonesia 17 Agustus 1945', emoji: '📜', subject: 'IPS & Sejarah', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'ws-25', word: 'INFLASI', clue: 'Kenaikan harga barang secara umum dalam ekonomi', emoji: '📈', subject: 'IPS & Sejarah', grade: 'SMA', difficulty: 'Sulit' },
    { id: 'ws-26', word: 'TOLERANSI', clue: 'Sikap saling menghargai perbedaan', emoji: '🕊️', subject: 'PPKn', grade: 'SMP', difficulty: 'Sedang' },
    { id: 'ws-27', word: 'KONSTITUSI', clue: 'Hukum dasar tertinggi dalam suatu negara', emoji: '⚖️', subject: 'PPKn', grade: 'SMA', difficulty: 'Sulit' },
  ],

  traceItems: [
    { id: 'tr-1', char: 'A', label: 'Huruf A Besar', hint: 'Tarik garis miring kiri, miring kanan, lalu garis tengah.' },
    { id: 'tr-2', char: 'B', label: 'Huruf B Besar', hint: 'Buat garis tegak dari atas ke bawah, lalu dua lengkungan ke kanan.' },
    { id: 'tr-3', char: 'C', label: 'Huruf C Besar', hint: 'Buat lengkungan terbuka ke arah kanan dalam satu tarikan.' },
    { id: 'tr-4', char: '3', label: 'Angka 3', hint: 'Buat dua lengkungan menyambung menghadap ke kiri.' },
    { id: 'tr-5', char: '5', label: 'Angka 5', hint: 'Garis datar ke kiri, turun sedikit, lalu buat perut lengkung.' },
    { id: 'tr-6', char: '7', label: 'Angka 7', hint: 'Garis datar ke kanan, lalu garis miring turun ke kiri bawah.' },
    { id: 'tr-7', char: '8', label: 'Angka 8', hint: 'Buat bentuk lekukan menyilang seperti huruf S yang tertutup.' },
    { id: 'tr-8', char: 'M', label: 'Huruf M Besar', hint: 'Naik, turun ke tengah, naik lagi, lalu turun ke bawah.' },
  ],
};

export const DEFAULT_STUDENTS: string[] = [
  'Alya',
  'Bagas',
  'Citra',
  'Dimas',
  'Eka',
  'Fajar',
  'Gita',
  'Hendra',
];

export function filterBySubject<T extends { subject: string }>(
  items: T[],
  subject: SubjectFilter,
  minRequired = 4
): T[] {
  if (subject === 'Semua Mapel') return items;
  const matched = items.filter(
    (item) => item.subject.toLowerCase() === subject.toLowerCase()
  );
  if (matched.length >= minRequired) return matched;
  if (matched.length > 0) {
    const rest = items.filter((item) => item.subject.toLowerCase() !== subject.toLowerCase());
    return [...matched, ...rest];
  }
  return items;
}

export function matchesGrade(itemGrade: string | undefined, selected: GradeFilter): boolean {
  if (selected === 'Semua Jenjang') return true;
  if (!itemGrade) return true;
  return itemGrade.toUpperCase().includes(selected.toUpperCase());
}

export function filterBySubjectAndGrade<T extends { subject: string; grade?: string }>(
  items: T[],
  subject: SubjectFilter,
  grade: GradeFilter,
  minRequired = 4
): T[] {
  const byBoth = items.filter((item) => {
    const okSubj = subject === 'Semua Mapel' || item.subject.toLowerCase() === subject.toLowerCase();
    const okGrade = matchesGrade(item.grade, grade);
    return okSubj && okGrade;
  });

  if (byBoth.length >= minRequired) return byBoth;

  const bySubj = items.filter(
    (item) => subject === 'Semua Mapel' || item.subject.toLowerCase() === subject.toLowerCase()
  );
  const byGrade = items.filter((item) => matchesGrade(item.grade, grade));

  const seenIds = new Set<string>();
  const combined: T[] = [];
  const pushUnique = (list: T[]) => {
    for (const it of list) {
      const key = (it as { id?: string }).id ?? JSON.stringify(it);
      if (!seenIds.has(key)) {
        seenIds.add(key);
        combined.push(it);
      }
    }
  };

  pushUnique(byBoth);
  if (combined.length < minRequired) pushUnique(bySubj);
  if (combined.length < minRequired) pushUnique(byGrade);
  if (combined.length < minRequired) pushUnique(items);
  return combined;
}

export function inferDifficulty(item: { grade?: string; difficulty?: DifficultyLevel }): DifficultyLevel {
  if (item.difficulty) return item.difficulty;
  const g = (item.grade || '').toUpperCase();
  if (g.includes('SMA') && !g.includes('SD')) return 'Sulit';
  if (g.includes('SMP') && !g.includes('SD')) return 'Sedang';
  return 'Mudah';
}

function difficultyRank(diff: DifficultyLevel): number {
  if (diff === 'Mudah') return 0;
  if (diff === 'Sedang') return 1;
  return 2;
}

function shuffleLocal<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildProgressiveDeck<T extends { id: string; grade?: string; difficulty?: DifficultyLevel }>(
  items: T[],
  seenIds: Set<string>,
  targetCount: number
): T[] {
  const unseen = items.filter((it) => !seenIds.has(it.id));
  const seen = items.filter((it) => seenIds.has(it.id));

  // Prioritize unseen fresh questions first; top up with seen only if not enough unseen
  const pool: T[] = [];
  const takeFrom = (list: T[]) => {
    const shuffled = shuffleLocal(list);
    for (const item of shuffled) {
      if (pool.length >= targetCount) break;
      pool.push(item);
    }
  };

  takeFrom(unseen);
  if (pool.length < targetCount) {
    takeFrom(seen);
  }

  // Sort progressively from Mudah -> Sedang -> Sulit so level gets harder over time
  return pool.sort((a, b) => difficultyRank(inferDifficulty(a)) - difficultyRank(inferDifficulty(b)));
}

export function getLevelForIndex(index: number, total: number): {
  level: 1 | 2 | 3;
  label: DifficultyLevel;
  seconds: number;
  basePoints: number;
} {
  const safeTotal = Math.max(1, total);
  const ratio = index / safeTotal;
  if (ratio < 0.34) {
    return { level: 1, label: 'Mudah', seconds: 15, basePoints: 10 };
  }
  if (ratio < 0.72) {
    return { level: 2, label: 'Sedang', seconds: 12, basePoints: 15 };
  }
  return { level: 3, label: 'Sulit', seconds: 9, basePoints: 20 };
}
