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
