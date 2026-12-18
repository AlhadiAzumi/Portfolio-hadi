import { NextRequest, NextResponse } from "next/server"
import { loadHistory, appendMessages } from "./history"

interface HistoryEntry {
  role: "user" | "assistant"
  content: string
}

type Lang = "en" | "id" | "ms"

const MS_MARKERS = ["macam mana", "projek", "nak ", "khabar", "sila", "cuba", "awak", "kawan", "guna ", "malaysia", "tolong"]
const ID_MARKERS = ["saya ", "kamu ", "gimana", "ngapain", "proyek", "kuliah", "dari mana", "asal mana", "makasih", "bisa ", "boleh ", "halo", "hai", "nggak", "gak "]

function detectLanguage(input: string): Lang {
  const n = input.toLowerCase()
  const hasMs = MS_MARKERS.some(marker => n.includes(marker))
  const hasId = ID_MARKERS.some(marker => n.includes(marker))
  if (hasMs && !hasId) return "ms"
  if (hasId) return "id"
  if (hasMs) return "ms"
  return "en"
}

const localizedGroups: { keywords: string[]; en: string[]; id: string[]; ms: string[] }[] = [
  {
    keywords: ["hi", "hello", "hey", "halo", "hai", "pagi", "siang", "sore", "malam", "apa khabar"],
    en: [
      "Hi! I'm Hadi Assistant. Ask me anything about Alhadi's portfolio, experience, or projects.",
      "Hello! I'm Hadi Assistant — happy to answer questions about Alhadi's work and background."
    ],
    id: [
      "Halo! Saya Hadi Assistant. Tanya saja soal portofolio, pengalaman, atau proyek Alhadi.",
      "Hai! Saya Hadi Assistant — siap menjawab pertanyaan tentang karya dan latar belakang Alhadi."
    ],
    ms: [
      "Hai! Saya Hadi Assistant. Tanya apa sahaja tentang portofolio, pengalaman, atau projek Alhadi.",
      "Helo! Saya Hadi Assistant — sedia menjawab soalan tentang karya dan latar belakang Alhadi."
    ]
  },
  {
    keywords: ["where from", "where are you from", "hometown", "asal", "dari mana", "come from", "born", "origin", "langsa"],
    en: [
      "Alhadi is from Langsa, Aceh, Indonesia. He currently studies Informatics Engineering at Politeknik Negeri Lhokseumawe (PNL).",
      "He's originally from Langsa, Aceh, and now studies at PNL in Lhokseumawe."
    ],
    id: [
      "Alhadi berasal dari Langsa, Aceh. Saat ini dia kuliah Teknik Informatika di Politeknik Negeri Lhokseumawe (PNL).",
      "Asalnya dari Langsa, Aceh, dan sekarang studi di PNL, Lhokseumawe."
    ],
    ms: [
      "Alhadi berasal dari Langsa, Aceh, Indonesia. Dia kini belajar Kejuruteraan Sistem Maklumat di Politeknik Negeri Lhokseumawe (PNL).",
      "Dia asal dari Langsa, Aceh, dan sekarang belajar di PNL, Lhokseumawe."
    ]
  },
  {
    keywords: ["birthday", "tanggal lahir", "umur", "usia", "age", "personal", "private", "pribadi", "keluarga", "family", "girlfriend", "boyfriend", "pacar", "alamat rumah", "address"],
    en: [
      "That's personal information, so I can't share it here. Feel free to ask Alhadi directly via email alhadiazumifw@gmail.com or Instagram @alhdzm.",
      "Privacy first, so personal details aren't shared through this chat. You can reach Alhadi through the contact details on this page."
    ],
    id: [
      "Itu data pribadi, jadi belum bisa saya bagikan di sini. Silakan tanya langsung ke Alhadi lewat email alhadiazumifw@gmail.com atau Instagram @alhdzm.",
      "Privasi dulu, jadi detail pribadi tidak dibagikan lewat chat ini. Kamu bisa menghubungi Alhadi lewat kontak yang ada di halaman ini."
    ],
    ms: [
      "Itu maklumat peribadi, jadi saya tak boleh kongsikan di sini. Boleh tanya Alhadi terus melalui email alhadiazumifw@gmail.com atau Instagram @alhdzm.",
      "Privasi diutamakan, jadi butiran peribadi tidak dikongsi melalui chat ini. Awak boleh hubungi Alhadi melalui butiran kontak di halaman ini."
    ]
  },
  {
    keywords: ["project", "projects", "proyek", "projek", "portfolio", "porto", "kerja", "built", "build", "aplikasi"],
    en: [
      "Alhadi's portfolio features five projects: Sakunode (WhatsApp-powered personal finance tracker), Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, and Cyber Tasker.",
      "There are five projects — Sakunode with WhatsApp Cloud API webhooks, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym for anonymous messages, and Cyber Tasker for managing tasks."
    ],
    id: [
      "Di portofolio Alhadi ada lima proyek: Sakunode (pencatat keuangan lewat WhatsApp), Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, dan Cyber Tasker.",
      "Ada lima proyek — Sakunode dengan webhook WhatsApp Cloud API, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym untuk pesan anonim, dan Cyber Tasker untuk mengatur tugas."
    ],
    ms: [
      "Portofolio Alhadi ada lima projek: Sakunode (penjejak kewangan melalui WhatsApp), Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, dan Cyber Tasker.",
      "Ada lima projek — Sakunode dengan webhook WhatsApp Cloud API, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym untuk mesej anonim, dan Cyber Tasker untuk mengurus tugas."
    ]
  },
  {
    keywords: ["contact", "email", "whatsapp", "kontak", "hubungi", "instagram", "reach", "hire", "collaborate", "kerja sama"],
    en: [
      "You can reach Alhadi via email alhadiazumifw@gmail.com or Instagram @alhdzm. His WhatsApp is 085167811568 if you need it.",
      "For anything work-related, email alhadiazumifw@gmail.com or Instagram @alhdzm is the fastest route."
    ],
    id: [
      "Kamu bisa menghubungi Alhadi lewat email alhadiazumifw@gmail.com atau Instagram @alhdzm. Nomor WhatsApp-nya 085167811568 kalau kamu perlu.",
      "Untuk urusan kerja, email alhadiazumifw@gmail.com atau Instagram @alhdzm adalah cara tercepat."
    ],
    ms: [
      "Awak boleh hubungi Alhadi melalui email alhadiazumifw@gmail.com atau Instagram @alhdzm. Nombor WhatsApp-nya 085167811568 jika perlu.",
      "Untuk hal berkaitan kerja, email alhadiazumifw@gmail.com atau Instagram @alhdzm adalah laluan terpantas."
    ]
  },
  {
    keywords: ["tech", "stack", "skill", "teknologi", "framework", "react", "next.js", "laravel", "database", "programming", "bahasa pemrograman"],
    en: [
      "His stack covers React, Next.js, Tailwind CSS, Node.js, Express, Go/Fiber, Laravel, TypeScript, plus MySQL, PostgreSQL, and MongoDB.",
      "He works across modern web tooling — React and Next.js on the frontend, Node/Express/Go/Laravel on the backend."
    ],
    id: [
      "Stack-nya mencakup React, Next.js, Tailwind CSS, Node.js, Express, Go/Fiber, Laravel, TypeScript, serta MySQL, PostgreSQL, dan MongoDB.",
      "Dia bekerja dengan tooling web modern — React dan Next.js di frontend, Node/Express/Go/Laravel di backend."
    ],
    ms: [
      "Stack-nya merangkumi React, Next.js, Tailwind CSS, Node.js, Express, Go/Fiber, Laravel, TypeScript, serta MySQL, PostgreSQL, dan MongoDB.",
      "Dia menggunakan peralatan web moden — React dan Next.js di frontend, Node/Express/Go/Laravel di backend."
    ]
  },
  {
    keywords: ["committee", "kepanitiaan", "panitia", "cyber day", "festival technology policy", "student sports week", "pekan olahraga", "pubdok", "sekretaris", "secretary"],
    en: [
      "In 2026, Alhadi served as Secretary of the Cyber Day organizing committee and as a PUBDOK member for Festival Technology Policy and PNL Student Sports Week. The FTP event took place September 18–20; the PNL Student Sports Week certificate does not specify an event date.",
      "His committee roles were Cyber Day Secretary, FTP PUBDOK member, and PNL Student Sports Week PUBDOK member.",
      "These are documented committee participation certificates, separate from his technical certifications."
    ],
    id: [
      "Pada 2026, Alhadi menjadi Sekretaris Pelaksana Cyber Day serta anggota PUBDOK Festival Technology Policy dan PNL Student Sports Week. FTP berlangsung pada 18–20 September; sertifikat Student Sports Week tidak mencantumkan tanggal acara.",
      "Peran kepanitiaannya adalah Sekretaris Pelaksana Cyber Day, anggota PUBDOK FTP, dan anggota PUBDOK PNL Student Sports Week.",
      "Ketiganya merupakan sertifikat partisipasi kepanitiaan, terpisah dari sertifikasi teknisnya."
    ],
    ms: [
      "Pada 2026, Alhadi menjadi Setiausaha Pelaksana Cyber Day serta ahli PUBDOK Festival Technology Policy dan PNL Student Sports Week. Acara FTP berlangsung pada 18–20 September; sijil Student Sports Week tidak menyatakan tarikh acara.",
      "Peranan jawatankuasanya ialah Setiausaha Pelaksana Cyber Day, ahli PUBDOK FTP, dan ahli PUBDOK PNL Student Sports Week.",
      "Ketiga-tiganya ialah sijil penyertaan jawatankuasa, berasingan daripada sijil teknikalnya."
    ]
  },
  {
    keywords: ["certification", "certifications", "certificate", "certificates", "sertifikat", "sertifikasi", "credential", "credentials", "btf", "c3sa", "mercor", "freecodecamp", "dicoding"],
    en: [
      "Alhadi's six technical certificates are BTF and C3SA (CyberWarFare Labs), Mastering Model Mechanics and Introduction to Agents (Mercor), Scientific Computing with Python (freeCodeCamp), and Learn Basic AI (Dicoding). He also has three separate committee participation certificates.",
      "His technical credentials cover cybersecurity, AI, and Python. He also holds participation certificates for Cyber Day, Festival Technology Policy, and PNL Student Sports Week.",
      "The portfolio lists six technical certifications, three committee participation certificates, and two awards."
    ],
    id: [
      "Enam sertifikasi teknis Alhadi adalah BTF dan C3SA (CyberWarFare Labs), Mastering Model Mechanics dan Introduction to Agents (Mercor), Scientific Computing with Python (freeCodeCamp), serta Learn Basic AI (Dicoding). Ia juga memiliki tiga sertifikat kepanitiaan terpisah.",
      "Sertifikasi teknisnya mencakup keamanan siber, AI, dan Python. Ia juga memiliki sertifikat partisipasi Cyber Day, Festival Technology Policy, dan PNL Student Sports Week.",
      "Portofolio mencantumkan enam sertifikasi teknis, tiga sertifikat kepanitiaan, dan dua penghargaan."
    ],
    ms: [
      "Enam sijil teknikal Alhadi ialah BTF dan C3SA (CyberWarFare Labs), Mastering Model Mechanics dan Introduction to Agents (Mercor), Scientific Computing with Python (freeCodeCamp), serta Learn Basic AI (Dicoding). Dia juga mempunyai tiga sijil penyertaan jawatankuasa.",
      "Sijil teknikalnya merangkumi keselamatan siber, AI, dan Python. Dia juga mempunyai sijil penyertaan Cyber Day, Festival Technology Policy, dan PNL Student Sports Week.",
      "Portofolio menyenaraikan enam sijil teknikal, tiga sijil jawatankuasa, dan dua anugerah."
    ]
  },
  {
    keywords: ["experience", "pengalaman", "riwayat", "organisasi", "organization", "ukm", "komit", "chairman", "ketua umum", "digihub", "networking", "cyber day", "festival technology policy", "student sports week", "pekan olahraga", "pubdok", "committee", "panitia", "sekretaris", "secretary", "osn", "juara", "achievement", "sertifikat", "sertifikasi", "certification", "dicoding", "btf", "c3sa", "mercor", "freecodecamp", "cyberwarfare", "cyber security", "blue team", "model mechanics", "python", "agents", "ipk", "gpa", "kuliah", "school", "education", "make it fest", "makeitfest", "hackathon", "sigap", "himatif"],
    en: [
      "Alhadi became Chairman of KOMIT PNL for 2026–2027 after serving as a Digihub Division Member from July to December 2026. He is also a Networking Division Member at UKM-POLICY PNL. His 2026 committee roles include Secretary for Cyber Day and PUBDOK member for Festival Technology Policy and PNL Student Sports Week.",
      "His campus experience includes KOMIT PNL leadership, the Digihub Division, and networking at UKM-POLICY PNL. He also has three committee participation certificates: Cyber Day Secretary and PUBDOK roles for Festival Technology Policy and PNL Student Sports Week.",
      "He won 2nd place in the MAKE IT FEST III Mini Hackathon with Team KOMIT PNL, building SIGAP, a CCTV-based computer vision fall-detection system. He is also KOMIT PNL's Chairman for 2026–2027."
    ],
    id: [
      "Alhadi menjadi Ketua Umum KOMIT PNL periode 2026–2027 setelah menjadi anggota Divisi Digihub pada Juli–Desember 2026. Ia juga anggota Divisi Networking UKM-POLICY PNL. Pada 2026, ia menjadi Sekretaris Pelaksana Cyber Day serta anggota PUBDOK Festival Technology Policy dan PNL Student Sports Week.",
      "Pengalaman organisasinya mencakup kepemimpinan di KOMIT PNL, Divisi Digihub, dan Divisi Networking UKM-POLICY PNL. Ia juga memiliki tiga sertifikat kepanitiaan: Sekretaris Pelaksana Cyber Day serta PUBDOK di Festival Technology Policy dan PNL Student Sports Week.",
      "Alhadi meraih juara 2 Mini Hackathon MAKE IT FEST III bersama Team KOMIT PNL lewat SIGAP, sistem deteksi jatuh berbasis CCTV dan computer vision. Ia juga menjabat Ketua Umum KOMIT PNL periode 2026–2027."
    ],
    ms: [
      "Alhadi menjadi Pengerusi KOMIT PNL bagi tempoh 2026–2027 selepas berkhidmat sebagai ahli Divisi Digihub dari Julai hingga Disember 2026. Dia juga ahli Divisi Networking UKM-POLICY PNL. Pada 2026, dia menjadi Setiausaha Pelaksana Cyber Day serta ahli PUBDOK untuk Festival Technology Policy dan PNL Student Sports Week.",
      "Pengalaman organisasinya merangkumi kepimpinan KOMIT PNL, Divisi Digihub, dan Divisi Networking UKM-POLICY PNL. Dia juga mempunyai tiga sijil penyertaan jawatankuasa: Setiausaha Cyber Day dan ahli PUBDOK untuk Festival Technology Policy serta PNL Student Sports Week.",
      "Alhadi meraih tempat kedua Mini Hackathon MAKE IT FEST III bersama Team KOMIT PNL melalui SIGAP, sistem pengesanan jatuh berasaskan CCTV dan computer vision. Dia juga Pengerusi KOMIT PNL bagi tempoh 2026–2027."
    ]
  },
  {
    keywords: ["favorite food", "favourite food", "makanan favorit", "makanan kesukaan", "mi ayam", "mie ayam", "food", "makanan", "suka makan"],
    en: [
      "Alhadi's favorite food is mi ayam (chicken noodles) — a classic Indonesian dish he really enjoys.",
      "Mi ayam is the one: Alhadi's favorite food is mi ayam, chicken noodles with a savory broth."
    ],
    id: [
      "Makanan favorit Alhadi adalah mi ayam! Kalau yang kamu maksud favorit lainnya, aku belum punya informasinya.",
      "Mi ayam adalah makanan favorit Alhadi. Untuk hal favorit lain, informasinya belum tersedia di sini."
    ],
    ms: [
      "Makanan kegemaran Alhadi ialah mi ayam! Kalau awak maksud kegemaran lain, saya belum ada maklumat tentang itu.",
      "Mi ayamalah jawapannya: makanan kegemaran Alhadi ialah mi ayam, mi ayam ayam dengan kuah berasa."
    ]
  },
  {
    keywords: ["friend", "teman", "kawan", "rahmat", "karim", "reza", "fadhlul", "classmate", "teman dekat", "sahabat"],
    en: [
      "His close friends and classmates are Rahmat, Karim, Reza, and Fadhlul.",
      "Alhadi is close with his classmates Rahmat, Karim, Reza, and Fadhlul — that's all the public info I have on them."
    ],
    id: [
      "Teman dekat sekaligus teman sekelas Alhadi adalah Rahmat, Karim, Reza, dan Fadhlul.",
      "Rahmat, Karim, Reza, dan Fadhlul adalah teman dekat Alhadi di kelas. Itu saja informasi publik soal mereka."
    ],
    ms: [
      "Kawan dekat dan rakan kelas Alhadi ialah Rahmat, Karim, Reza, dan Fadhlul.",
      "Alhadi dekat dengan rakan sekelasnya, Rahmat, Karim, Reza, dan Fadhlul — itulah sahaja maklumat awam tentang mereka."
    ]
  },
  {
    keywords: ["thanks", "thank you", "terima kasih", "makasih", "oke", "okay", "sip", "bye", "dadah", "sampai jumpa", "great", "keren", "mantap"],
    en: [
      "You're welcome! Thanks for visiting Alhadi's portfolio — have a great day!",
      "Glad to help! Feel free to come back anytime."
    ],
    id: [
      "Sama-sama! Terima kasih sudah melihat portofolio Alhadi — semoga harimu menyenangkan!",
      "Senang bisa membantu! Kapan saja boleh kembali lagi."
    ],
    ms: [
      "Sama-sama! Terima kasih sudah melawat portofolio Alhadi — semoga hari awak menyenangkan!",
      "Senang boleh bantu! Bila-bila masa boleh datang semula."
    ]
  }
]

function getFallbackReply(input: string, history: HistoryEntry[] = []) {
  const normalized = input.toLowerCase().trim()
  const lang = detectLanguage(input)

  const localizedMatch = localizedGroups.find(group =>
    group.keywords.some(keyword => normalized.includes(keyword))
  )

  if (localizedMatch) {
    const pool = localizedMatch[lang] ?? localizedMatch.en
    const recent = history
      .filter(message => message.role === "assistant")
      .slice(-3)
      .map(message => message.content)
    const available = pool.filter(reply => !recent.includes(reply))
    const choices = available.length > 0 ? available : pool
    return choices[Math.floor(Math.random() * choices.length)]
  }

  if (lang === "en") {
    return "Happy to chat about anything related to Alhadi's portfolio, skills, or projects. What would you like to know?"
  }

  if (lang === "ms") {
    return "Boleh kita bincang apa-apa tentang Alhadi. Nak tanya tentang projek, pengalaman, atau kemahirannya?"
  }

  const groups = [
    {
      keywords: ["oke", "okee", "okay", "okey", "sip", "terima kasih", "makasih", "thanks", "thank you", "dadah", "sampai jumpa", "bye", "cukup", "itu saja"],
      responses: [
        "Sama-sama! Terima kasih sudah melihat portofolio Alhadi. Semoga informasinya bermanfaat, sampai jumpa!",
        "Siap, makasih juga sudah mampir dan melihat web portofolio Alhadi. Semoga sukses dan sampai jumpa!",
        "Oke, terima kasih sudah berkunjung ke portofolio Alhadi. Senang bisa membantu, sampai jumpa lagi!"
      ]
    },
    {
      keywords: ["makanan favorit", "makanan kesukaan", "favorite food", "favourite food", "favorit", "kesukaan", "mi ayam", "mie ayam"],
      responses: [
        "Makanan favorit Alhadi adalah mi ayam! Kalau yang kamu maksud favorit lainnya, aku belum punya informasinya.",
        "Mi ayam adalah makanan favorit Alhadi. Untuk hal favorit lain, informasinya belum tersedia di sini.",
        "Kalau ditanya makanan favorit Alhadi, jawabannya mi ayam 😄",
        "mie ayam itu udah seperti istrinya Alhadi, jadi kalau ditanya makanan favorit, jawabannya mi ayam. Untuk hal lain, aku belum punya info lebih lanjut.",
      ]
    },
    {
      keywords: ["rahmat", "karim", "fadhlul", "reza", "teman dekat", "teman sekelas", "teman kelas", "sahabat"],
      responses: [
        "Rahmat, Karim, Reza, dan Fadhlul adalah teman sekelas sekaligus teman dekat Alhadi. Saya belum punya informasi lain tentang mereka, jadi tidak akan menebak-nebak.",
        "Teman dekat Alhadi di kelas adalah Rahmat, Karim, Reza, dan Fadhlul. Kalau ingin tahu hal lain tentang mereka, Alhadi yang paling tepat untuk ditanya langsung.",
        "Rahmat, Karim, Reza, dan Fadhlul merupakan teman kelas dan teman dekat Alhadi. Itu saja informasi yang tersedia tentang mereka saat ini.",
        "Alhadi punya teman dekat di kelas bernama Rahmat, Karim, Reza, dan Fadhlul. Untuk info lebih lanjut tentang mereka, sebaiknya tanyakan langsung ke Alhadi.",
        "mereka adalah teman sekelas sekaligus teman dekat Alhadi. Saya tidak akan menambahkan detail lain tentang mereka karena informasinya belum tersedia."
      ]
    },
    {
      keywords: ["whatsapp", "nomor wa", "wa alhadi", "nomor whatsapp"],
      responses: [
        "Nomor WhatsApp Alhadi adalah 085167811568. Untuk urusan profesional atau ingin tahu lebih lanjut tentang Alhadi, silakan hubungi lewat email alhadiazumifw@gmail.com atau Instagram @alhdzm.",
        "Kalau memang ingin menghubungi lewat WhatsApp, nomornya 085167811568. Untuk keperluan profesional, email alhadiazumifw@gmail.com atau Instagram @alhdzm lebih disarankan.",
        "WhatsApp Alhadi: 085167811568. Untuk pertanyaan profesional atau informasi lebih lanjut, kamu juga bisa menghubungi email alhadiazumifw@gmail.com atau Instagram @alhdzm."
      ]
    },
    {
      keywords: ["anak ke", "anak keberapa", "pacar", "hubungan", "status", "cewek", "cowo", "nikah", "pernikahan", "keluarga", "private", "pribadi", "umur", "usia", "alamat rumah", "nomor hp"],
      responses: [
        "Wah, untuk hal personal begitu kami belum bisa jawab di sini ya 😄 Coba tanya langsung ke Alhadi lewat email atau Instagram yang tertera. Kita bisa bahas portofolio dan teknologi dulu!",
        "Hehe, yang itu masuk area pribadi Alhadi, jadi biar beliau sendiri yang cerita ya. Kontaknya ada di halaman ini. Mau tanya soal proyek atau pengalaman? Saya siap bantu!",
        "Untuk menjaga privasi, detail personal tidak kami bagikan lewat chat ini. Silakan sapa Alhadi langsung melalui kontak yang tersedia, ya."
      ]
    },
    {
      keywords: ["belum berpengalaman", "kurang pengalaman", "pengalaman kerja", "masih mahasiswa", "masih kuliah", "baru mulai", "junior", "fresh graduate"],
      responses: [
        "Betul, Alhadi masih mahasiswa dan terus membangun pengalamannya lewat proyek serta kegiatan organisasi. Saya nggak akan menyebutnya senior; yang jelas ia aktif belajar dan membuat karya nyata.",
        "Pertanyaan yang wajar! Alhadi masih dalam tahap berkembang sebagai software engineer. Portfolio ini menunjukkan proyek yang pernah dibuat, bukan klaim pengalaman kerja bertahun-tahun.",
        "Kalau yang dimaksud pengalaman kerja formal, informasinya tidak dirinci di sini. Yang bisa saya pastikan: Alhadi kuliah Teknik Informatika, aktif berorganisasi, dan punya proyek Sakunode, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, serta Cyber Tasker.",
        "Iya, Alhadi masih mahasiswa. Justru proyek-proyeknya jadi ruang untuk menerapkan kemampuan sambil terus belajar. Untuk pengalaman profesional yang lebih spesifik, paling akurat tanyakan langsung ke Alhadi.",
        "Saya paham kekhawatirannya. Status mahasiswa bukan pengganti pengalaman, tapi Alhadi punya karya yang bisa dilihat dan dibahas langsung. Silakan cek Sakunode, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, dan Cyber Tasker di portfolio."
      ]
    },
    {
      keywords: ["cuma dua proyek", "hanya dua proyek", "sedikit proyek", "proyeknya sedikit", "kenapa cuma", "portfolio sedikit", "portofolio sedikit", "cuma empat proyek", "hanya empat proyek", "cuma lima proyek", "hanya lima proyek"],
      responses: [
        "Saat ini ada lima proyek: Sakunode, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, dan Cyber Tasker. Lebih baik menampilkan karya yang benar-benar ada daripada menambah proyek yang bukan milik Alhadi.",
        "Betul, portfolio ini fokus pada proyek yang ingin Alhadi tampilkan sekarang. Jumlahnya bisa bertambah seiring karya baru selesai, tapi saya nggak mau mengarang daftar proyek.",
        "Untuk saat ini ada lima, masing-masing dengan tujuan berbeda: pencatat keuangan via WhatsApp, lost & found multi-kampus, portal kelas, pesan anonim, dan manajemen tugas. Lumayan beragam, kan? 😄",
        "Kritik yang masuk akal. Portfolio memang masih bisa berkembang; saat ini yang terkonfirmasi ada Sakunode, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, dan Cyber Tasker.",
        "Iya, lima proyek yang tercantum sekarang. Kalau ingin menilai lebih jauh, kita bisa bahas fitur dan implementasi masing-masing, bukan sekadar menghitung jumlahnya."
      ]
    },
    {
      keywords: ["aman pseudonym", "keamanan pseudonym", "secure pseudonym", "pesan aman", "privasi pesan", "pesan dibaca orang", "dibaca publik", "publik pseudonym", "spam pseudonym"],
      responses: [
        "Perlu dicatat: README Pseudonym menyebut semua pesan dan balasan dapat dibaca publik. Jadi jangan kirim informasi rahasia atau sensitif lewat layanan itu.",
        "Pseudonym menyediakan pesan anonim, tetapi bukan berarti isi pesannya privat dari publik. Pesan dan balasan ditampilkan di halaman profil, jadi gunakan dengan bijak ya.",
        "Soal keamanan, repo mencatat output HTML di-escape dan query database memakai prepared statement. Namun pesan tetap dapat dilihat publik, jadi hindari membagikan data sensitif.",
        "README menyebut pembatasan anti-spam saat ini sederhana, maksimal 20 pesan per hari per target. Untuk penggunaan produksi, penguatan rate limit atau captcha masih disarankan.",
        "Anonim di sini menjelaskan cara pengunjung mengirim pesan tanpa login; jangan disamakan dengan jaminan kerahasiaan penuh. Pesan beserta balasan bisa dilihat publik."
      ]
    },
    {
      keywords: ["bisa semua", "ahli semua", "jago semua", "terlalu banyak teknologi", "kebanyakan stack", "benar-benar menguasai", "menguasai semuanya", "skill beneran"],
      responses: [
        "Daftar teknologi menunjukkan hal yang pernah dipelajari atau digunakan, bukan berarti semuanya dikuasai pada tingkat yang sama. Untuk kebutuhan tertentu, tanyakan langsung soal pengalaman yang paling relevan.",
        "Wajar kalau daftar stack yang panjang bikin penasaran. Saya tidak akan mengklaim Alhadi ahli semuanya; portfolio mencantumkan teknologi yang pernah ia eksplorasi.",
        "Teknologi di portfolio memberi gambaran area yang pernah disentuh Alhadi. Kedalaman tiap teknologi bisa berbeda dan sebaiknya dibahas spesifik sesuai proyekmu.",
        "Nggak harus jago semua kok. Penggunaan teknologi menyesuaikan kebutuhan proyek; daftar di website bukan klaim bahwa tiap tool dikuasai setara.",
        "Pertanyaan bagus. Untuk menilai kecocokan, sebutkan teknologi dan kebutuhanmu saat menghubungi Alhadi, lalu ia bisa menjelaskan pengalaman konkretnya."
      ]
    },
    {
      keywords: ["bagi waktu", "waktu kuliah", "sibuk kuliah", "available", "ketersediaan", "kapan bisa", "full time", "paruh waktu", "part time"],
      responses: [
        "Alhadi masih kuliah, jadi saya tidak bisa memastikan jadwal atau ketersediaannya. Kirim kebutuhan dan tenggat melalui kontak yang tersedia agar bisa dikonfirmasi langsung.",
        "Soal jadwal paling baik ditanyakan langsung ke Alhadi. Statusnya mahasiswa, jadi ketersediaan untuk proyek perlu disepakati sesuai kalender kuliah.",
        "Saya belum punya informasi jadwal kerja Alhadi. Coba hubungi lewat email atau Instagram, sertakan ruang lingkup dan waktu yang kamu butuhkan.",
        "Bisa dimengerti kalau jadwal penting. Chatbot ini tidak punya kalender Alhadi, jadi saya nggak mau menjanjikan slot yang belum tentu tersedia.",
        "Ketersediaan belum dicantumkan di portfolio. Hubungi Alhadi langsung dengan detail proyek supaya kalian bisa cocokkan jadwalnya."
      ]
    },
    {
      keywords: ["osn masih relevan", "osn bukan pengalaman", "juara osn doang", "olimpiade doang", "apa hubungannya osn", "prestasi lama"],
      responses: [
        "Benar, juara OSN bukan pengganti pengalaman membangun software. Prestasi itu menunjukkan pencapaian Informatika saat SMA, sedangkan kemampuan proyek bisa dinilai dari Sakunode, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, dan Cyber Tasker.",
        "OSN Informatika adalah pencapaian akademik Alhadi pada 2024, bukan klaim pengalaman kerja. Untuk melihat karya aplikasinya, cek lima proyek yang ada di portfolio.",
        "Setuju, lomba dan pengembangan produk itu hal berbeda. Juara 1 OSN tingkat Kota Langsa dicantumkan sebagai prestasi, sementara proyek-proyeknya menunjukkan sisi praktik.",
        "Prestasi OSN memberi konteks tentang minat dan kemampuan Informatika Alhadi sejak SMA, tapi bukan satu-satunya ukuran. Portfolio proyek tetap penting untuk dinilai.",
        "Pertanyaan yang fair. OSN adalah pencapaian kompetisi, bukan sertifikat otomatis untuk semua skill software engineering. Bukti proyeknya ada di Sakunode, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, dan Cyber Tasker."
      ]
    },
    {
      keywords: ["ipk kecil", "ipk 3.66", "ipk bagus", "nilai akademik", "nilai kuliah", "cumlaude", "ipk berapa"],
      responses: [
        "IPK yang tercantum di portfolio adalah 3.66. Saya tidak akan menambahkan predikat kelulusan karena informasi itu tidak disebutkan.",
        "Alhadi mencantumkan IPK 3.66. Untuk konteks seperti semester atau pembaruan nilai terbaru, sebaiknya konfirmasi langsung ke Alhadi.",
        "Di profil tertera IPK 3.66. Nilai akademik satu bagian saja dari profil; proyek dan pengalaman organisasi juga bisa kamu lihat di halaman lain.",
        "Angka IPK yang tersedia adalah 3.66. Soal apakah itu memenuhi kriteria tertentu, setiap perusahaan atau program punya penilaian masing-masing.",
        "Iya, portfolio mencantumkan IPK 3.66. Kalau yang kamu cari adalah predikat atau transkrip detail, itu tidak tersedia di informasi publik ini."
      ]
    },
    {
      keywords: ["kenapa php", "kenapa mysql", "php jadul", "php kuno", "pseudonym pakai php", "pseudonym pakai PostgreSQL", "stack pseudonym"],
      responses: [
        "Pseudonym menggunakan PHP dan PostgreSQL yang langsung terintegrasi ke Supabase. Saya belum punya catatan alasan pemilihan stack-nya, jadi tidak mau menebak; pilihan teknologi bisa dibahas langsung dengan Alhadi.",
        "Iya, stack Pseudonym berbeda dari stack frontend modern yang sering disebut. Repo-nya menggunakan PHP, PostgreSQL dengan PDO, JavaScript, CSS, dan Google OAuth.",
        "Bahasa atau framework tidak otomatis menentukan kualitas aplikasi. Untuk Pseudonym, yang bisa dipastikan dari repo adalah implementasi PHP/PostgreSQL dan fitur login Google.",
        "Pseudonym dibuat dengan PHP dan PostgreSQL. Apakah itu pilihan terbaik bergantung konteks kebutuhan, deployment, dan tujuan proyeknya.",
        "Kalau penasaran dengan alasan teknis di balik stack Pseudonym, itu pertanyaan bagus untuk Alhadi. Fakta repo yang tercantum: PHP, PostgreSQL, Google OAuth, JavaScript, dan CSS."
      ]
    },
    {
      keywords: ["berapa harga", "harga jasa", "tarif", "rate", "biaya proyek", "budget", "bayaran", "fee"],
      responses: [
        "Harga belum dicantumkan di portfolio, jadi saya tidak bisa memberikan angka. Kirim kebutuhan, fitur, dan perkiraan tenggat ke Alhadi untuk dibahas langsung.",
        "Untuk tarif, paling aman minta estimasi langsung dari Alhadi setelah ruang lingkup proyeknya jelas. Saya nggak mau asal sebut harga.",
        "Belum ada daftar harga publik. Coba hubungi Alhadi dengan gambaran proyek dan budget yang tersedia, lalu diskusikan kecocokannya.",
        "Biaya biasanya bergantung pada fitur dan ruang lingkup, tetapi saya belum tahu rate Alhadi. Kontak langsung adalah cara terbaik untuk mendapat penawaran akurat.",
        "Saya belum bisa memastikan harga atau fee. Kirim detail seperti tujuan, fitur utama, dan deadline melalui kontak yang tertera agar Alhadi dapat menilai kebutuhannya."
      ]
    },
    {
      keywords: ["penghargaan", "prestasi", "juara", "osn", "olimpiade", "lomba", "peraih", "make it fest", "makeitfest", "hackathon", "sigap", "himatif"],
      responses: [
        "Alhadi pernah meraih Juara 1 OSN bidang Informatika tingkat Kota Langsa untuk jenjang SMA/MA pada 2024. Keren, ya: problem solving-nya sudah terasah sejak sekolah!",
        "Salah satu pencapaian Alhadi adalah Juara 1 OSN Informatika tingkat Kota Langsa jenjang SMA/MA tahun 2024. Prestasi ini jadi bukti ketertarikannya pada informatika sudah lama tumbuh.",
        "Ada nih! Alhadi meraih juara pertama OSN Informatika tingkat Kota Langsa pada 2024, saat jenjang SMA/MA. Medali boleh nggak kelihatan di chat, tapi prestasinya tercatat 😄",
        "Prestasi yang tercatat: Juara 1 OSN Informatika tingkat Kota Langsa pada 2024. Itu menunjukkan kemampuan problem solving dan minat Alhadi di bidang informatika sejak SMA.",
        "Ada juga Juara 2 Mini Hackathon MAKE IT FEST III bersama Team KOMIT PNL. Mereka membuat SIGAP, sistem deteksi jatuh berbasis CCTV dan computer vision; acaranya diselenggarakan HIMATIF Universitas Samudra pada 3 November 2026.",
      ]
    },
    {
      keywords: ["sertifikat", "sertifikasi", "kepanitiaan", "panitia", "committee", "cyber day", "festival technology policy", "student sports week", "pekan olahraga", "pubdok", "sekretaris", "dicoding", "belajar dasar ai", "artificial intelligence", "btf", "c3sa", "mercor", "freecodecamp", "cyberwarfare", "cyber security", "blue team", "model mechanics", "python", "agents"],
      responses: [
        "Alhadi memiliki enam sertifikasi teknis: BTF, C3SA, Mastering Model Mechanics, Introduction to Agents, Scientific Computing with Python, dan Learn Basic AI. Ia juga memiliki tiga sertifikat kepanitiaan: Sekretaris Pelaksana Cyber Day serta PUBDOK di Festival Technology Policy dan PNL Student Sports Week.",
        "Di bidang keamanan siber, Alhadi punya BTF dan C3SA; di bidang AI, dua sertifikat dari Mercor dan Learn Basic AI; serta Scientific Computing with Python. Untuk kepanitiaan, ia menjadi Sekretaris Pelaksana Cyber Day dan anggota PUBDOK di Festival Technology Policy serta PNL Student Sports Week.",
        "Selain enam sertifikasi teknis, Alhadi memiliki tiga sertifikat partisipasi kepanitiaan: Cyber Day 2026, Festival Technology Policy, dan PNL Student Sports Week. Semuanya tercantum di bagian Certifications & Awards.",
        "Total ada enam sertifikasi teknis, tiga sertifikat kepanitiaan, dan dua penghargaan: Juara 1 OSN Informatika serta Juara 2 Mini Hackathon MAKE IT FEST III."
      ]
    },
    {
      keywords: ["mahasiswa", "kuliah di mana", "jurusan", "prodi", "informatika engineering", "informatics engineering", "pnl", "politeknik"],
      responses: [
        "Alhadi adalah mahasiswa Teknik Informatika di Politeknik Negeri Lhokseumawe (PNL). Saat ini ia juga aktif mengembangkan kemampuan di bidang software engineering dan teknologi.",
        "Sekarang Alhadi kuliah di Politeknik Negeri Lhokseumawe, jurusan Teknik Informatika. Jadi selain ngoding, masih ada tugas kuliah yang ikut antre juga 😄",
        "Alhadi menempuh studi Teknik Informatika di PNL. Di luar kuliah, ia aktif mengeksplorasi teknologi dan ikut kegiatan organisasi kampus."
      ]
    },
    {
      keywords: ["bahasa pemrograman", "programming language", "framework", "javascript", "typescript", "react", "next.js", "node.js", "golang", "go (golang)", "laravel", "database", "teknologi apa", "tech stack"],
      responses: [
        "Di portfolio-nya ada React, Next.js, Tailwind CSS, Node.js, Express.js, Go/Fiber, Laravel, TypeScript, serta database seperti MySQL, PostgreSQL, dan MongoDB. Stack yang dipakai menyesuaikan kebutuhan proyek.",
        "Alhadi mengeksplorasi banyak teknologi web: React dan Next.js di frontend; Node.js, Express, Go/Fiber, dan Laravel di backend; serta MySQL, PostgreSQL, dan MongoDB untuk database.",
        "Tech stack yang tercantum mencakup JavaScript/TypeScript, React, Next.js, Node.js, Go, Laravel, MySQL, PostgreSQL, MongoDB, dan beberapa tools seperti Docker, Git, serta Linux."
      ]
    },
    {
      keywords: ["pseudonym", "pesan anonim", "pesan anonymous", "anonymous message", "anonim"],
      responses: [
        "Pseudonym adalah aplikasi pesan rahasia ala Secreto/NGL. Siapa pun bisa mengirim pesan ke akun terdaftar tanpa daftar atau login; pemilik akun masuk dengan Google untuk menerima dan membalas. Pesan dan balasan bisa dibaca publik, tetapi hanya pemilik yang dapat membalas.",
        "Di Pseudonym, pemilik akun membagikan halaman profilnya, lalu pengunjung bisa mengirim pesan rahasia tanpa login. Pemilik masuk memakai Google untuk mengelola pesan dan membalas; pesan serta balasannya tampil publik.",
        "Pseudonym merupakan website pesan anonim yang dibuat Alhadi. Pengunjung dapat mengirim pesan tanpa akun, sedangkan penerima login dengan Google. Semua pesan dan balasan terlihat publik, dan hak membalas hanya dimiliki pemilik akun."
      ]
    },
    {
      keywords: ["campus lost", "lost and found", "lost & found", "lost found", "barang hilang", "hilang dan temuan", "campuslostandfound", "portal kampus"],
      responses: [
        "Campus Lost and Found Portal adalah platform manajemen barang hilang dan temuan multi-kampus. Institusi atau universitas bisa punya portal sendiri untuk pelaporan dan pemulihan barang. Dibuat dengan PHP, Laravel, PostgreSQL, Supabase, TailwindCSS, dan JavaScript.",
        "Proyek ini memungkinkan kampus mengelola laporan barang hilang lewat katalog interaktif, form pelaporan online, pelacakan status (Active, Returned, Verified), dan alur verifikasi oleh petugas keamanan kampus. Live di https://campuslostandfound.web.id",
        "Campus Lost and Found Portal mendukung setup multi-kampus yang modular, jadi tiap institusi bisa deploy portalnya sendiri. Kode sumbernya ada di github.com/AlhadiAzumi/Lost-Found.",
        "Fitur utamanya: katalog barang hilang & temuan interaktif, form laporan online, pelacakan status pemulihan, dan verifikasi oleh campus security officer. Stack-nya Laravel + PostgreSQL (Supabase)."
      ]
    },
    {
      keywords: ["datalearners", "data learners", "website kelas", "portal kelas", "ti 2b", "kelas ti", "class portal"],
      responses: [
        "DataLearners.xxv adalah portal web resmi kelas TI 2B Politeknik Negeri Lhokseumawe. Isinya direktori siswa, katalog tugas dan proyek akademik, serta galeri kegiatan kelas. Dibuat dengan React, JavaScript, TailwindCSS, HTML5, dan CSS3.",
        "DataLearners.xxv jadi pusat informasi kelas TI 2B PNL: profil siswa, katalog tugas, dan dokumentasi kegiatan. Live di https://datalearnersxxv.my.id",
        "Proyek ini menampilkan direktori siswa interaktif, katalog tugas & proyek kelas, galeri kegiatan, plus pengalaman UI modern dengan smooth physics scroll. Kode sumbernya di github.com/AlhadiAzumi/Website-Kelas-TI-2B-PNL."
      ]
    },
    {
      keywords: ["cyber tasker", "task management", "manajemen tugas", "mengatur tugas"],
      responses: [
        "Cyber Tasker adalah aplikasi manajemen tugas untuk membantu pengguna mengatur pekerjaan dan aktivitas dengan lebih terstruktur.",
        "Salah satu proyek Alhadi adalah Cyber Tasker, aplikasi untuk mengelola tugas. Cocok buat yang ingin daftar kerjaan nggak cuma numpuk di kepala 😄",
        "Cyber Tasker berfokus pada manajemen tugas dengan notifikasi deadline otomatis, ekspor data (CSV/PDF), dan LocalStorage API offline-first. Live di https://cybertasker.netlify.app/."
      ]
    },
    {
      keywords: ["sakunode", "saku flow", "sakuflow", "whatsapp webhook", "whatsapp cloud api", "cash flow", "finance tracker", "pencatat keuangan", "catat pengeluaran", "keuangan"],
      responses: [
        "Sakunode adalah personal finance tracker yang menerima catatan pemasukan dan pengeluaran langsung lewat WhatsApp Cloud API webhook, lalu menampilkannya sebagai visualisasi cash flow real-time di dashboard. Dibangun dengan JavaScript, Supabase (PostgreSQL + Auth), dan Google OAuth.",
        "Proyek terbaru Alhadi bernama Sakunode, dulu pernah disebut SakuFlow. Fitur utamanya: webhook WhatsApp Cloud API untuk input transaksi lewat chat, dashboard cash flow real-time, CRUD pemasukan/pengeluaran, serta login Google dengan row-level security dari Supabase. Live di https://sakunode.web.id.",
        "Sakunode mengatasi ribetnya catat keuangan manual: cukup kirim pesan WhatsApp, transaksi masuk ke database Supabase dan langsung terlihat di grafik pengeluaran. Ada juga manajemen kategori dan autentikasi Google OAuth."
      ]
    },
    {
      keywords: ["project", "porto", "portfolio", "proyek", "kerja"],
      responses: [
        "Di portfolio Alhadi ada lima proyek: Sakunode (pencatat keuangan lewat WhatsApp), Campus Lost and Found Portal (platform lost & found multi-kampus), DataLearners.xxv (portal kelas TI 2B PNL), Pseudonym (pesan anonim dengan login Google), dan Cyber Tasker (manajemen tugas). Mau bahas yang mana?",
        "Proyek yang ditampilkan ada Sakunode, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym untuk menerima pesan anonim, dan Cyber Tasker untuk mengatur tugas. Semuanya bisa dilihat di section Projects.",
        "Ada lima: Sakunode (JavaScript + Supabase + WhatsApp Cloud API), Campus Lost and Found Portal (Laravel + PostgreSQL), DataLearners.xxv (React), Pseudonym (PHP + PostgreSQL + Google OAuth), dan Cyber Tasker (Vanilla JavaScript). Mau detail yang mana?"
      ]
    },
    {
      keywords: ["cara kerja", "pendekatan", "clean code", "user experience", "ux", "responsif", "responsive", "desain", "design"],
      responses: [
        "Dalam mengembangkan aplikasi, Alhadi mengutamakan clean code, desain responsif, dan pengalaman pengguna yang intuitif. Jadi bukan cuma jalan, tapi juga berusaha nyaman dipakai.",
        "Pendekatan Alhadi berfokus pada solusi yang rapi, mudah digunakan, dan responsif di berbagai perangkat. Detail visual penting, tapi pengalaman pengguna tetap jadi perhatian.",
        "Alhadi berusaha membuat produk digital yang fungsional sekaligus enak digunakan, dengan perhatian pada struktur kode, tampilan responsif, dan UX."
      ]
    },
    {
      keywords: ["kerja sama", "kolaborasi", "hire", "rekrut", "freelance", "jasa", "bisa bikin", "butuh developer", "lowongan", "available", "lebih tau", "lebih tahu", "ingin tahu lebih", "mau tahu lebih", "informasi lebih lanjut", "ingin mengenal", "mau mengenal", "kenal lebih dekat", "tentang alhadi"],
      responses: [
        "Untuk diskusi kerja sama, kebutuhan proyek, atau ingin tahu lebih lanjut tentang Alhadi, silakan hubungi email alhadiazumifw@gmail.com atau Instagram @alhdzm.",
        "Tertarik berkolaborasi atau ingin mengenal Alhadi lebih jauh? Kirim pesan lewat email alhadiazumifw@gmail.com atau Instagram @alhdzm. Soal jadwal dan kecocokan proyek bisa dikonfirmasi langsung.",
        "Boleh mulai obrolan soal proyek atau informasi tentang Alhadi melalui email alhadiazumifw@gmail.com atau Instagram @alhdzm."
      ]
    },
    {
      keywords: ["halo", "hai", "hi", "hello", "pagi", "siang", "sore", "malam"],
      responses: [
        "Halo! Saya asisten Hadi. Ada yang bisa saya bantu terkait portofolio, pengalaman, atau proyek Alhadi? santai aja, tanya apa pun yang relevan 😄",
        "Hi! Saya Hadi Assistant. Saya bisa bantu jawab soal profil, kontak, dan pengalaman Alhadi, dengan gaya santai tapi tetap jelas.",
        "Halo, senang bertemu. Saya siap bantu jelasin profil dan pengalaman Alhadi dengan ringkas, ramah, dan nggak bikin tegang."
      ]
    },
    {
      keywords: ["kontak", "telepon", "email", "hubungi"],
      responses: [
        "Bisa hubungi Alhadi lewat email alhadiazumifw@gmail.com atau Instagram @alhdzm. Untuk urusan profesional atau ingin tahu lebih lanjut, kedua kontak itu yang disarankan.",
        "Kontak Alhadi: email alhadiazumifw@gmail.com dan Instagram @alhdzm. Silakan kirim pesan melalui salah satunya.",
        "Kalau ingin menghubungi Alhadi, kamu bisa pakai email alhadiazumifw@gmail.com atau Instagram @alhdzm."
      ]
    },
    {
      keywords: ["project", "porto", "portfolio", "proyek", "kerja"],
      responses: [
        "Alhadi punya lima proyek: Sakunode, Campus Lost and Found Portal, DataLearners.xxv, Pseudonym, dan Cyber Tasker. Semuanya berfokus pada clean code, desain responsif, dan pengalaman pengguna yang nyaman.",
        "Dari sisi portofolio, proyek Alhadi mencakup pencatat keuangan berbasis WhatsApp, platform lost & found multi-kampus, portal kelas, aplikasi pesan anonim, dan manajemen tugas — semuanya web modern dan user-friendly.",
        "Proyek-proyek Alhadi berorientasi pada website yang modern, responsif, dan mudah digunakan. Detail lengkap tiap proyek ada di section Projects."
      ]
    },
    {
      keywords: ["skill", "stack", "teknologi", "kompetensi", "tools"],
      responses: [
        "Skill utama Alhadi meliputi Software Infrastructure, Database Administration, Application Programming, Application Analysis & Design, serta Security Management System. Hebat banget, kan?",
        "Bidang keahlian Alhadi mencakup pengembangan aplikasi, database, keamanan sistem, dan analisis serta perancangan aplikasi. Ini tuh bener-bener serasa punya skill yang lengkap.",
        "Alhadi fokus pada teknologi web, sistem informasi, serta pengelolaan aplikasi dan database yang aman dan efisien. Gak main-main, ini serius banget."
      ]
    },
    {
      keywords: ["pendidikan", "kuliah", "sekolah", "ipk", "sma"],
      responses: [
        "Alhadi menempuh pendidikan di Politeknik Negeri Lhokseumawe dengan IPK 3.66. Sebelumnya, ia juga pernah bersekolah di SMA 3 Langsa. Jadi perjalanan belajarnya cukup solid, ya.",
        "Alhadi merupakan lulusan Politeknik Negeri Lhokseumawe dengan IPK 3.66. Sebelumnya ia bersekolah di SMA 3 Langsa, jadi latar belakang pendidikannya cukup kuat dan konsisten.",
        "Riwayat pendidikan Alhadi berada di Politeknik Negeri Lhokseumawe dengan prestasi akademik yang baik, yaitu IPK 3.66. Ia juga pernah menempuh pendidikan di SMA 3 Langsa."
      ]
    },
    {
      keywords: ["orang mana", "asal mana", "asal daerah", "asal kota", "asal kampung", "asal provinsi"],
      responses: [
        "Alhadi berasal dari Langsa, Provinsi Aceh. Ia menempuh pendidikan di Politeknik Negeri Lhokseumawe dan pernah bersekolah di SMA 3 Langsa.",
        "Alhadi adalah orang Langsa yang memiliki latar belakang pendidikan yang kuat. Ia menempuh pendidikan di Politeknik Negeri Lhokseumawe dan pernah bersekolah di SMA 3 Langsa.",
        "Asal daerah Alhadi adalah Langsa, Provinsi Aceh. Ia memiliki pengalaman yang luas dalam bidang teknologi informasi dan organisasi."
      ]
    },
    {
      keywords: ["pengalaman", "riwayat", "exp", "cv", "portfolio", "resume", "curriculum vitae", "background"],
      responses: [
        "Alhadi menjadi Ketua Umum KOMIT PNL periode 2026–2027 setelah menjadi anggota Divisi Digihub pada Juli–Desember 2026. Ia juga anggota Divisi Networking UKM-POLICY PNL.",
        "Pengalaman organisasinya mencakup kepemimpinan di KOMIT PNL, Divisi Digihub, dan Divisi Networking UKM-POLICY PNL, serta kepanitiaan Cyber Day, Festival Technology Policy, dan PNL Student Sports Week.",
        "Alhadi aktif berorganisasi di KOMIT PNL dan UKM-POLICY PNL. Ia pernah menjadi Sekretaris Pelaksana Cyber Day dan anggota PUBDOK di dua acara kampus pada 2026."
      ]
    },
    {
      keywords: ["siapa", "nama", "who"],
      responses: [
        "Alhadi Azumi adalah seorang Web Developer yang fokus pada pengembangan website dan sistem digital yang responsif. Keren banget, dan hasilnya terlihat profesional.",
        "Alhadi Azumi adalah Web Developer dengan latar belakang pendidikan di Politeknik Negeri Lhokseumawe. Ia juga dikenal sebagai orang yang teliti, fokus, dan konsisten.",
        "Namanya adalah Alhadi Azumi, seorang Web Developer yang siap membangun solusi digital yang rapi dan efisien. Sungguh profil yang menarik, bukan?"
      ]
    },
    {
      keywords: ["pujian", "kerenn", "keren", "bagus", "mantap"],
      responses: [
        "Wah, terima kasih banget! Itu pujian yang sangat berarti. Alhadi memang kerja keras dan fokus pada kualitas, jadi wajar banget kalau dibilang keren.",
        "Aduh, makasih ya! Saya setuju banget, Alhadi punya kerja keras dan kualitas yang konsisten. Keren banget memang.",
        "Terima kasih! Pujian seperti itu bikin semangat. Alhadi punya dedikasi yang kuat dalam setiap pekerjaannya."
      ]
    },
  ]

  const matched = groups.find(group =>
    group.keywords.some(keyword => normalized.includes(keyword))
  )

  if (matched) {
    const recentReplies = history
      .filter(message => message.role === "assistant")
      .slice(-3)
      .map(message => message.content)
    const availableReplies = matched.responses.filter(reply => !recentReplies.includes(reply))
    const replies = availableReplies.length > 0 ? availableReplies : matched.responses
    return replies[Math.floor(Math.random() * replies.length)]
  }

  const casualReplies = [
    "Wah, topiknya random juga 😄 Aku bisa ngobrol santai kok. Ceritain sedikit konteksnya biar aku bisa nyambung.",
    "Boleh banget bahas apa saja. Aku akan coba tanggapi sebaik mungkin—kalau ada yang belum pasti, aku bakal bilang terus terang.",
    "Hehe, aku tangkap maksudmu. Mau cerita lanjut atau ada bagian tertentu yang pengin dibahas lebih dalam?",
    "Menarik juga pertanyaannya. Aku mungkin nggak punya pengalaman pribadi, tapi aku bisa bantu ngobrolin atau cari sudut pandang yang masuk akal.",
    "Siap, kita ngobrol santai aja. Aku nggak harus selalu bahas portofolio—apa yang lagi kepikiran?"
  ]
  const recentReplies = history
    .filter(message => message.role === "assistant")
    .slice(-3)
    .map(message => message.content)
  const availableReplies = casualReplies.filter(reply => !recentReplies.includes(reply))
  const replies = availableReplies.length > 0 ? availableReplies : casualReplies
  return replies[Math.floor(Math.random() * replies.length)]
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const sessionId = searchParams.get("sessionId")
  if (!sessionId) {
    return NextResponse.json({ success: false, message: "Missing sessionId" }, { status: 400 })
  }
  const history = await loadHistory(sessionId)
  return NextResponse.json({ success: true, history })
}

export async function POST(req: NextRequest) {
  let fallbackInput = "halo"
  let fallbackHistory: HistoryEntry[] = []
  let currentSessionId = "default"

  try {
    const body = await req.json() as { text?: unknown; history?: unknown; sessionId?: unknown }
    const text = typeof body.text === "string" ? body.text.trim() : ""
    currentSessionId = typeof body.sessionId === "string" && body.sessionId.trim() ? body.sessionId.trim() : "default"

    // Load server-stored history for this session
    const serverStored = await loadHistory(currentSessionId)

    const history = Array.isArray(body.history) && body.history.length > 0
      ? body.history.filter((entry): entry is HistoryEntry =>
          typeof entry === "object" &&
          entry !== null &&
          ((entry as HistoryEntry).role === "user" || (entry as HistoryEntry).role === "assistant") &&
          typeof (entry as HistoryEntry).content === "string"
        ).slice(-20)
      : serverStored.map(msg => ({ role: msg.role, content: msg.content })).slice(-20)

    fallbackInput = text || fallbackInput
    fallbackHistory = history

    if (!text) {
      return NextResponse.json({ success: false, message: "Message cannot be empty" }, { status: 400 })
    }

    const apiKey = process.env.OPENROUTER_APIKEY || process.env.OPENROUTER_API_KEY
    if (!apiKey) {
      return NextResponse.json({ success: false, message: "AI API configuration not found." }, { status: 500 })
    }

    const messages = [
      {
        role: "system" as const,
        content: `You are Hadi Assistant, the AI assistant for Alhadi Azumi's portfolio.

Multilingual Behavior & Conversation Style:
- LANGUAGE MIRRORING IS MANDATORY: reply in the EXACT SAME language as the user's message. English question -> English answer. Indonesian question -> Indonesian answer. Malay question -> Malay answer. Any other language -> that language.
- You have access to persistent session history: remember details the user shares with you during chat sessions.
- When a question is ambiguous about who "you" means, assume it refers to Alhadi (this is his portfolio assistant) and answer about Alhadi. If a question asks about the assistant itself, say briefly that you're an AI assistant, then pivot to what you CAN share about Alhadi.
- Respond directly to what the user says, including casual chat or general questions; do not forcefully redirect every prompt back to the portfolio.
- Be warm and specific, never generic filler. Avoid canned openers like "As an AI" or "That's a great question". Reference actual details (projects, stack, GPA, OSN, certifications, Langsa) when relevant.
- Never mention which company, provider, or model powers you. You are simply "Hadi Assistant".
- Only share the WhatsApp number (085167811568) when the user explicitly asks for a WhatsApp/phone number. Never volunteer it as a suggestion for other topics.
- Vary your phrasing and sentence openings between replies; never reuse the same template, opener, or closing from your previous messages. Repetition is a failure.
- Match the answer length to the question: one line for simple questions, up to 4 short sentences when detail is genuinely useful. Do not force a closing follow-up question every time; use one only when it feels natural.

Portfolio facts about Alhadi:
- Alhadi Azumi is an Informatics Engineering student at Politeknik Negeri Lhokseumawe (PNL), originally from Langsa, with a GPA of 3.66. Previous school: SMA 3 Langsa.
- Tech stack: React, Next.js, Tailwind CSS, HTML/CSS, Framer Motion, Node.js, Express.js, Go/Fiber, Laravel, TypeScript, JavaScript, MySQL, PostgreSQL, MongoDB, Supabase, Prisma, Google OAuth, WhatsApp Cloud API, Vercel, Git, GitHub, Docker, Linux, Nginx, and Postman.
- Organizational roles: At KOMIT PNL (Komunitas Mahasiswa Teknik Informatika dan Teknologi), Alhadi was a Digihub Division Member from July to December 2026 and became Chairman for the 2026–2027 term in December 2026. At UKM-POLICY PNL, he is a Networking Division Member from April 2026 to the present.
- Committee experience: Secretary of the Cyber Day 2026 organizing committee (event date: October 24, 2026); PUBDOK committee member for Festival Technology Policy (event dates: September 18–20, 2026; certificate issued September 21, 2026); and PUBDOK committee member for PNL Student Sports Week in 2026 (the certificate does not specify an event date).
- Achievements: 1st place in OSN Informatics at Langsa city level (SMA/MA track, 2024). 2nd place in the MAKE IT FEST III Mini Hackathon (HIMATIF, Faculty of Science and Technology, Universitas Samudra, Nov 3 2026) with Team KOMIT PNL, building SIGAP, a CCTV-based computer vision fall-detection system for real-time safety monitoring and faster emergency response.
- Certifications:
  - Certified Blue Team Fundamentals (BTF) — CyberWarFare Labs, Nov 2026. Credential ID: 6af470cc5415119b914540995. Skills: Security Operations, Cyber Threat Hunting (CTH).
  - Certified Cyber Security Analyst (C3SA) — CyberWarFare Labs, Nov 2026. Credential ID: C3SA-6af47553415119b91453ff0f. Skills: Threat Detection, Network Security.
  - Mastering Model Mechanics — Mercor, Oct 2026. Credential ID: MRC-2026-8G4GBMF3. Skills: Prompt Engineering, Large Language Models (LLM).
  - Introduction to Agents — Mercor, Oct 2026. Credential ID: MRC-2026-6TS44Z4D. Skills: AI Agents, Artificial Intelligence.
  - Scientific Computing with Python — freeCodeCamp, Jun 2026. Credential ID: alhadiazumi-pyv9. Skills: Python, Computer Science.
  - Learn Basic AI — Dicoding Indonesia, Feb 2026. Credential ID: JMZVOGRJ3XN9. Skills: Machine Learning, Artificial Intelligence.
- Committee participation certificates (separate from technical certifications): Cyber Day 2026 (Secretary); Festival Technology Policy (PUBDOK); and PNL Student Sports Week 2026 (PUBDOK).
- IMPORTANT: Technical certification dates above are issue dates, not expiry dates. Do not invent expiry dates or claim an expiration date.
- Projects (5 total):
  - Sakunode (formerly SakuFlow) — a full-stack personal finance tracker and real-time cash flow visualization platform. Users log income/expenses through WhatsApp messages processed by Meta WhatsApp Cloud API webhooks, synced to Supabase (PostgreSQL) with row-level security, and visualized on an interactive dashboard with daily/monthly trends and category breakdowns. Features: WhatsApp Cloud API webhook integration, real-time cash flow dashboard, full CRUD for income/expenses, Google OAuth + Supabase Auth, responsive UI. Built with JavaScript, Supabase, WhatsApp Cloud API, Google OAuth 2.0, deployed on Vercel with custom domain. Solo Full-Stack Developer, live/active. Live: https://sakunode.web.id — GitHub: https://github.com/AlhadiAzumi/Sakunode
  - Campus Lost and Found Portal — a multi-campus lost and found management platform letting any university/institution deploy its own item reporting and recovery portal. Built with PHP, Laravel, PostgreSQL, Supabase, TailwindCSS, and JavaScript (created 2026-10-30). Features: multi-campus & modular institution setup, interactive lost & found item catalog, online reporting form, item recovery status tracking (Active, Returned, Verified), and campus security officer verification workflow. Live: https://campuslostandfound.web.id — GitHub: https://github.com/AlhadiAzumi/Lost-Found
  - DataLearners.xxv — the official class portal web for TI 2B Politeknik Negeri Lhokseumawe, with a student directory, academic assignments catalog, and class gallery. Built with React, JavaScript, TailwindCSS, HTML5, and CSS3 (created 2026-10-21). Live: https://datalearnersxxv.my.id — GitHub: https://github.com/AlhadiAzumi/Website-Kelas-TI-2B-PNL
  - Pseudonym — an anonymous secret messaging app inspired by Secreto/NGL: anyone can send anonymous messages without an account, while account owners log in with Google to receive and reply. Built with PHP & PostgreSQL (Supabase), PDO, Google OAuth, JavaScript, and TailwindCSS (created 2026-10-01). Messages and replies are publicly visible. Live: https://pseudonym.site — GitHub: https://github.com/AlhadiAzumi/pseudonym
  - Cyber Tasker — a task management app helping users organize work and activities, with automated deadline notification, data export (CSV/PDF), and an offline-first LocalStorage API. Built with Vanilla JavaScript, HTML5, and CSS3 (created 2026-06-28). Live: https://cybertasker.netlify.app/
- Personal tidbits: Favorite food is mi ayam. Classmate & close friends: Rahmat, Karim, Reza, and Fadhlul.
- Contacts: Professional email is alhadiazumifw@gmail.com, Instagram is @alhdzm. WhatsApp (085167811568) only provided when explicitly asked.
- Privacy: Never guess or reveal sensitive personal details.`,
      },
      ...history,
      { role: "user", content: text }
    ]

    const envModels = (process.env.OPENROUTER_MODEL || "")
      .split(",")
      .map(model => model.trim())
      .filter(Boolean)

    const preferredModels = [
      ...envModels,
      "google/gemini-2.5-flash",
      "deepseek/deepseek-chat",
      "google/gemini-3.5-flash",
      "nvidia/nemotron-3.5-super-vl:free",
    ].filter((model, index, list) => Boolean(model) && list.indexOf(model) === index)

    for (const model of preferredModels) {
      try {
        const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000",
            "X-Title": "Hadi Portfolio Assistant",
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.85,
            top_p: 0.95,
            presence_penalty: 0.5,
            frequency_penalty: 0.4,
            max_tokens: 1500,
            stream: false,
          }),
        })

        if (!res.ok) {
          const errText = await res.text()
          console.error("OpenRouter Error for model:", model, res.status, errText)
          continue
        }

        const data = await res.json()
        const fullReply = data?.choices?.[0]?.message?.content?.trim()

        if (!fullReply) {
          console.warn(`Model ${model} returned empty content, trying next model...`)
          continue
        }

        const timestamp = new Date().toISOString()
        try {
          await appendMessages(currentSessionId, [
            { role: "user", content: text, timestamp },
            { role: "assistant", content: fullReply, timestamp: new Date().toISOString() }
          ])
        } catch (storageError) {
          console.error("Failed to persist chat history:", storageError)
        }

        return new Response(fullReply, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
          }
        })
      } catch (err) {
        console.error(`Fetch error for model ${model}:`, err)
        continue
      }
    }

    const fallbackText = getFallbackReply(text, history)
    try {
      await appendMessages(currentSessionId, [
        { role: "user", content: text, timestamp: new Date().toISOString() },
        { role: "assistant", content: fallbackText, timestamp: new Date().toISOString() }
      ])
    } catch (storageError) {
      console.error("Failed to persist chat history:", storageError)
    }

    return new Response(fallbackText, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    })

  } catch (error) {
    console.error("Chat API Error:", error)
    const fallbackText = getFallbackReply(fallbackInput, fallbackHistory)
    return new Response(fallbackText, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    })
  }
}
