"use client";

import { useState, useEffect, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { div } from 'framer-motion/client';

// ==========================================
// CONFIGURATION & DATA
// ==========================================

const DAFTAR_PILIHAN_KELAS = [
  ...Array.from({ length: 8 }, (_, i) => `XII RPL ${i + 1}`),
  ...Array.from({ length: 4 }, (_, i) => `XII TKJ ${i + 1}`),
];

const SEMUA_FOTO = [
  { id: 1, label: "Kelas XII RPL 1", emoji: "🏛️" },
  { id: 2, label: "Kelas XII RPL 2", emoji: "📜" },
  { id: 3, label: "Kelas XII RPL 3", emoji: "🥂" },
  { id: 4, label: "Kelas XII RPL 4", emoji: "🎓" },
  { id: 5, label: "Kelas XII RPL 5", emoji: "🤝" },
  { id: 6, label: "Kelas XII RPL 6", emoji: "🕯️" },
];

const DAFTAR_PESAN = [
  { id: 1, nama: "Alumni Designer", initial: "AD", pesan: "Selamat untuk Angkatan 32! Semoga sukses di jenjang berikutnya." },
  { id: 2, nama: "Rizky Ramadhan", initial: "R", pesan: "Terima kasih untuk 3 tahun yang luar biasa di Moklet!" },
  { id: 3, nama: "Siti Aminah", initial: "SA", pesan: "Tetaplah bersinar Luminex 32, di mana pun kalian berada." },
  { id: 4, nama: "Budi Santoso", initial: "B", pesan: "Jangan lupakan kenangan di lorong sekolah dan kantin ya!" },
  { id: 5, nama: "Clarissa Putri", initial: "CP", pesan: "Bangga menjadi bagian dari sejarah Angkatan 32." },
  { id: 6, nama: "Dewa Made", initial: "DM", pesan: "Semangat mengejar mimpi di universitas impian teman-teman!" },
  { id: 7, nama: "Eka Wijaya", initial: "EW", pesan: "Moklet bukan sekadar sekolah, tapi rumah kedua kita." },
  { id: 8, nama: "Farah Quinn", initial: "FQ", pesan: "Semoga tali silaturahmi kita tidak terputus setelah wisuda." },
];

const DAFTAR_ACARA = [
  { waktu: "07:00 - 08:00", agenda: "Registrasi & Open Gate", desc: "Masuknya tamu undangan ke area prosesi" },
  { waktu: "08:00 - 08:30", agenda: "Pembukaan & Kirab", desc: "Prosesi masuk wisudawan dan senat sekolah" },
  { waktu: "08:30 - 10:00", agenda: "Prosesi Wisuda", desc: "Penyerahan ijazah dan penyematan samir" },
  { waktu: "10:00 - 11:30", agenda: "Sambutan & Hiburan", desc: "Pesan dari kepala sekolah, alumni, dan penampilan seni" },
  { waktu: "11:30 - 12:30", agenda: "Ramah Tamah & Penutup", desc: "Sesi foto bersama dan pembagian souvenir" },
];

// KONSTANTA PEMBAYARAN
const HARGA_PER_ORANG_TAMBAHAN = 50000;
const KUOTA_GRATIS = 2;

// ==========================================
// SUB-COMPONENTS
// ==========================================

const HitungMundur = () => {
  const [timeLeft, setTimeLeft] = useState({ hari: 0, jam: 0, menit: 0, detik: 0 });

  useEffect(() => {
    const target = new Date("2026-06-11T07:00:00").getTime();
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = target - now;
      if (distance < 0) return clearInterval(interval);
      setTimeLeft({
        hari: Math.floor(distance / (1000 * 60 * 60 * 24)),
        jam: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        menit: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        detik: Math.floor((distance % (1000 * 60)) / 1000),
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex justify-center gap-4 md:gap-6 text-white px-2">
      {Object.entries(timeLeft).map(([label, value]) => (
        <div key={label} className="text-center min-w-[50px]">
          <div className="text-2xl md:text-4xl font-extralight tracking-widest">{value}</div>
          <div className="text-[8px] md:text-[10px] uppercase tracking-[0.2em] opacity-60 mt-1 font-sans">
            {label === 'hari' ? 'Hari' : label === 'jam' ? 'Jam' : label === 'menit' ? 'Menit' : 'Detik'}
          </div>
        </div>
      ))}
    </div>
  );
};

// ==========================================
// MAIN CONTENT COMPONENT
// ==========================================

function InvitationContent() {
  const searchParams = useSearchParams();
  const namaTamu = searchParams.get('to') || 'Bapak/Ibu Orang Tua / Wali';
  const namaSiswa = searchParams.get('student') || '[Nama Siswa]';
  const kelasSiswa = searchParams.get('class') || '';
  const [selectedPhoto, setSelectedPhoto] = useState<null | { id: number, label: string, emoji: string }>(null);

  // States
  const [showContent, setShowContent] = useState(false);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [showAllWishes, setShowAllWishes] = useState(false);
  const [sudahKonfirmasi, setSudahKonfirmasi] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [rsvpData, setRsvpData] = useState({ nama: '', kelas: kelasSiswa, jumlah: '1' });
  const [totalBayar, setTotalBayar] = useState(0);
  const [buktiBayar, setBuktiBayar] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState('hero');
  const [showSidebar, setShowSidebar] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // 1. Logika muncul/sembunyi sidebar (Hanya muncul setelah lewat Hero)
      // window.innerHeight adalah tinggi layar user
      if (window.scrollY > window.innerHeight * 0.8) {
        setShowSidebar(true);
      } else {
        setShowSidebar(false);
      }

      // 2. Logika Scroll Spy (Warna icon) - tetap seperti sebelumnya
      const sections = ['hero', 'lokasi', 'rsvp', 'rundown', 'gallery'];
      const scrollPosition = window.scrollY + 400;

      sections.forEach((id) => {
        const el = document.getElementById(id);
        if (el && scrollPosition >= el.offsetTop && scrollPosition < el.offsetTop + el.offsetHeight) {
          setActiveSection(id);
        }
      });
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const audioRef = useRef<HTMLAudioElement>(null);

  // Efek untuk menghitung pembayaran
  useEffect(() => {
    const jumlah = parseInt(rsvpData.jumlah);
    if (jumlah > KUOTA_GRATIS) {
      setTotalBayar((jumlah - KUOTA_GRATIS) * HARGA_PER_ORANG_TAMBAHAN);
    } else {
      setTotalBayar(0);
      setBuktiBayar(null);
    }
  }, [rsvpData.jumlah]);

  // --- Handlers ---
  const bukaUndangan = () => {
    setShowContent(true);
    if (audioRef.current) {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const toggleMusic = () => {
    if (audioRef.current) {
      if (isPlaying) audioRef.current.pause();
      else audioRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setBuktiBayar(event.target?.result as string);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleKirimRSVP = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalBayar > 0 && !buktiBayar) return;
    setSudahKonfirmasi(true);
  };

  const downloadQR = () => {
    const svg = document.querySelector(".qr-container svg") as SVGGraphicsElement;
    if (!svg) return;

    const canvas = document.createElement("canvas");
    const svgData = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      canvas.width = 1000;
      canvas.height = 1000;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 100, 100, 800, 800);
        const pngUrl = canvas.toDataURL("image/png");
        const downloadLink = document.createElement("a");
        downloadLink.href = pngUrl;
        downloadLink.download = `Tiket-Luminex32-${rsvpData.nama || 'Tamu'}.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const simpanJadwal = () => {
    const gCalUrl = `https://www.google.com/calendar/render?action=TEMPLATE&text=Wisuda+Angkatan+32+Luminex&dates=20260611T070000/20260611T120000&details=Acara+Wisuda+Resmi+Angkatan+32&location=Graha+Cakrawala,+Malang`;
    window.open(gCalUrl, '_blank');
  };

  const pesanDitampilkan = showAllWishes ? DAFTAR_PESAN : DAFTAR_PESAN.slice(0, 3);

  return (
    <div className="min-h-screen bg-white font-serif text-[#1A1A1A] selection:bg-[#800000]/20 overflow-x-hidden relative">
      <audio ref={audioRef} src="/taylor-swift.mp3" loop />

      {/* --- FLOATING BOTTOM SIDEBAR --- */}
      <AnimatePresence>
        {showSidebar && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }} // Tambahkan exit agar halus saat menghilang
            transition={{ duration: 0.4 }}
            className="fixed bottom-6 inset-x-0 z-[95] flex justify-center px-4 pointer-events-none"
          >
            <nav className="bg-white/80 backdrop-blur-lg border border-slate-200 px-5 py-3 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.15)] flex items-center gap-7 md:gap-10 pointer-events-auto">
              {[
                { id: 'hero', label: 'Home', icon: '🏠' },
                { id: 'lokasi', label: 'Lokasi', icon: '📍' },
                { id: 'rsvp', label: 'Tiket', icon: '🎟️' },
                { id: 'rundown', label: 'Acara', icon: '⏳' },
                { id: 'gallery', label: 'Galeri', icon: '🖼️' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' })}
                  className="flex flex-col items-center gap-1 group relative outline-none"
                >
                  <span className={`text-xl transition-all duration-300 ${activeSection === item.id ? 'scale-125' : 'grayscale opacity-40 group-hover:opacity-100'}`}>
                    {item.icon}
                  </span>
                  <span className={`text-[8px] uppercase font-bold font-sans tracking-tighter transition-colors ${activeSection === item.id ? 'text-[#800000]' : 'text-slate-400'}`}>
                    {item.label}
                  </span>
                  {activeSection === item.id && (
                    <motion.div layoutId="navDot" className="absolute -bottom-1.5 w-1 h-1 bg-[#800000] rounded-full" />
                  )}
                </button>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1 & 2. HALAMAN SAMPUL (AMPLOP MAROON) */}
      <AnimatePresence>
        {!showContent && (
          <motion.div
            key="cover"
            exit={{ opacity: 0, y: -100 }}
            transition={{ duration: 0.8, ease: "easeInOut" }}
            className="fixed inset-0 z-[100] bg-[#4A0000] flex flex-col items-center justify-center text-center p-6 cursor-pointer"
            onClick={bukaUndangan}
          >
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/linen-paper.png')]" />
            <div className="z-10 space-y-10 flex flex-col items-center">
              <span className="text-[10px] tracking-[0.5em] text-white/50 uppercase font-sans font-bold">Undangan Resmi</span>
              <div className="w-24 h-24 bg-[#F6F4F1] rounded-full shadow-2xl flex items-center justify-center border-4 border-[#F6F4F1] animate-pulse">
                <img
                  src="/logo-smktelkom.png" // Pastikan file ada di folder public
                  alt="Logo SMK Telkom"
                  className="w-20 h-20 object-contain" // Ukuran logo di dalam lingkaran
                />
              </div>
              <div className="space-y-4">
                <h1 className="text-4xl md:text-6xl text-white font-light tracking-widest uppercase">Luminex 32</h1>
                <div className="pt-4">
                  <p className="text-white/40 text-[10px] uppercase tracking-widest font-sans mb-2">Kepada Yth.</p>
                  <p className="text-white italic text-2xl">{namaTamu}</p>
                </div>
              </div>
              <button className="mt-4 px-10 py-3 bg-white/10 text-white border border-white/20 text-[10px] uppercase tracking-[0.3em] rounded-full hover:bg-white/20 transition-all backdrop-blur-sm">
                Buka Undangan
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. ISI KONTEN (HANYA MUNCUL JIKA showContent = TRUE) */}
      <AnimatePresence>
        {showContent && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}></motion.div>
        )}
      </AnimatePresence>

      {/* Floating Music Button */}
      <button
        onClick={toggleMusic}
        className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-[90] w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm border border-[#800000]/30 shadow-2xl transition-all hover:bg-[#800000] hover:text-white group"
      >
        <span className="text-[8px] md:text-[10px] tracking-widest font-sans font-bold group-hover:animate-pulse">
          {isPlaying ? "STOP" : "PLAY"}
        </span>
      </button>

      {/* SECTION 1: HERO */}
      <section id="hero" className="relative min-h-[100svh] flex flex-col items-center justify-center bg-[#800000] p-6 text-center overflow-hidden">
        <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')]" />

        <div className="z-10 flex flex-col items-center max-w-4xl w-full">
          {/* Logo & Subtitle */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mb-6 flex flex-col items-center">
            <img src="/logo-smk.png" alt="Logo" className="w-full h-24 md:w-35 md:h-32 object-contain mb-4" />
            <span className="text-white/60 text-[10px] md:text-xs uppercase tracking-[0.6em] font-sans font-bold">Official Invitation</span>
          </motion.div>

          {/* Title Utama */}
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="mb-10">
            <h2 className="text-6xl md:text-[9rem] font-light text-white leading-none tracking-tighter inline-block relative">
              LUMINEX <span className="font-bold opacity-40 ml-2">32</span>
            </h2>
            <div className="mt-4 flex flex-col items-center gap-2">
              <p className="text-white tracking-[0.3em] text-[10px] md:text-sm uppercase font-sans py-2 border-y border-white/20 px-6 inline-block">SMK Telkom Malang</p>
              <p className="text-white font-serif italic text-lg opacity-80 mt-2">Proudly Presents</p>
            </div>
          </motion.div>

          {/* Hitung Mundur (Warna lebih kontras & Shadow lebih tajam) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-6 bg-[#600000]/30 backdrop-blur-md p-8 rounded-[40px] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1)]"
          >
            <HitungMundur />
          </motion.div>

          {/* Indikator Scroll */}
          <div className="absolute bottom-10 animate-bounce opacity-20">
            <div className="w-px h-12 bg-white" />
          </div>
        </div>
      </section>

      {/* SECTION 2: GREETING */}
      <section className="py-20 md:py-32 px-6 max-w-4xl mx-auto text-center space-y-12 bg-white">
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ duration: 0.8 }}>
          <h2 className="text-[10px] md:text-[11px] uppercase tracking-[0.5em] text-[#800000] mb-8 font-sans font-bold">Undangan Kehormatan</h2>
          <h3 className="text-2xl md:text-4xl font-light mb-6 tracking-tight leading-relaxed">
            Yth. Bapak/Ibu <br />
            <span className="font-bold text-[#800000]">{namaTamu}</span>
          </h3>
          <div className="text-slate-600 leading-relaxed font-serif text-lg md:text-xl italic max-w-2xl mx-auto space-y-4">
            <p>Dengan penuh rasa bangga dan syukur, kami mengundang Bapak/Ibu untuk hadir menyaksikan prosesi kelulusan putra/putri tercinta:</p>
            {/* Ganti garis pembatas biasa dengan ini */}
            <div className="flex items-center justify-center gap-4 my-8">
              <div className="h-px w-12 md:w-24 bg-gradient-to-r from-transparent to-[#800000]/40" />
              <span className="text-[#800000] text-xs opacity-60">⚜️</span>
              <div className="h-px w-12 md:w-24 bg-gradient-to-l from-transparent to-[#800000]/40" />
            </div>
            <p className="text-2xl md:text-3xl text-slate-900 not-italic font-bold tracking-tight py-4">{namaSiswa}</p>
            <p>Sebagai bagian dari keluarga besar <span className="font-bold">Luminex 32</span> SMK Telkom Malang, kehadiran Bapak/Ibu adalah kehormatan terbesar bagi kami.</p>
          </div>
        </motion.div>
      </section>

      {/* SECTION 3: LOCATION */}
      <section id="lokasi" className="py-16 md:py-24 bg-[#F4F4F4]">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
          <div className="space-y-8 text-center md:text-left font-sans">
            <div>
              <p className="text-[10px] uppercase tracking-[0.5em] text-[#800000] font-bold mb-4">Lokasi Acara</p>
              <h2 className="text-3xl md:text-4xl font-serif font-light mb-2">Graha Cakrawala UM</h2>
              <p className="text-sm md:text-base text-slate-500 leading-relaxed">Jl. Cakrawala, Sumbersari, Kec. Lowokwaru, Kota Malang, Jawa Timur 65145</p>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-4 justify-center md:justify-start">
                <span className="text-xl md:text-2xl">🗓️</span>
                <span className="text-md md:text-lg font-light tracking-tight">Kamis, 11 Juni 2026</span>
              </div>
              <div className="flex items-center gap-4 justify-center md:justify-start">
                <span className="text-xl md:text-2xl">🕙</span>
                <span className="text-md md:text-lg font-light tracking-tight">07:30 — 12:30 WIB</span>
              </div>
            </div>
            <button
              onClick={() => window.open('https://www.google.com/maps/place/Graha+Cakrawala+UM/@-7.9591166,112.6156411,17z/data=!4m6!3m5!1s0x2e78827f0d7f025b:0x92aef5088187b798!8m2!3d-7.9591166!4d112.618216!16s%2Fg%2F1pzpnxtx6?entry=ttu&g_ep=EgoyMDI2MDUwMi4wIKXMDSoASAFQAw%3D%3D', '_blank')}
              className="w-full md:w-auto bg-[#800000] text-white px-10 py-4 text-[11px] uppercase tracking-[0.3em] font-bold shadow-xl hover:bg-[#600000] transition-all"
            >
              Buka di Google Maps
            </button>
          </div>
          <div className="h-[300px] md:h-[450px] w-full rounded-2xl md:rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3951.2139474775266!2d112.61413847481846!3d-7.95507349206001!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e788279316d9347%3A0xc34a66a7b212f00!2sGraha%20Cakrawala%20UM!5e0!3m2!1sid!2sid!4v1715424000000!5m2!1sid!2sid"
              width="100%" height="100%" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>
        </div>
      </section>

      {/* SECTION 4: RSVP & QR */}
      <section id="rsvp" className="py-16 md:py-24 bg-white">
        <div className="max-w-2xl mx-auto px-6 text-center">
          <div className="mb-12">
            <p className="text-[10px] uppercase tracking-[0.5em] text-[#800000] font-sans font-bold mb-4">Attendance</p>
            <h2 className="text-2xl md:text-3xl font-light tracking-wider uppercase">
              {sudahKonfirmasi ? "E-Ticket Anda" : "Konfirmasi Kehadiran"}
            </h2>
          </div>

          <div className="bg-[#FDFCFB] p-8 md:p-12 rounded-[30px] md:rounded-[50px] shadow-sm border border-slate-100 min-h-[400px] flex flex-col justify-center">
            <AnimatePresence mode="wait">
              {!sudahKonfirmasi ? (
                <motion.form key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={handleKirimRSVP} className="space-y-6 text-left">
                  <div>
                    <label className="text-[11px] uppercase tracking-[0.2em] font-extrabold text-slate-600 block mb-3 ml-2">Nama Lengkap</label>
                    <input
                      required
                      type="text"
                      value={rsvpData.nama}
                      onChange={(e) => setRsvpData({ ...rsvpData, nama: e.target.value })}
                      placeholder="Bapak / Ibu Orang Tua / Wali"
                      className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-[#800000] placeholder-slate-400 font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-[11px] uppercase tracking-[0.2em] font-extrabold text-slate-600 block mb-3 ml-2">Kelas Siswa</label>
                      <div className="relative">
                        <select
                          required
                          value={rsvpData.kelas}
                          onChange={(e) => setRsvpData({ ...rsvpData, kelas: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-[#800000] placeholder-slate-400 font-medium"
                        >
                          <option value="" disabled>Pilih Kelas</option>
                          {DAFTAR_PILIHAN_KELAS.map((kls) => (
                            <option key={kls} value={kls}>{kls}</option>
                          ))}
                        </select>
                        <div className="absolute inset-y-0 right-5 flex items-center pointer-events-none text-slate-400">▼</div>
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] uppercase tracking-[0.2em] font-extrabold text-slate-600 block mb-3 ml-2">Jumlah Personil</label>
                      <div className="relative">
                        <select
                          required
                          value={rsvpData.jumlah}
                          onChange={(e) => setRsvpData({ ...rsvpData, jumlah: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-[#800000] appearance-none cursor-pointer pr-12 transition-colors"
                        >
                          <option value="1">1 Orang (Gratis)</option>
                          <option value="2">2 Orang (Gratis)</option>
                          <option value="3">3 Orang (+ Rp 50k)</option>
                          <option value="4">4 Orang (+ Rp 100k)</option>
                        </select>
                        <div className="absolute inset-y-0 right-5 flex items-center pointer-events-none text-slate-400">▼</div>
                      </div>
                    </div>
                  </div>

                  {/* BOX PEMBAYARAN: Muncul jika butuh bayar */}
                  {totalBayar > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-[#800000]/5 border border-[#800000]/20 rounded-2xl p-6 space-y-4"
                    >
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-[#800000] uppercase tracking-widest">Wajib Bayar Kursi Tambahan</p>
                        <p className="text-[11px] text-slate-500 italic leading-snug">Siswa hanya mendapatkan jatah 2 kursi gratis.</p>
                      </div>

                      <div className="flex justify-between items-center py-2 border-y border-[#800000]/10 font-sans">
                        <span className="text-sm text-slate-600">Tagihan:</span>
                        <span className="text-lg font-bold text-slate-900">Rp {totalBayar.toLocaleString('id-ID')}</span>
                      </div>

                      <div className="text-[11px] space-y-1 font-sans">
                        <p className="text-slate-500 uppercase font-bold tracking-tighter">Bank Mandiri</p>
                        <p className="text-base font-black text-slate-800 tracking-tight">123 4567 890</p>
                        <p className="text-slate-600 font-medium">a.n Panitia Wisuda Luminex 32</p>
                      </div>

                      {/* UPLOAD BUKTI */}
                      <div className="space-y-3 pt-2">
                        <label className="text-[11px] uppercase tracking-[0.1em] font-bold text-slate-700 block">Lampirkan Bukti Transfer</label>
                        <div className="relative group">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            required={totalBayar > 0}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          />
                          <div className={`w-full border-2 border-dashed rounded-xl p-4 transition-all flex flex-col items-center justify-center gap-2 ${buktiBayar ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
                            {buktiBayar ? (
                              <>
                                <img src={buktiBayar} alt="Preview" className="h-16 w-auto rounded border" />
                                <span className="text-[9px] text-emerald-600 font-bold uppercase tracking-widest">Bukti Terlampir ✓</span>
                              </>
                            ) : (
                              <>
                                <span className="text-xl">📁</span>
                                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest text-center">Klik atau Tarik Foto Kesini</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  <button
                    type="submit"
                    disabled={totalBayar > 0 && !buktiBayar}
                    className={`w-full py-5 rounded-[20px] text-[12px] md:text-[12px] tracking-[0.2em] md:tracking-[0.4em] font-bold shadow-2xl transition-all ${totalBayar > 0 && !buktiBayar ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-[#800000] text-white hover:bg-[#600000]'}`}
                  >
                    {totalBayar > 0 && !buktiBayar ? "Unggah Bukti Dahulu" : "Konfirmasi & Ambil Tiket"}
                  </button>
                </motion.form>
              ) : (
                <motion.div key="qr" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-6">
                  <div className="qr-container bg-white p-6 inline-block rounded-3xl shadow-inner border border-slate-100">
                    <QRCodeSVG
                      value={`LUMINEX32-${rsvpData.nama}-${rsvpData.kelas}-PAID:${totalBayar}`}
                      size={200}
                      level="H"
                      includeMargin
                    />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xl font-bold uppercase tracking-tighter text-slate-800">{rsvpData.nama || namaTamu}</h4>
                    <p className="text-xs text-slate-400 font-sans tracking-[0.3em] uppercase">
                      {rsvpData.kelas} • {rsvpData.jumlah} PERSONIL
                      {totalBayar > 0 && ` • PAYMENT VERIFIED`}
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-50 text-emerald-700 rounded-2xl text-[10px] font-bold uppercase tracking-widest border border-emerald-100">
                    Registrasi Berhasil! Simpan Tiket Anda.
                  </div>
                  <button onClick={downloadQR} className="flex items-center justify-center gap-2 mx-auto bg-slate-800 text-white px-8 py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-black transition-all">📥 Simpan ke Galeri</button>
                  <button onClick={() => setSudahKonfirmasi(false)} className="text-[10px] text-slate-400 underline font-sans uppercase tracking-widest block mx-auto">Ubah Data</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* SECTION 5: RUNDOWN */}
      <section id="rundown" className="py-16 md:py-24 bg-[#F8F9FA] border-y border-slate-100">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[10px] uppercase tracking-[0.5em] text-[#800000] font-sans font-bold mb-4">Event Flow</p>
            <h2 className="text-2xl md:text-4xl font-light tracking-wider uppercase">Susunan Acara</h2>
          </div>

          <div className="space-y-8 relative">
            {/* (1) GARIS VERTIKAL TENGAH - Menghapus 'hidden md:block' agar muncul di HP */}
            <div className="absolute left-[20px] md:left-1/2 top-0 bottom-0 w-px bg-[#800000]/20 -translate-x-1/2 block" />

            {DAFTAR_ACARA.map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-12 relative ${index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'}`}
              >
                {/* (2) TITIK BULAT - Menghapus 'hidden md:block' agar muncul di HP & Tambah z-10 */}
                <div className="absolute left-[20px] md:left-1/2 w-3 h-3 bg-[#800000] rounded-full -translate-x-1/2 block border-4 border-white z-10" />

                {/* (3) PENYESUAIAN LAYOUT TEKS - Tambah 'pl-10 md:pl-0' agar teks tidak menabrak garis di HP */}
                <div className={`w-full md:w-1/2 pl-10 md:pl-0 ${index % 2 === 0 ? 'md:text-right' : 'md:text-left'}`}>
                  <span className="text-[10px] font-bold text-[#800000] font-sans tracking-widest uppercase bg-[#800000]/5 px-3 py-1 rounded-full">
                    {item.waktu}
                  </span>
                  <h4 className="text-lg md:text-xl font-bold mt-2 text-slate-800 uppercase">
                    {item.agenda}
                  </h4>
                  <p className="text-sm text-slate-500 italic mt-1">
                    {item.desc}
                  </p>
                </div>

                <div className="hidden md:block md:w-1/2" />
              </motion.div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <button onClick={simpanJadwal} className="inline-flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#800000] border border-[#800000]/20 px-8 py-4 rounded-full hover:bg-[#800000] hover:text-white transition-all">
              🗓️ Simpan ke Calendar
            </button>
          </div>
        </div>
      </section>
      {/* --- SECTION 6: GALLERY (ID: gallery) --- */}
      <section id="gallery" className="py-16 md:py-24 bg-[#FDFCFB] overflow-hidden">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex justify-between items-end mb-12">
            <div className="text-left">
              <p className="text-[10px] uppercase tracking-[0.5em] text-[#800000] font-sans font-bold mb-4">Archived Journey</p>
              <h2 className="text-2xl md:text-4xl font-light tracking-wider uppercase">Galeri Kenangan</h2>
            </div>
            <button
              onClick={() => setShowAllPhotos(true)}
              className="px-6 py-2 border border-[#800000] text-[#800000] text-[10px] uppercase tracking-[0.2em] font-bold rounded-full hover:bg-[#800000] hover:text-white transition-all duration-300"
            >
              Lihat Semua
            </button>
          </div>

          <div className="flex gap-4 md:gap-6 overflow-x-auto pb-10 hide-scrollbar snap-x snap-mandatory">
            {SEMUA_FOTO.map((foto) => (
              <motion.div
                key={foto.id}
                onClick={() => setSelectedPhoto(foto)}
                className="min-w-[280px] cursor-pointer aspect-[3/4] bg-white p-4 rounded-[30px] shadow-xl flex flex-col snap-center group hover:scale-[1.02] transition-transform"
              >
                <div className="flex-1 bg-[#FDFCFB] rounded-[20px] flex items-center justify-center text-6xl md:text-7xl shadow-inner">
                  {foto.emoji}
                </div>
                <div className="pt-6 pb-2 text-center font-sans">
                  <p className="text-[9px] md:text-[10px] uppercase tracking-widest text-[#800000] font-bold">Archive {foto.id}</p>
                  <p className="text-xs md:text-sm text-slate-600 uppercase font-medium">{foto.label}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: WISHES */}
      <section className="py-16 md:py-24 bg-white border-t border-slate-100">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[10px] uppercase tracking-[0.5em] text-[#800000] font-sans font-bold mb-4">Wishes & Memories</p>
            <h2 className="text-2xl md:text-4xl font-light tracking-wider uppercase">Kesan & Pesan</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-12">
            <div className="md:col-span-2">
              <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
                <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                  <input type="text" placeholder="Nama Anda" className="w-full bg-[#F8F9FA] border border-slate-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-[#800000]" />
                  <textarea rows={4} className="w-full bg-[#F8F9FA] border border-slate-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-[#800000] resize-none" placeholder="Tuliskan harapan..." />
                  <button className="w-full bg-[#800000] text-white py-4 rounded-2xl text-[11px] uppercase tracking-[0.2em] font-bold shadow-lg">Kirim Pesan</button>
                </form>
              </div>
            </div>
            <div className="md:col-span-3 space-y-4">
              <AnimatePresence>
                {pesanDitampilkan.map((item) => (
                  <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-[30px] border border-slate-100 shadow-sm">
                    <p className="text-sm text-slate-600 italic mb-4">"{item.pesan}"</p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#800000]/10 flex items-center justify-center text-[10px] font-bold text-[#800000]">{item.initial}</div>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-slate-800">{item.nama}</span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              <button onClick={() => setShowAllWishes(!showAllWishes)} className="w-full text-center text-[11px] font-bold uppercase tracking-widest text-[#800000] pt-4">
                {showAllWishes ? "— Lihat Sedikit" : "+ Lihat Semua Pesan"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative py-24 bg-white border-t border-slate-100 text-center">
        <div className="max-w-4xl mx-auto px-6 flex flex-col items-center">

          {/* Garis Pembatas Dekoratif Sebelum Footer */}
          <div className="flex items-center justify-center gap-4 mb-16">
            <div className="h-px w-12 md:w-24 bg-gradient-to-r from-transparent to-[#800000]/40" />
            <span className="text-[#800000] text-xs opacity-60">⚜️</span>
            <div className="h-px w-12 md:w-24 bg-gradient-to-l from-transparent to-[#800000]/40" />
          </div>

          <img src="/logo-smktelkom.png" alt="Logo SMK Telkom Malang" className="w-32 md:w-44 mb-8 mix-blend-multiply" />

          <p className="text-slate-400 font-serif italic text-sm md:text-base max-w-md mb-10 leading-relaxed">
            "Every end is a new beginning. Sampai jumpa di puncak kesuksesan, Sang Pencerah Masa Depan."
          </p>

          <div className="space-y-6">
            <div className="space-y-2">
              <h3 className="text-2xl md:text-3xl font-light tracking-[0.2em]">LUMINEX <span className="font-sans font-bold text-[#800000]/20">32</span></h3>
              <p className="text-[10px] tracking-[0.4em] uppercase font-bold text-slate-500">SMK Telkom Malang</p>
            </div>

            {/* SOSIAL MEDIA ICONS - 6 PLATFORM */}
            <div className="flex flex-wrap justify-center gap-6 md:gap-8 mt-6">

              {/* Instagram */}
              <a href="https://www.instagram.com/smktelkommalang?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==" target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-[#800000] group-hover:text-white transition-all duration-300 shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>
                </div>
                <span className="text-[8px] uppercase tracking-widest text-slate-400">Instagram</span>
              </a>

              {/* YouTube */}
              <a href="https://www.youtube.com/@smktelkom_mlg" target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-[#FF0000] group-hover:text-white transition-all duration-300 shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></svg>
                </div>
                <span className="text-[8px] uppercase tracking-widest text-slate-400">YouTube</span>
              </a>

              {/* Twitter / X */}
              <a href="https://x.com/smktelkommalang" target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-black group-hover:text-white transition-all duration-300 shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.055-4.425 5.055H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.601.75Zm-.86 13.028h1.36L4.323 2.145H2.865l8.875 11.633Z" />
                  </svg>
                </div>
                <span className="text-[8px] uppercase tracking-widest text-slate-400">Twitter</span>
              </a>

              {/* Website */}
              <a href="https://www.smktelkom-mlg.sch.id/" target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-[#800000] group-hover:text-white transition-all duration-300 shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" x2="22" y1="12" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
                </div>
                <span className="text-[8px] uppercase tracking-widest text-slate-400">Website</span>
              </a>

              {/* Facebook */}
              <a href="https://www.facebook.com/smktelkommalang?_rdc=1&_rdr#" target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-[#1877F2] group-hover:text-white transition-all duration-300 shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>
                </div>
                <span className="text-[8px] uppercase tracking-widest text-slate-400">Facebook</span>
              </a>

              {/* WhatsApp */}
              <a href="https://wa.me/628113619680" target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-[#25D366] group-hover:text-white transition-all duration-300 shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                </div>
                <span className="text-[8px] uppercase tracking-widest text-slate-400">WhatsApp</span>
              </a>

            </div>
          </div>

          <div className="mt-20 text-[8px] md:text-[9px] tracking-[0.5em] uppercase font-medium text-slate-300">
            © 2026 Graduation Committee • Made with Pride
          </div>
        </div>
      </footer>

      {/* --- MODAL: LIHAT SEMUA FOTO --- */}
      <AnimatePresence>
        {showAllPhotos && (
          <motion.div
            initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }}
            className="fixed inset-0 z-[110] bg-white overflow-y-auto p-8"
          >
            <div className="max-w-6xl mx-auto">
              <div className="flex justify-between items-center mb-16">
                <h2 className="text-2xl font-serif italic text-slate-800">Full Archive</h2>
                <button onClick={() => setShowAllPhotos(false)} className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-xl">✕</button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {SEMUA_FOTO.map((foto) => (
                  <div
                    key={foto.id}
                    onClick={() => { setSelectedPhoto(foto); }}
                    className="aspect-[3/4] bg-white border border-slate-100 p-4 flex flex-col shadow-md rounded-[20px] cursor-pointer"
                  >
                    <div className="flex-1 bg-[#FDFCFB] rounded-[15px] flex items-center justify-center text-5xl">{foto.emoji}</div>
                    <div className="pt-4 text-center">
                      <p className="text-[9px] uppercase tracking-widest text-[#800000] font-bold">{foto.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- MODAL: PREVIEW FOTO SATU PER SATU --- */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhoto(null)}
            className="fixed inset-0 z-[250] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-10 cursor-zoom-out"
          >

            <motion.div
              initial={{ scale: 0.8, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 20 }}
              className="relative bg-white rounded-[30px] overflow-hidden shadow-2xl max-w-lg w-full"
              onClick={(e) => e.stopPropagation()}
            >
              {/* AREA EMOJI - SEKARANG HANYA SATU DAN UKURANNYA PAS */}
              <div className="aspect-square bg-[#FDFCFB] flex items-center justify-center text-[100px] md:text-[120px] shadow-inner">
                {selectedPhoto.emoji}
              </div>

              <div className="p-8 text-center bg-white">
                <p className="text-[#800000] text-[10px] uppercase tracking-[0.5em] font-bold mb-2">Archive {selectedPhoto.id}</p>
                <h3 className="text-2xl font-serif uppercase text-slate-800">{selectedPhoto.label}</h3>
                <button
                  onClick={() => setSelectedPhoto(null)}
                  className="mt-6 px-8 py-3 bg-[#800000] text-white rounded-full text-[10px] uppercase tracking-widest font-bold hover:bg-[#600000] transition-all"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{
        __html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      ` }} />
    </div>
  );
}

// --- BAGIAN AKHIR FILE ---
export default function Home() {
  return (
    <Suspense fallback={<div className="h-screen flex items-center justify-center bg-[#800000] text-white font-sans font-bold tracking-[0.5em] animate-pulse uppercase text-xs">Memuat Luminex 32...</div>}>
      <InvitationContent />
    </Suspense>
  );
}