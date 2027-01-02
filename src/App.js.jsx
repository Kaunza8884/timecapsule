import { useState, useEffect, useRef, useCallback } from "react";

const DEFAULT_CREDITS = 100;

const THEMES = [
  { id:"birthday",   emoji:"🎂", label:"Ulang Tahun",       bg:"#FFF7ED", accent:"#EA580C", particle:"🎈" },
  { id:"graduation", emoji:"🎓", label:"Kelulusan",         bg:"#F0FDF4", accent:"#16A34A", particle:"⭐" },
  { id:"achievement",emoji:"🏆", label:"Pencapaian",        bg:"#FEFCE8", accent:"#CA8A04", particle:"✨" },
  { id:"love",       emoji:"💌", label:"Cinta & Kasih",     bg:"#FFF1F2", accent:"#E11D48", particle:"❤️" },
  { id:"friendship", emoji:"🤝", label:"Persahabatan",      bg:"#FFF7ED", accent:"#D97706", particle:"🌻" },
  { id:"anniversary",emoji:"💍", label:"Anniversary",       bg:"#FDF4FF", accent:"#9333EA", particle:"💫" },
  { id:"newchapter", emoji:"🌟", label:"Babak Baru",        bg:"#EFF6FF", accent:"#2563EB", particle:"🌠" },
  { id:"surprise",   emoji:"🎉", label:"Kejutan",           bg:"#FAF5FF", accent:"#7C3AED", particle:"🎊" },
  { id:"lebaran",    emoji:"🌙", label:"Lebaran",           bg:"#FFFBEB", accent:"#B45309", particle:"🌙" },
  { id:"newbaby",    emoji:"👶", label:"Kelahiran Bayi",    bg:"#FFF0F6", accent:"#DB2777", particle:"🍼" },
  { id:"promotion",  emoji:"💼", label:"Promosi Jabatan",   bg:"#EFF6FF", accent:"#1D4ED8", particle:"🚀" },
  { id:"farewell",   emoji:"✈️", label:"Perpisahan",        bg:"#F8FAFC", accent:"#475569", particle:"🌸" },
  { id:"motivation", emoji:"💪", label:"Semangat",          bg:"#FFF7ED", accent:"#C2410C", particle:"🔥" },
  { id:"newhouse",   emoji:"🏠", label:"Rumah Baru",        bg:"#F0FDF4", accent:"#065F46", particle:"🌿" },
  { id:"hajj",       emoji:"🕋", label:"Haji & Umrah",      bg:"#F7F5EE", accent:"#8A6A1F", particle:"🤍" },
  { id:"mothersday", emoji:"💐", label:"Hari Ibu",          bg:"#FFF1F4", accent:"#B4233C", particle:"🌷" },
  { id:"fathersday", emoji:"👔", label:"Hari Ayah",         bg:"#EFF4FB", accent:"#1E3A6E", particle:"💙" },
  { id:"teachersday",emoji:"📚", label:"Hari Guru",         bg:"#EEF6F1", accent:"#1F5F4A", particle:"🌻" },
  { id:"fasting",    emoji:"🕌", label:"Ibadah Puasa",      bg:"#EFF7F1", accent:"#14532D", particle:"🌙" },
  { id:"iftar",      emoji:"🌅", label:"Berbuka Puasa",     bg:"#FFF6E8", accent:"#14532D", particle:"🌙" },
  // Tidak lagi ditawarkan; disimpan supaya surat lama dengan tema ini tetap tampil semestinya.
  { id:"christmas",  emoji:"🎄", label:"Natal & Tahun Baru",bg:"#F0FDF4", accent:"#15803D", particle:"❄️", retired:true },
  { id:"sympathy",   emoji:"🙏", label:"Ucapan Duka",       bg:"#F8FAFC", accent:"#475569", particle:"🕊️", retired:true },
];
const PICK_THEMES = THEMES.filter(t=>!t.retired);

// Aturan token: jatah gratis saat pendaftaran pertama, setelah itu berbayar.
const FREE_TOKENS = 10;
const TOKEN_PRICE = 1000;
const rupiah = n => `Rp ${Number(n||0).toLocaleString("id-ID")}`;
const RECIPIENT_TYPES = [
  { id:"company",  label:"Karyawan / Tim",  icon:"🏢", desc:"HRD ke karyawan" },
  { id:"customer", label:"Customer",         icon:"🛍️", desc:"Pelanggan, klien" },
  { id:"family",   label:"Keluarga",         icon:"👨‍👩‍👧", desc:"Orang tua, saudara" },
  { id:"friend",   label:"Sahabat",          icon:"🤝", desc:"Teman dekat" },
  { id:"partner",  label:"Orang Terkasih",   icon:"💑", desc:"Pasangan, kekasih" },
  { id:"personal", label:"Personal Lainnya", icon:"💌", desc:"Siapapun yang spesial" },
];

const TEMPLATES = {
  birthday:[
    {label:"Hangat & Tulus",  text:"Selamat ulang tahun! 🎂\n\nDi hari yang istimewa ini, aku ingin kamu tahu betapa berartinya kehadiranmu. Semoga tahun ini membawa kebahagiaan, kesehatan, dan semua yang kamu impikan. Selalu bersinar ya! 🌟"},
    {label:"Penuh Cinta",     text:"Happy birthday! 🎂💕\n\nAku bersyukur setiap hari bisa mengenalmu. Semoga hari ini dan seterusnya dipenuhi tawa dan kebahagiaan. Kamu layak mendapatkan semua yang terbaik! ❤️"},
    {label:"Profesional",     text:"Selamat ulang tahun!\n\nSemoga di usia baru ini semakin sukses, sehat, dan terus berkembang. Terima kasih sudah menjadi bagian dari perjalanan ini. Terus berkarya dan menginspirasi! 🎂"},
    {label:"Lucu & Santai",   text:"Hei! Selamat nambah tua ya~ 🎂😄\n\nTapi tenang, makin tua makin bijak katanya. Semoga tahun ini makin keren dan makin banyak rezeki. Happy birthday! 🎉"},
    {label:"Dari Perusahaan", text:"Atas nama seluruh keluarga besar perusahaan, kami mengucapkan Selamat Ulang Tahun! 🎂\n\nTerima kasih atas dedikasi dan kontribusi yang luar biasa. Semoga selalu sehat, bahagia, dan terus berkembang bersama kami."},
  ],
  graduation:[
    {label:"Bangga & Haru",  text:"Selamat atas kelulusanmu! 🎓\n\nPerjuanganmu selama ini tidak sia-sia. Setiap kerja keras, setiap malam begadang — semua terbayar hari ini. Kami sangat bangga denganmu.\n\nIni bukan akhir, ini baru permulaan petualangan luar biasamu! 🌟"},
    {label:"Motivatif",      text:"Selamat wisuda! 🎓\n\nGelar ini bukan sekadar kertas — ini bukti bahwa kamu mampu menyelesaikan apa yang kamu mulai. Dunia menunggumu. Pergi dan taklukkan!"},
    {label:"Dari Orang Tua", text:"Anakku yang membanggakan 🎓\n\nAir mata kebanggaan ini tak bisa aku sembunyikan. Terima kasih sudah membuat kami begitu bangga. Kini dunia ada di tanganmu — raih semua impianmu!"},
    {label:"Dari Sahabat",   text:"AKHIRNYA LULUS JUGA!! 🎓🎉\n\nKita sudah melewati begitu banyak hal bersama. Selamat ya! Sekarang saatnya kita taklukkan dunia bareng! 💪"},
  ],
  love:[
    {label:"Romantis",          text:"Untukmu yang selalu ada di hatiku 💌\n\nKata-kata terasa kurang untuk menggambarkan betapa berartinya kamu. Setiap hari bersamamu adalah anugerah yang aku syukuri.\n\nTerima kasih sudah menjadi bagian terbaik dari hidupku. ❤️"},
    {label:"Sederhana & Dalam", text:"Aku mungkin tidak selalu bisa mengungkapkan perasaanku dengan sempurna. Tapi satu hal yang pasti — kamu sangat berarti bagiku. Selalu. 💌"},
    {label:"Jarak Jauh",        text:"Jarak memang memisahkan kita secara fisik 💌\n\nTapi tidak ada jarak yang cukup jauh untuk memisahkan hati kita. Tunggu aku ya — kita akan segera bersama lagi. ❤️"},
    {label:"Puitis",            text:"Kalau hidupku adalah sebuah buku 💌\n\nMaka kamu adalah bab favoritku — yang selalu aku baca ulang dan tidak ingin aku akhiri. Terima kasih sudah hadir. ❤️"},
  ],
  friendship:[
    {label:"Hangat",   text:"Untuk sahabatku yang luar biasa 🤝\n\nTerima kasih sudah selalu ada di setiap momen — baik suka maupun duka. Persahabatan kita adalah salah satu hal terindah dalam hidupku. Semoga kita terus bersama selamanya! 🌻"},
    {label:"Lucu",     text:"Hei kamu! 🤝😄\n\nHidupku jauh lebih seru karena ada kamu. Terima kasih sudah jadi teman paling ajaib! Jangan ke mana-mana ya! 🌻"},
    {label:"Berpisah", text:"Sahabatku 🤝\n\nJarak boleh memisahkan kita, tapi persahabatan kita tidak akan pernah pudar. Miss you already! 🌻"},
  ],
  anniversary:[
    {label:"Romantis",     text:"Untuk cintaku di hari istimewa kita 💍\n\nBersamamu selalu terasa seperti pulang ke rumah. Terima kasih sudah memilihku setiap harinya. Sini terus bersamaku ya? ❤️"},
    {label:"Penuh Syukur", text:"Di hari anniversary kita 💍\n\nMemilihmu adalah keputusan terbaik yang pernah aku buat. Terima kasih atas semua cinta dan dukunganmu. ❤️"},
  ],
  lebaran:[
    {label:"Formal",          text:"Taqabbalallahu minna wa minkum 🌙\n\nSelamat Hari Raya Idul Fitri. Mohon maaf lahir dan batin. Semoga kita semua kembali fitri dan selalu dalam lindungan Allah SWT."},
    {label:"Hangat",          text:"Selamat Lebaran! 🌙✨\n\nMinal aidin wal faizin — mohon maaf lahir dan batin ya. Selamat berkumpul dengan keluarga tercinta!"},
    {label:"Dari Perusahaan", text:"Atas nama seluruh jajaran pimpinan dan karyawan 🌙\n\nKami mengucapkan Selamat Hari Raya Idul Fitri. Taqabbalallahu minna wa minkum. Mohon maaf lahir dan batin."},
  ],
  christmas:[
    {label:"Hangat",          text:"Selamat Natal dan Tahun Baru! 🎄\n\nSemoga musim perayaan ini membawa kehangatan dan kedamaian. Terima kasih sudah menjadi bagian dari tahun yang luar biasa ini!"},
    {label:"Dari Perusahaan", text:"Selamat Natal & Tahun Baru! 🎄\n\nTerima kasih atas kerja keras dan dedikasi sepanjang tahun ini. Semoga perayaan ini membawa sukacita bagi seluruh keluarga."},
  ],
  newbaby:[
    {label:"Hangat",         text:"Selamat atas kelahiran buah hati kalian! 👶\n\nSemoga si kecil tumbuh sehat, cerdas, dan menjadi kebanggaan keluarga. 🍼"},
    {label:"Untuk Orang Tua",text:"Selamat menjadi orang tua! 👶\n\nSemoga kalian diberikan kesabaran dan kebahagiaan dalam membesarkan si kecil. ❤️🍼"},
  ],
  promotion:[
    {label:"Profesional", text:"Selamat atas promosi jabatanmu! 💼\n\nIni adalah buah dari kerja keras dan dedikasi yang selama ini kamu tunjukkan. Terus ukir prestasi! 🚀"},
    {label:"Dari Tim",    text:"Selamat naik jabatan! 💼🎉\n\nNggak ada yang lebih layak dari kamu! Kami yakin kamu akan jadi pemimpin yang luar biasa. Selamat!"},
  ],
  farewell:[
    {label:"Haru",        text:"Perpisahan memang selalu berat ✈️\n\nTapi ini bukan selamat tinggal — ini 'sampai jumpa lagi'. Terima kasih atas semua kenangan indah! 🌸"},
    {label:"Profesional", text:"Terima kasih atas semua kontribusi dan dedikasimu ✈️\n\nBekerja bersamamu adalah pengalaman luar biasa. Semoga perjalanan baru membawa kesuksesan yang lebih besar!"},
  ],
  motivation:[
    {label:"Semangat",  text:"Hei kamu! 💪\n\nAku tahu jalannya tidak selalu mudah. Tapi kamu lebih kuat dari yang kamu kira. Jangan menyerah. You got this! 🔥"},
    {label:"Mendukung", text:"Aku percaya padamu 💪\n\nIngatlah — ada orang yang selalu mendoakan dan mendukungmu. Kamu tidak sendirian. Semangat! 🔥"},
  ],
  newhouse:[
    {label:"Hangat",   text:"Selamat atas rumah barumu! 🏠\n\nSemoga rumah ini menjadi tempat yang penuh cinta, tawa, dan kenangan indah. 🌿"},
    {label:"Keluarga", text:"Selamat punya rumah sendiri! 🏠\n\nSemoga rumah ini menjadi surga kecil bagi keluargamu. Selamat ya! 🌿❤️"},
  ],
  hajj:[
    {label:"Keberangkatan", text:"Selamat menunaikan ibadah di Tanah Suci 🕋\n\nSemoga perjalananmu dilancarkan, tubuhmu disehatkan, dan setiap doamu dikabulkan Allah SWT. Titip doa untuk kami di rumah ya 🤲"},
    {label:"Kepulangan",    text:"Selamat datang kembali dari Tanah Suci 🤍\n\nAlhamdulillah, semoga ibadahmu diterima Allah SWT dan membawa keberkahan untukmu serta keluarga."},
    {label:"Dari Perusahaan", text:"Atas nama seluruh jajaran pimpinan dan karyawan 🕋\n\nKami mengucapkan selamat menunaikan ibadah ke Tanah Suci. Semoga diberi kesehatan, kelancaran, dan ibadah yang diterima Allah SWT."},
  ],
  mothersday:[
    {label:"Hangat",     text:"Selamat Hari Ibu 💐\n\nTerima kasih untuk cinta, doa, dan semua pengorbanan yang sering tidak terlihat. Semoga Ibu selalu sehat dan bahagia. Aku sayang Ibu 🌷"},
    {label:"Dari Jauh",  text:"Ibu, selamat Hari Ibu 💐\n\nWalau hari ini kita berjauhan, doa Ibu selalu terasa dekat. Terima kasih sudah menjadi rumah terbaik untuk pulang. 🌷"},
    {label:"Dari Perusahaan", text:"Atas nama seluruh jajaran pimpinan dan karyawan 💐\n\nSelamat Hari Ibu. Terima kasih atas kasih sayang, ketulusan, dan kekuatan Ibu bagi keluarga dan lingkungan sekitar. Semoga selalu sehat dan bahagia."},
  ],
  fathersday:[
    {label:"Hangat",     text:"Selamat Hari Ayah 💙\n\nTerima kasih untuk kerja keras, doa, dan teladan yang Ayah berikan setiap hari. Semoga Ayah selalu sehat dan bahagia. Aku sayang Ayah."},
    {label:"Dari Jauh",  text:"Ayah, selamat Hari Ayah 💙\n\nWalau hari ini kita berjauhan, nasihat Ayah selalu aku bawa ke mana pun. Terima kasih sudah selalu menjadi tempatku bersandar."},
    {label:"Dari Perusahaan", text:"Atas nama seluruh jajaran pimpinan dan karyawan 💙\n\nSelamat Hari Ayah. Terima kasih atas perjuangan, tanggung jawab, dan keteladanan Ayah bagi keluarga dan lingkungan sekitar. Semoga selalu sehat dan bahagia."},
  ],
  teachersday:[
    {label:"Hangat",      text:"Selamat Hari Guru 📚\n\nTerima kasih atas ilmu, kesabaran, dan kasih sayang yang Bapak/Ibu Guru berikan. Semoga selalu sehat dan setiap ilmunya menjadi kebaikan yang terus mengalir. 🌻"},
    {label:"Dari Alumni", text:"Selamat Hari Guru 📚\n\nSudah lama saya lulus, tetapi nasihat Bapak/Ibu Guru masih saya ingat sampai sekarang. Terima kasih sudah ikut mengantar saya sampai di titik ini. 🌻"},
    {label:"Dari Perusahaan", text:"Atas nama seluruh jajaran pimpinan dan karyawan 📚\n\nSelamat Hari Guru. Terima kasih atas dedikasi Bapak/Ibu Guru dalam mendidik generasi penerus. Semoga selalu diberi kesehatan dan semangat."},
  ],
  fasting:[
    {label:"Hangat",    text:"Selamat menunaikan ibadah puasa 🕌\n\nSemoga kita diberi kesehatan, kekuatan, dan keikhlasan selama bulan Ramadan. Semoga setiap doa dan ibadahmu diterima Allah SWT 🌙"},
    {label:"Memohon Maaf", text:"Ramadan sudah tiba 🕌\n\nSebelum mulai berpuasa, aku memohon maaf atas kata dan sikapku yang pernah melukai. Semoga kita memasuki bulan suci ini dengan hati yang bersih 🌙"},
    {label:"Dari Perusahaan", text:"Atas nama seluruh jajaran pimpinan dan karyawan 🕌\n\nKami mengucapkan selamat menunaikan ibadah puasa. Semoga Ramadan ini membawa kesehatan, ketenangan, dan keberkahan bagi Anda sekeluarga."},
  ],
  iftar:[
    {label:"Hangat",    text:"Selamat berbuka puasa 🌅\n\nSemoga lelah dan sabarmu hari ini menjadi pahala, dan ibadah puasa kita diterima Allah SWT. Jangan lupa minum yang cukup ya 🌙"},
    {label:"Dari Jauh", text:"Selamat berbuka puasa 🌅\n\nWalau kita belum bisa berbuka di meja yang sama, doaku selalu menyertaimu. Semoga Ramadan ini membawa berkah untuk kita semua 🌙"},
    {label:"Dari Perusahaan", text:"Atas nama seluruh jajaran pimpinan dan karyawan 🌅\n\nKami mengucapkan selamat berbuka puasa. Semoga ibadah di bulan Ramadan ini diterima Allah SWT dan membawa keberkahan bagi Anda sekeluarga."},
  ],
  achievement:[
    {label:"Bangga", text:"Selamat atas pencapaianmu yang luar biasa! 🏆\n\nIni hasil dari kerja keras dan semangat yang tidak pernah padam. Teruslah melangkah lebih tinggi! ✨"},
    {label:"Tim",    text:"Luar biasa! Tidak ada yang tidak mungkin jika dikerjakan bersama 🏆\n\nPencapaian ini milik kita semua. Bangga jadi bagian dari kalian! ✨"},
  ],
  newchapter:[{label:"Penuh Harapan",text:"Selamat memasuki babak baru! 🌟\n\nSetiap akhir adalah awal dari sesuatu yang lebih indah. Melangkahlah dengan berani! 🌠"}],
  surprise:[{label:"Kejutan",text:"SURPRISE! 🎉\n\nKamu tidak menyangka kan? Kami sengaja menyiapkan ini khusus untukmu. You're special — jangan pernah lupa itu! 🎊"}],
};

const ALLOWED_IMG = ["image/jpeg","image/jpg","image/png","image/gif","image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const DEMO_CAPSULES = [
  { id:1, from:"Abi Rachman", company:"PT. Maju Jaya Indonesia", to:"Budi Santoso", recipientType:"company", email:"budi@co.id", message:"Selamat ulang tahun, Budi! 🎂\n\nTerima kasih atas dedikasimu. Semoga semakin sukses!", theme:"birthday", openAt:new Date(Date.now()+86400000*3).toISOString(), images:[] },
  { id:2, from:"Abi Rachman", company:"PT. Maju Jaya Indonesia", to:"Siti Rahayu",  recipientType:"company", email:"siti@co.id",  message:"Selamat atas kelulusanmu, Siti! 🎓 Kami sangat bangga!", theme:"graduation", openAt:new Date(Date.now()-3600000).toISOString(), images:[] },
  { id:3, from:"Abi Rachman", company:"PT. Maju Jaya Indonesia", to:"Tim Sales",    recipientType:"company", email:"", message:"Selamat atas pencapaian target bulan ini! 🏆", theme:"achievement", openAt:new Date(Date.now()+86400000*7).toISOString(), images:[] },
];

/* HELPERS */
// Panggil fungsi server. Tidak pernah melempar galat: { status, data } dengan status 0 kalau tidak terhubung.
async function callServer(name, body, token){
  try {
    const res = await fetch(`/.netlify/functions/${name}`, { method:"POST", headers:{ "Content-Type":"application/json", ...(token?{ Authorization:`Bearer ${token}` }:{}) }, body:JSON.stringify(body) });
    const isJson = (res.headers.get("content-type")||"").includes("application/json");
    return { status:isJson?res.status:404, data:isJson ? await res.json().catch(()=>({})) : {} };
  } catch { return { status:0, data:{} }; }
}
const serverError = ({ status, data }) => data.error || (status===404 ? "Server tidak tersedia. Fitur ini hanya berjalan di situs online." : "Gagal terhubung ke server. Periksa koneksi internet.");
const fmtDate  = iso => new Date(iso).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"});
const fmtLong  = iso => new Date(iso).toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+" · "+new Date(iso).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});
const initials = n   => n.split(" ").slice(0,2).map(w=>w[0]).join("").toUpperCase();
const isReady  = iso => new Date(iso)<=new Date();
const timeLeft = iso => { const d=new Date(iso)-new Date(); if(d<=0)return null; const dy=Math.floor(d/86400000),hr=Math.floor((d%86400000)/3600000); return dy>0?`${dy} hari`:hr>0?`${hr} jam`:"< 1 jam"; };
const getCD    = iso => { const d=Math.max(0,new Date(iso)-new Date()); return {d:Math.floor(d/86400000),h:Math.floor((d%86400000)/3600000),m:Math.floor((d%3600000)/60000),s:Math.floor((d%60000)/1000)}; };
const themeOf  = c   => THEMES.find(t=>t.id===c.theme)||THEMES[0];
// Surat atas nama perusahaan: memakai nama perusahaan, bukan hubungan pribadi.
const isBusiness = type => type==="company" || type==="customer";
const rtOf     = c   => RECIPIENT_TYPES.find(r=>r.id===c.recipientType)||RECIPIENT_TYPES[0];
const slugOf   = c   => c.slug || `${String(c.to||"").split(" ")[0].toLowerCase()}-${c.id}`;
const recipientPath = c => `/untuk/${slugOf(c)}`;
const recipientLink = c => c.recipientUrl || `${window.location.origin}${recipientPath(c)}`;
function readCapsules(){ try { return JSON.parse(localStorage.getItem("timecapsule_capsules")) || DEMO_CAPSULES; } catch { return DEMO_CAPSULES; } }
function findCapsuleBySlug(slug){ return readCapsules().find(c=>slugOf(c)===slug) || null; }
// Data akun pengirim yang sedang masuk. Kolom company bisa berisi "personal" untuk akun pribadi.
function readSender(){ try { return JSON.parse(sessionStorage.getItem("capsuleme_sender")) || {}; } catch { return {}; } }
const accountCompany = s => { const v=String(s.company||"").trim(); return /^(personal|pribadi|perusahaan|-)?$/i.test(v) ? "" : v; };
// Hanya data URL gambar yang boleh dipakai sebagai logo/foto pengirim.
const safeAvatar = a => (typeof a==="string" && /^data:image\/(png|jpeg|webp);base64,/.test(a)) ? a : "";
// Kecilkan logo/foto pengirim jadi persegi 192px. Gambar yang jelas tidak persegi (logo lebar/tinggi) ditampilkan utuh, sisanya dipotong tengah.
function makeAvatar(file){
  return new Promise((resolve,reject)=>{
    const r=new FileReader(); r.onerror=reject;
    r.onload=()=>{
      const img=new Image(); img.onerror=reject;
      img.onload=()=>{
        const S=192, cv=document.createElement("canvas"); cv.width=cv.height=S;
        const ctx=cv.getContext("2d"); ctx.fillStyle="#fff"; ctx.fillRect(0,0,S,S);
        const ar=img.width/img.height, contain=ar>1.3||ar<0.77;
        const sc=contain ? Math.min(S/img.width,S/img.height)*0.86 : Math.max(S/img.width,S/img.height);
        const w=img.width*sc, h=img.height*sc;
        ctx.drawImage(img,(S-w)/2,(S-h)/2,w,h);
        resolve(cv.toDataURL("image/jpeg",0.86));
      };
      img.src=r.result;
    };
    r.readAsDataURL(file);
  });
}
// Lampiran dikecilkan (sisi terpanjang 1600px, JPEG) supaya muat dikirim ke server dan tidak memenuhi penyimpanan browser.
const MAX_ATTACH = 4;
function shrinkImage(file, max=1600){
  return new Promise((resolve,reject)=>{
    const r=new FileReader(); r.onerror=reject;
    r.onload=()=>{
      const img=new Image(); img.onerror=reject;
      img.onload=()=>{
        const sc=Math.min(1, max/Math.max(img.width,img.height));
        const cv=document.createElement("canvas"); cv.width=Math.round(img.width*sc); cv.height=Math.round(img.height*sc);
        const ctx=cv.getContext("2d"); ctx.fillStyle="#fff"; ctx.fillRect(0,0,cv.width,cv.height);
        ctx.drawImage(img,0,0,cv.width,cv.height);
        resolve(cv.toDataURL("image/jpeg",0.82));
      };
      img.src=r.result;
    };
    r.readAsDataURL(file);
  });
}
function validateFile(f){ if(!ALLOWED_IMG.includes(f.type)) return "Format tidak didukung. Hanya JPG, PNG, GIF, WEBP."; if(f.size>MAX_FILE_SIZE) return "Ukuran maks 5MB."; const ext=f.name.split(".").pop().toLowerCase(); if(["mp4","mov","avi","mkv","webm","flv"].includes(ext)) return "Upload video tidak diizinkan."; return null; }

/* ═══════════ CSS ═══════════ */
const css = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Outfit:wght@300;400;500;600;700&family=Great+Vibes&family=Caveat:wght@500&family=Playfair+Display:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html{scroll-behavior:smooth;}
body{font-family:'Outfit',sans-serif;background:#F7F4EF;color:#0F0E0C;min-height:100vh;}

@keyframes fadeUp{from{opacity:0;transform:translateY(18px);}to{opacity:1;transform:translateY(0);}}
@keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
@keyframes popIn{from{opacity:0;transform:scale(.9);}to{opacity:1;transform:scale(1);}}
@keyframes bounceIn{from{transform:scale(0);opacity:0;}to{transform:scale(1);opacity:1;}}
@keyframes pulseLock{0%,100%{box-shadow:0 0 0 0 rgba(201,168,76,.4);}50%{box-shadow:0 0 0 14px rgba(201,168,76,0);}}
@keyframes drift{0%{transform:translateY(100vh) rotate(0deg);opacity:0;}10%{opacity:.6;}90%{opacity:.4;}100%{transform:translateY(-80px) rotate(360deg);opacity:0;}}
@keyframes bobble{0%,100%{transform:scale(1) rotate(-3deg);}50%{transform:scale(1.1) rotate(3deg);}}
@keyframes spin{to{transform:rotate(360deg);}}
@keyframes heroFloat{0%,100%{transform:translateY(0);}50%{transform:translateY(-8px);}}

/* HEADER */
.hdr{height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 24px;position:sticky;top:0;z-index:99;background:#0F0E0C;border-bottom:2px solid #C9A84C;}
.hdr-logo{width:44px;height:44px;background:#fff;border-radius:8px;overflow:hidden;cursor:pointer;flex-shrink:0;position:relative;}
.hdr-logo img{position:absolute;width:82px;height:82px;left:-19px;top:-8px;object-fit:cover;}
.brand-logo-full{display:block;width:min(210px,72vw);height:auto;margin:0 auto 16px;border-radius:8px;}
.login-brand-logo{display:block;width:150px;height:auto;margin:0 auto 14px;border-radius:8px;}
.nav{display:flex;gap:3px;flex-wrap:wrap;}
.nb{padding:5px 11px;border-radius:6px;border:1.5px solid transparent;background:transparent;color:rgba(201,168,76,.65);font-size:11px;font-weight:500;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .2s;white-space:nowrap;}
.nb:hover{color:#C9A84C;border-color:rgba(201,168,76,.35);}
.nb.on{background:#C9A84C;color:#0F0E0C;font-weight:700;border-color:#C9A84C;}
.npill{font-size:9px;font-weight:700;padding:1px 5px;border-radius:20px;margin-left:3px;background:#EF4444;color:#fff;}

/* LAYOUT */
.wrap{max-width:860px;margin:0 auto;padding:32px 16px 80px;}
.pg-title{font-family:'Cormorant Garamond',serif;font-size:25px;margin-bottom:4px;}
.pg-sub{font-size:12px;color:#6B6560;margin-bottom:20px;}

/* STATS */
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:22px;}
.stat{background:#fff;border-radius:11px;padding:13px 10px;text-align:center;border:1px solid rgba(0,0,0,.08);box-shadow:0 2px 8px rgba(0,0,0,.04);}
.stat-n{font-family:'Cormorant Garamond',serif;font-size:30px;color:#C9A84C;line-height:1;}
.stat-l{font-size:9px;color:#6B6560;text-transform:uppercase;letter-spacing:1px;margin-top:4px;}

/* CARD */
.card{background:#fff;border-radius:13px;padding:20px 22px;margin-bottom:13px;border:1px solid rgba(201,168,76,.18);box-shadow:0 3px 13px rgba(0,0,0,.06);position:relative;overflow:hidden;animation:fadeUp .4s ease both;}
.card::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,#C9A84C,#8B3A2A,#C9A84C);}
.card-ttl{font-family:'Cormorant Garamond',serif;font-size:17px;margin-bottom:3px;}
.card-sub{font-size:11px;color:#6B6560;margin-bottom:14px;}

/* FORM */
.frow{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;}
.fg{margin-bottom:12px;}
label{display:block;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;color:#5A5249;margin-bottom:5px;}
input,textarea,select{width:100%;padding:9px 12px;border:1.5px solid #DDD8CF;border-radius:8px;font-family:'Outfit',sans-serif;font-size:13px;color:#0F0E0C;background:#F7F4EF;outline:none;transition:border-color .18s,background .18s;}
input:focus,textarea:focus,select:focus{border-color:#C9A84C;background:#fff;}
textarea{resize:vertical;min-height:90px;line-height:1.6;}
.charcount{text-align:right;font-size:11px;color:#9A9089;margin-top:3px;}

/* RECIPIENT TYPES */
.rtype-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;}
.rtype-opt{padding:10px 5px;border-radius:10px;border:2px solid rgba(0,0,0,.08);cursor:pointer;text-align:center;background:#fff;transition:all .18s;}
.rtype-opt:hover{border-color:#C9A84C;}
.rtype-opt.on{border-color:#C9A84C;background:#FBF3E0;}
.rtype-ico{font-size:18px;margin-bottom:3px;}
.rtype-lbl{font-size:9px;font-weight:600;}
.rtype-desc{font-size:9px;color:#6B6560;margin-top:1px;}

/* THEME GRID */
.theme-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;}
.topt{padding:8px 5px;border-radius:9px;border:2px solid rgba(0,0,0,.08);cursor:pointer;text-align:center;background:#fff;transition:all .18s;}
.topt:hover{border-color:#C9A84C;}
.topt.on{border-color:#C9A84C;background:#FBF3E0;}
.topt-e{font-size:17px;margin-bottom:2px;}
.topt-l{font-size:9px;font-weight:500;}
.topt-box{height:44px;border-radius:6px;margin-bottom:4px;display:flex;align-items:center;justify-content:center;font-size:22px;}
.topt-ph{display:block;width:100%;height:44px;object-fit:cover;border-radius:6px;margin-bottom:4px;}
@media(min-width:900px){.topt-ph,.topt-box{height:auto;aspect-ratio:3/1;}}
.cico{overflow:hidden;}
.cico img{width:100%;height:100%;object-fit:cover;display:block;}

/* MSG TABS */
.msg-tabs{display:flex;gap:5px;margin-bottom:11px;flex-wrap:wrap;}
.msg-tab{padding:6px 11px;border-radius:7px;border:2px solid rgba(0,0,0,.08);font-size:11px;font-weight:600;cursor:pointer;background:#fff;font-family:'Outfit',sans-serif;transition:all .18s;}
.msg-tab.on{border-color:#C9A84C;background:#FBF3E0;}

/* TEMPLATE LIST */
.tpl-list{display:flex;flex-direction:column;gap:6px;margin-bottom:9px;}
.tpl-item{padding:10px 12px;border-radius:9px;border:2px solid rgba(0,0,0,.08);cursor:pointer;transition:all .18s;background:#fff;}
.tpl-item:hover{border-color:#C9A84C;background:#FAFAF7;}
.tpl-item.on{border-color:#C9A84C;background:#FBF3E0;}
.tpl-lbl{font-size:10px;font-weight:700;color:#5A5249;text-transform:uppercase;letter-spacing:.8px;margin-bottom:3px;}
.tpl-prev{font-size:11px;color:#6B6560;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}

/* AI BOX */
.ai-box{background:linear-gradient(135deg,#1A0533,#2D1B69);border-radius:11px;padding:15px 16px;}
.ai-ttl{color:#DDD6FE;font-size:11px;font-weight:700;margin-bottom:9px;}
.ai-row{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:7px;}
.ai-inp{padding:8px 10px;border-radius:7px;border:1px solid rgba(167,139,250,.3);background:rgba(255,255,255,.08);color:#EDE9FE;font-size:12px;font-family:'Outfit',sans-serif;outline:none;width:100%;}
.ai-inp::placeholder{color:rgba(237,233,254,.4);}
.ai-inp:focus{border-color:rgba(167,139,250,.6);}
.ai-btn{width:100%;padding:9px;background:#7C3AED;color:#fff;border:none;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;display:flex;align-items:center;justify-content:center;gap:6px;transition:all .2s;}
.ai-btn:hover{background:#6D28D9;}
.ai-btn:disabled{opacity:.5;cursor:not-allowed;}
.ai-spin{display:inline-block;width:12px;height:12px;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;border-radius:50%;animation:spin .7s linear infinite;}
.ai-result{background:rgba(255,255,255,.1);border-radius:8px;padding:10px 12px;margin-top:8px;font-size:12px;color:#EDE9FE;line-height:1.65;white-space:pre-wrap;}
.ai-err{margin-top:10px;font-size:13px;line-height:1.5;color:#FECACA;text-align:center;}
.ai-err small{display:block;margin-top:4px;font-size:12px;opacity:.8;}
.ai-use{margin-top:6px;width:100%;padding:7px;background:rgba(255,255,255,.13);color:#DDD6FE;border:1px solid rgba(167,139,250,.35);border-radius:7px;font-size:11px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;}

/* UPLOAD */
.upzone{border:2px dashed #DDD8CF;border-radius:10px;padding:14px;text-align:center;cursor:pointer;background:#F7F4EF;transition:all .18s;}
.upzone:hover{border-color:#C9A84C;background:#FBF8F2;}
.up-warn{font-size:10px;color:#9A3412;background:#FEF2E8;border:1px solid #FED7AA;border-radius:6px;padding:5px 9px;margin-top:6px;display:flex;align-items:center;gap:4px;}
.previews{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px;}
.prev{position:relative;width:60px;height:60px;border-radius:8px;overflow:hidden;border:2px solid #E8D5A3;}
.prev img{width:100%;height:100%;object-fit:cover;}
.prev-rm{position:absolute;top:2px;right:2px;background:#8B3A2A;color:#fff;border:none;border-radius:50%;width:15px;height:15px;font-size:8px;cursor:pointer;display:flex;align-items:center;justify-content:center;}
.file-err{font-size:10px;color:#991B1B;background:#FEE2E2;border-radius:6px;padding:5px 9px;margin-top:6px;}
.dt-box{background:#0F0E0C;color:#C9A84C;border-radius:9px;padding:10px 14px;text-align:center;font-family:'Cormorant Garamond',serif;font-size:14px;margin-top:7px;}

/* BUTTONS */
.btn-main{width:100%;padding:11px;border:1px solid rgba(255,255,255,.16);border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;font-family:'Outfit',sans-serif;letter-spacing:.4px;transition:transform .18s,box-shadow .18s,filter .18s;display:flex;align-items:center;justify-content:center;gap:7px;background:linear-gradient(180deg,#35302A 0%,#171411 52%,#090807 100%);color:#E3C66C;box-shadow:inset 0 1px 0 rgba(255,255,255,.38),inset 0 -2px 0 rgba(0,0,0,.45),0 4px 0 #050504,0 9px 18px rgba(0,0,0,.24);text-shadow:0 1px 0 #000;}
.btn-main:hover{filter:brightness(1.15);transform:translateY(-2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 -2px 0 rgba(0,0,0,.4),0 6px 0 #050504,0 12px 22px rgba(0,0,0,.28);}
.btn-main:active{transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 -2px 0 rgba(0,0,0,.5),0 1px 0 #050504,0 4px 10px rgba(0,0,0,.22);}
.btn-main:disabled{opacity:.4;cursor:not-allowed;transform:none;box-shadow:none;}
.btn-accent{background:linear-gradient(180deg,#F2D985 0%,#C9A84C 55%,#A67D25 100%);color:#0F0E0C;border:1px solid #F7E5A5;padding:8px 16px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;font-family:'Outfit',sans-serif;box-shadow:inset 0 1px 0 rgba(255,255,255,.75),0 4px 0 #765719,0 8px 15px rgba(62,43,8,.22);transition:transform .18s,box-shadow .18s,filter .18s;}
.btn-sm{padding:5px 10px;font-size:10px;border-radius:6px;border:1px solid rgba(255,255,255,.18);cursor:pointer;font-family:'Outfit',sans-serif;font-weight:700;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 3px 0 #050504,0 6px 11px rgba(0,0,0,.2);transition:transform .18s,box-shadow .18s,filter .18s;}

/* CAPSULE LIST */
.clist{display:flex;flex-direction:column;gap:8px;}
.citem{background:#fff;border-radius:11px;padding:14px 17px;border:1px solid rgba(0,0,0,.07);box-shadow:0 2px 8px rgba(0,0,0,.05);display:flex;align-items:center;gap:12px;transition:transform .18s,box-shadow .18s;animation:fadeUp .4s ease both;}
.citem:hover{transform:translateY(-2px);box-shadow:0 6px 15px rgba(0,0,0,.08);}
.cico{width:40px;height:40px;border-radius:50%;flex-shrink:0;background:linear-gradient(135deg,#E8D5A3,#C9A84C);display:flex;align-items:center;justify-content:center;font-size:16px;}
.cinf{flex:1;min-width:0;}
.c-to{font-size:9px;color:#6B6560;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px;}
.c-name{font-family:'Cormorant Garamond',serif;font-size:15px;margin-bottom:2px;}
.c-prev{font-size:11px;color:#6B6560;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px;}
.cmeta{text-align:right;flex-shrink:0;}
.c-date{font-size:10px;font-weight:600;margin-bottom:3px;}
.c-tl{font-size:9px;color:#6B6560;}
.bdg{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:20px;font-size:9px;font-weight:600;margin-top:4px;}
.b-wait{background:#FEF3C7;color:#92400E;}.b-ready{background:#D1FAE5;color:#065F46;}
.dot{width:4px;height:4px;border-radius:50%;}
.d-w{background:#F59E0B;}.d-r{background:#10B981;}

/* MODAL */
.overlay{position:fixed;inset:0;background:rgba(15,14,12,.78);display:flex;align-items:center;justify-content:center;z-index:200;padding:14px;backdrop-filter:blur(4px);animation:fadeIn .2s ease;}
.modal{background:#fff;border-radius:13px;width:100%;overflow:hidden;animation:popIn .3s cubic-bezier(.34,1.56,.64,1);box-shadow:0 24px 70px rgba(0,0,0,.3);max-height:92vh;overflow-y:auto;}
.modal-hdr{background:#0F0E0C;padding:15px 20px;border-bottom:2px solid #C9A84C;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;}
.modal-ttl{font-family:'Cormorant Garamond',serif;color:#C9A84C;font-size:17px;}
.modal-close{background:transparent;border:1px solid rgba(201,168,76,.4);color:#C9A84C;width:26px;height:26px;border-radius:50%;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;transition:all .18s;}
.modal-close:hover{background:#C9A84C;color:#0F0E0C;}
.modal-body{padding:18px 20px;}

/* NOTIF */
.ntabs{display:flex;gap:6px;margin-bottom:14px;}
.ntab{padding:6px 14px;border-radius:7px;border:2px solid rgba(0,0,0,.08);font-size:11px;font-weight:600;cursor:pointer;background:#fff;font-family:'Outfit',sans-serif;transition:all .18s;}
.ntab.on{border-color:#C9A84C;background:#FBF3E0;}
.email-shell{border:1px solid rgba(0,0,0,.1);border-radius:9px;overflow:hidden;}
.email-bar{background:#F1F3F4;padding:7px 12px;display:flex;align-items:center;gap:5px;}
.edot{width:9px;height:9px;border-radius:50%;}
.email-meta{background:#fff;padding:10px 14px;border-bottom:1px solid rgba(0,0,0,.07);}
.emrow{display:flex;gap:6px;font-size:10px;margin-bottom:3px;}
.emlbl{color:#6B6560;min-width:30px;font-weight:500;}
.email-hdr2{background:#0F0E0C;padding:18px;text-align:center;}
.email-logo2{font-family:'Cormorant Garamond',serif;font-size:17px;color:#C9A84C;letter-spacing:2px;}
.email-cnt{padding:16px 20px;background:#fff;}
.email-locked-box{background:#F7F4EF;border-radius:8px;padding:12px;text-align:center;margin:10px 0;}
.email-cta2{display:block;width:fit-content;margin:0 auto;background:#0F0E0C;color:#C9A84C;padding:9px 22px;border-radius:7px;font-size:11px;font-weight:700;text-decoration:none;font-family:'Outfit',sans-serif;}
.email-trust2{display:flex;align-items:center;gap:5px;font-size:10px;color:#166534;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:7px;padding:6px 10px;margin:10px 0;}
.email-footer2{background:#F1F0EE;padding:10px 18px;text-align:center;font-size:9px;color:#9A9089;line-height:1.8;}
.wa-shell{background:#ECE5DD;border-radius:9px;overflow:hidden;}
.wa-top{background:#128C7E;padding:9px 12px;display:flex;align-items:center;gap:8px;}
.wa-av{width:30px;height:30px;border-radius:50%;background:#C9A84C;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:10px;color:#0F0E0C;flex-shrink:0;}
.wa-nm{color:#fff;font-weight:600;font-size:11px;}.wa-st{color:rgba(255,255,255,.7);font-size:9px;}
.wa-vf{margin-left:auto;background:rgba(255,255,255,.15);color:#fff;font-size:8px;font-weight:600;padding:2px 6px;border-radius:10px;}
.wa-body{padding:11px;min-height:100px;}
.wa-bubble{background:#fff;border-radius:0 9px 9px 9px;padding:8px 11px;max-width:88%;box-shadow:0 1px 3px rgba(0,0,0,.1);margin-bottom:5px;}
.wa-txt{font-size:11px;line-height:1.6;color:#111;white-space:pre-wrap;}
.wa-time{font-size:9px;color:#9A9089;text-align:right;margin-top:2px;}
.wa-send{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:46px;margin-top:10px;padding:10px 14px;border-radius:10px;background:#128C7E;color:#fff;font-family:'Outfit',sans-serif;font-size:14px;font-weight:700;text-decoration:none;box-shadow:0 4px 12px rgba(18,140,126,.3);transition:filter .18s,transform .18s;}
.wa-send:hover{filter:brightness(1.08);transform:translateY(-1px);}
.wa-hint{background:rgba(0,0,0,.07);border-radius:7px;padding:7px 10px;margin-top:8px;font-size:10px;color:#555;text-align:center;line-height:1.6;}
.link-row{display:flex;align-items:center;gap:6px;background:#F7F4EF;border-radius:7px;padding:8px 11px;border:1px solid rgba(0,0,0,.08);margin-bottom:10px;}
.link-url{flex:1;font-size:11px;color:#6B6560;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.copy-btn{background:linear-gradient(180deg,#3A352F,#0F0E0C);color:#fff;border:1px solid rgba(255,255,255,.18);padding:5px 10px;border-radius:5px;font-size:10px;font-weight:700;cursor:pointer;font-family:'Outfit',sans-serif;flex-shrink:0;box-shadow:inset 0 1px 0 rgba(255,255,255,.38),0 3px 0 #050504,0 6px 10px rgba(0,0,0,.2);transition:transform .18s,box-shadow .18s,filter .18s;}
.copy-btn.ok{background:#166534;}

/* REPORT */
.report-opts{display:flex;flex-direction:column;gap:6px;margin-bottom:12px;}
.report-opt{padding:10px 12px;border-radius:8px;border:2px solid rgba(0,0,0,.08);cursor:pointer;font-size:12px;background:#fff;transition:all .18s;display:flex;align-items:center;gap:8px;}
.report-opt:hover{border-color:#DC2626;background:#FEF2F2;}
.report-opt.on{border-color:#DC2626;background:#FEF2F2;font-weight:600;}

/* SUCCESS */
.suc-ov{position:fixed;inset:0;background:rgba(15,14,12,.85);display:flex;align-items:center;justify-content:center;z-index:300;animation:fadeIn .25s;}
.suc-box{background:#fff;border-radius:13px;padding:36px 32px;text-align:center;max-width:340px;width:90%;animation:popIn .35s cubic-bezier(.34,1.56,.64,1);}
.suc-ico{font-size:44px;margin-bottom:11px;}
.suc-ttl{font-family:'Cormorant Garamond',serif;font-size:22px;margin-bottom:7px;}
.suc-sub{color:#6B6560;font-size:12px;line-height:1.65;margin-bottom:18px;}

/* RECEIVER PAGE */
.rcv-page{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:76px 16px;position:relative;z-index:1;}
.particles{position:fixed;inset:0;pointer-events:none;z-index:0;overflow:hidden;}
.particle{position:absolute;animation:drift linear infinite;opacity:0;}
.trust-bar{position:fixed;top:0;left:0;right:0;background:#0F0E0C;padding:8px 18px;display:flex;align-items:center;justify-content:center;gap:9px;z-index:100;border-bottom:1px solid rgba(201,168,76,.25);flex-wrap:wrap;}
.tb-txt{font-size:10px;color:#A8A29E;}.tb-txt strong{color:#D6CFC7;}
.tb-vf{display:inline-flex;align-items:center;gap:3px;background:#166534;color:#BBF7D0;font-size:9px;font-weight:600;padding:2px 7px;border-radius:20px;}
.tb-back{background:transparent;border:1px solid rgba(201,168,76,.3);color:#A8A29E;padding:3px 9px;border-radius:5px;font-size:10px;cursor:pointer;font-family:'Outfit',sans-serif;}
.tb-back:hover{color:#C9A84C;border-color:#C9A84C;}
.sndr-card{background:#fff;border-radius:11px;padding:10px 14px;display:flex;align-items:center;gap:10px;max-width:410px;width:100%;margin-bottom:13px;border:1px solid rgba(0,0,0,.08);box-shadow:0 2px 10px rgba(0,0,0,.06);animation:fadeUp .45s ease;}
.sndr-av{width:34px;height:34px;border-radius:50%;flex-shrink:0;background:linear-gradient(135deg,#C9A84C,#8B5E1A);display:flex;align-items:center;justify-content:center;font-size:12px;color:#fff;font-weight:700;}
.sndr-name{font-size:12px;font-weight:600;}.sndr-co{font-size:10px;color:#6B6560;margin-top:1px;}
.sndr-ok{font-size:11px;color:#16A34A;font-weight:600;margin-left:auto;white-space:nowrap;}
.rcv-card{max-width:410px;width:100%;animation:fadeUp .45s .07s ease;}
.lk-wrap{background:#fff;border-radius:13px;overflow:hidden;box-shadow:0 8px 34px rgba(0,0,0,.1);border:1px solid rgba(0,0,0,.07);}
.lk-top{background:#0F0E0C;padding:26px 20px 22px;text-align:center;position:relative;}
.lk-top::after{content:'';position:absolute;bottom:-1px;left:0;right:0;height:20px;background:#fff;border-radius:20px 20px 0 0;}
.lk-ring{width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,.07);border:2px solid rgba(201,168,76,.45);display:flex;align-items:center;justify-content:center;font-size:22px;margin:0 auto 12px;animation:pulseLock 2.5s ease-in-out infinite;}
.lk-label{font-size:9px;letter-spacing:3px;text-transform:uppercase;color:#C9A84C;margin-bottom:4px;font-weight:600;}
.lk-name{font-family:'Cormorant Garamond',serif;font-size:24px;color:#fff;font-weight:600;}
.lk-body{padding:16px 18px 18px;}
.lk-msg{font-size:12px;color:#6B6560;text-align:center;line-height:1.7;margin-bottom:14px;}
.lk-msg strong{color:#0F0E0C;}
.cd-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-bottom:12px;}
.cd-cell{background:#F7F4EF;border-radius:7px;padding:9px 3px;text-align:center;border:1px solid rgba(0,0,0,.06);}
.cd-n{font-family:'Cormorant Garamond',serif;font-size:24px;font-weight:700;line-height:1;}
.cd-l{font-size:8px;color:#6B6560;text-transform:uppercase;letter-spacing:1px;margin-top:3px;font-weight:500;}
.open-row{display:flex;align-items:center;justify-content:center;gap:5px;padding:8px 10px;background:#F7F4EF;border-radius:7px;font-size:10px;color:#6B6560;border:1px dashed rgba(0,0,0,.1);}
.open-row strong{color:#0F0E0C;}
.safe-row{margin-top:11px;padding:9px 11px;background:#F0FDF4;border-radius:7px;border:1px solid #BBF7D0;display:flex;gap:7px;align-items:flex-start;}
.safe-ico{font-size:11px;flex-shrink:0;margin-top:1px;}.safe-txt{font-size:10px;color:#166534;line-height:1.6;}
.safe-txt strong{font-weight:600;}
.op-wrap{background:#fff;border-radius:13px;overflow:hidden;box-shadow:0 8px 42px rgba(0,0,0,.12);border:1px solid rgba(0,0,0,.07);animation:popIn .5s cubic-bezier(.34,1.56,.64,1);}
.op-top{padding:22px 18px 16px;text-align:center;position:relative;}
.op-top::after{content:'';position:absolute;bottom:0;left:18px;right:18px;height:1px;background:rgba(0,0,0,.07);}
.op-emoji{font-size:42px;display:block;margin-bottom:9px;animation:bounceIn .5s .3s cubic-bezier(.34,1.56,.64,1) both;}
.op-to{font-size:9px;letter-spacing:2px;text-transform:uppercase;color:#6B6560;margin-bottom:3px;font-weight:500;}
.op-name{font-family:'Cormorant Garamond',serif;font-size:26px;font-weight:600;line-height:1.15;}
.op-lbl{display:inline-block;margin-top:6px;font-size:10px;font-weight:600;padding:3px 10px;border-radius:20px;}
.op-body{padding:16px 18px 20px;}
.from-row{display:flex;align-items:center;gap:8px;margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid rgba(0,0,0,.07);}
.from-av{width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#C9A84C,#8B5E1A);display:flex;align-items:center;justify-content:center;font-size:10px;color:#fff;font-weight:700;flex-shrink:0;}
.from-lbl{font-size:9px;color:#6B6560;text-transform:uppercase;letter-spacing:.8px;}.from-nm{font-size:12px;font-weight:600;}
.op-msg{font-family:'Cormorant Garamond',serif;font-size:16px;line-height:1.8;color:#2C2825;white-space:pre-wrap;animation:fadeUp .5s .4s ease both;}
.op-foot{margin-top:14px;padding-top:13px;border-top:1px solid rgba(0,0,0,.07);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:10px;color:#6B6560;}
.share-b{background:#0F0E0C;color:#fff;border:none;padding:5px 12px;border-radius:6px;font-size:10px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;}
.report-b{background:#FEF2F2;color:#DC2626;border:1px solid #FECACA;padding:5px 12px;border-radius:6px;font-size:10px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;}
.opening-pg{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:32px;}
.opening-ico{font-size:60px;animation:bobble 1.2s ease-in-out infinite;margin-bottom:16px;}
.opening-ttl{font-family:'Cormorant Garamond',serif;font-size:22px;color:#0F0E0C;}
.opening-sub{font-size:11px;color:#6B6560;margin-top:5px;}
.empty{text-align:center;padding:44px 16px;color:#6B6560;}
.empty-ico{font-size:36px;margin-bottom:10px;}.empty-txt{font-size:12px;line-height:1.65;}

/* ABOUT PAGE */
.about-hero{background:linear-gradient(160deg,#0F0E0C 0%,#1E1A14 55%,#2C2010 100%);padding:64px 20px 56px;text-align:center;position:relative;overflow:hidden;}
.about-hero::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 50% -20%,rgba(201,168,76,.18) 0%,transparent 65%);}
.hero-tag{display:inline-flex;align-items:center;gap:7px;background:rgba(201,168,76,.12);border:1px solid rgba(201,168,76,.3);color:#C9A84C;font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;padding:5px 14px;border-radius:30px;margin-bottom:22px;}
.hero-h1{font-family:'Cormorant Garamond',serif;font-size:clamp(32px,6vw,60px);color:#F7F4EF;line-height:1.1;margin-bottom:14px;}
.hero-h1 em{color:#C9A84C;font-style:italic;}
.hero-p{font-size:14px;color:#A8A29E;max-width:500px;margin:0 auto 28px;line-height:1.75;font-weight:300;}
.hero-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;}
.btn-hp{background:linear-gradient(180deg,#F4DD8D 0%,#D5B451 48%,#A97D22 100%);color:#0F0E0C;border:1px solid #F8E9AE;padding:12px 26px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;font-family:'Outfit',sans-serif;transition:transform .18s,box-shadow .18s,filter .18s;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),inset 0 -2px 0 rgba(98,68,8,.2),0 5px 0 #785718,0 10px 20px rgba(75,51,6,.25);text-shadow:0 1px 0 rgba(255,255,255,.4);}
.btn-hp:hover{filter:brightness(1.08);transform:translateY(-2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 7px 0 #785718,0 14px 24px rgba(75,51,6,.3);}
.btn-hp:active,.btn-accent:active,.btn-sm:active,.copy-btn:active{transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 1px 0 rgba(0,0,0,.6),0 4px 8px rgba(0,0,0,.18);}
.btn-hg{background:transparent;color:#C9A84C;border:1.5px solid rgba(201,168,76,.4);padding:12px 26px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .22s;}
.btn-hg:hover{border-color:#C9A84C;background:rgba(201,168,76,.08);}
.hero-cap{font-size:70px;animation:heroFloat 3s ease-in-out infinite;display:block;margin:32px auto 0;}

.sec-lbl{font-size:10px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#C9A84C;text-align:center;margin-bottom:10px;}
.sec-ttl{font-family:'Cormorant Garamond',serif;font-size:32px;text-align:center;margin-bottom:8px;}
.sec-sub{font-size:13px;color:#6B6560;text-align:center;margin-bottom:36px;max-width:440px;margin-left:auto;margin-right:auto;line-height:1.7;}

.how-sec{padding:52px 20px;background:#F7F4EF;}
.how-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;max-width:820px;margin:0 auto;}
.how-card{text-align:center;padding:20px 13px;background:#fff;border-radius:13px;border:1px solid rgba(0,0,0,.07);box-shadow:0 2px 10px rgba(0,0,0,.04);}
.how-num{width:32px;height:32px;border-radius:50%;background:#C9A84C;color:#0F0E0C;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;margin:0 auto 11px;}
.how-ico{font-size:24px;margin-bottom:8px;}
.how-ttl{font-weight:700;font-size:13px;margin-bottom:5px;}
.how-txt{font-size:11px;color:#6B6560;line-height:1.65;}

.feat-sec{padding:52px 20px;background:#0F0E0C;}
.feat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:13px;max-width:820px;margin:0 auto;}
.feat-card{background:rgba(255,255,255,.04);border:1px solid rgba(201,168,76,.14);border-radius:13px;padding:20px 16px;}
.feat-ico{font-size:26px;margin-bottom:10px;}
.feat-ttl{font-family:'Cormorant Garamond',serif;font-size:16px;color:#E8D5A3;margin-bottom:5px;}
.feat-txt{font-size:11px;color:#9A9089;line-height:1.7;}

.price-sec{padding:52px 20px;background:#F7F4EF;}
.price-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;max-width:700px;margin:0 auto;}
.price-grid.two{grid-template-columns:repeat(auto-fit,minmax(240px,1fr));max-width:560px;}
.price-card{background:#fff;border-radius:14px;padding:24px 18px;border:2px solid rgba(0,0,0,.08);text-align:center;position:relative;box-shadow:0 3px 14px rgba(0,0,0,.06);}
.price-card.pop{border-color:#C9A84C;transform:scale(1.03);}
.pop-badge{position:absolute;top:-11px;left:50%;transform:translateX(-50%);background:#C9A84C;color:#0F0E0C;font-size:9px;font-weight:700;padding:3px 12px;border-radius:20px;white-space:nowrap;}
.price-name{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;color:#6B6560;margin-bottom:8px;}
.price-amt{font-family:'Cormorant Garamond',serif;font-size:32px;font-weight:700;margin-bottom:3px;}
.price-per{font-size:11px;color:#9A9089;margin-bottom:16px;}
.price-feats{text-align:left;margin-bottom:18px;}
.price-feat{font-size:11px;color:#444;padding:4px 0;border-bottom:1px solid rgba(0,0,0,.05);display:flex;align-items:center;gap:6px;}
.price-feat:last-child{border:none;}

.trust-sec{padding:44px 20px;background:#1A1714;text-align:center;}
.trust-row{display:flex;align-items:center;justify-content:center;gap:26px;flex-wrap:wrap;margin-top:22px;}
.trust-item{display:flex;align-items:center;gap:7px;color:#9A9089;font-size:12px;}

.footer{background:#0F0E0C;border-top:1px solid rgba(201,168,76,.14);padding:28px 20px;text-align:center;}
.footer-logo{font-family:'Cormorant Garamond',serif;font-size:18px;color:#C9A84C;letter-spacing:1.5px;margin-bottom:7px;}
.footer-logo span{color:#D6CFC7;font-style:italic;}
.footer-txt{font-size:11px;color:#6B6560;line-height:1.7;margin-bottom:12px;}
.footer-links{display:flex;gap:16px;justify-content:center;flex-wrap:wrap;}
.footer-link{font-size:11px;color:#9A9089;cursor:pointer;transition:color .18s;}
.footer-link:hover{color:#C9A84C;}

/* ADMIN */
.admin-login-pg{min-height:100vh;background:#111827;display:flex;align-items:center;justify-content:center;padding:20px;}
.login-card{background:#1F2937;border:1px solid #374151;border-radius:14px;padding:36px 30px;max-width:360px;width:100%;text-align:center;animation:popIn .4s cubic-bezier(.34,1.56,.64,1);}
.login-ico{font-size:40px;margin-bottom:14px;}
.login-ttl{font-family:'Cormorant Garamond',serif;font-size:22px;color:#F9FAFB;margin-bottom:5px;}
.login-sub{font-size:11px;color:#6B7280;margin-bottom:20px;line-height:1.6;}
.login-inp{width:100%;padding:10px 13px;border:1.5px solid #374151;border-radius:8px;background:#111827;color:#F9FAFB;font-size:13px;font-family:'Outfit',sans-serif;outline:none;margin-bottom:9px;transition:border-color .18s;}
.login-inp:focus{border-color:#6B7280;background:#FFFFFF;color:#111827;}
.link-daftar{color:#C9A84C;cursor:pointer;font-weight:600;text-decoration:underline;}
.link-daftar:hover{color:#E3C66C;}
.login-inp:disabled{opacity:.6;cursor:not-allowed;}
.login-inp:-webkit-autofill,.login-inp:-webkit-autofill:hover,.login-inp:-webkit-autofill:focus{-webkit-text-fill-color:#111827 !important;-webkit-box-shadow:0 0 0 1000px #FFFFFF inset !important;caret-color:#111827;}
.login-show{width:100%;padding:8px 10px;margin-bottom:12px;background:linear-gradient(180deg,#334155,#1E293B);color:#E5E7EB;border:1px solid #64748B;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;font-family:'Outfit',sans-serif;transition:transform .18s,box-shadow .18s,filter .18s;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 3px 0 #0B1220,0 7px 12px rgba(0,0,0,.22);}
.login-show:hover{filter:brightness(1.12);transform:translateY(-1px);}
.login-btn{width:100%;padding:11px;background:linear-gradient(180deg,#64748B 0%,#475569 48%,#273449 100%);color:#F9FAFB;border:1px solid #8190A5;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;font-family:'Outfit',sans-serif;transition:transform .18s,box-shadow .18s,filter .18s;box-shadow:inset 0 1px 0 rgba(255,255,255,.42),inset 0 -2px 0 rgba(0,0,0,.24),0 5px 0 #172033,0 10px 18px rgba(0,0,0,.3);text-shadow:0 1px 1px rgba(0,0,0,.7);}
.login-btn:hover{filter:brightness(1.12);transform:translateY(-2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 7px 0 #172033,0 14px 22px rgba(0,0,0,.34);}
.login-btn:active,.login-show:active{transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 1px 0 #172033,0 4px 8px rgba(0,0,0,.25);}
.login-err{background:#450a0a;border:1px solid #991b1b;color:#fca5a5;font-size:11px;padding:8px 12px;border-radius:7px;margin-top:9px;animation:fadeIn .25s ease;}
.login-hint{margin-top:14px;font-size:10px;color:#4B5563;line-height:1.6;}

/* LOGIN PENGIRIM (Elegant & Premium) */
/* Foto latar: taruh gambar di public/ lalu ganti none menjadi url('/login-bg.jpg') */
.sender-gate{--gate-photo:none;--cm-bg:#080D14;--cm-navy:#0B1420;--cm-gold:#D9A441;--cm-gold-light:#F5CD72;--cm-gold-soft:#E9B956;--cm-cream:#FFF7E7;--cm-text:#F7F2E8;--cm-muted:#B8B5B0;--cm-border-gold:rgba(225,171,70,.85);position:relative;overflow:hidden;padding:40px 16px;background:var(--cm-bg);}
.gate-bg{position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse 60% 55% at 50% 50%,rgba(8,13,20,.75),transparent 70%),radial-gradient(ellipse at 50% 50%,transparent 45%,rgba(3,5,9,.85) 100%),var(--gate-photo) center/cover no-repeat,radial-gradient(circle at 6% 28%,rgba(245,190,95,.42),transparent 20%),radial-gradient(ellipse at 18% 62%,rgba(217,164,65,.22),transparent 36%),radial-gradient(ellipse at 22% 95%,rgba(140,90,35,.35),transparent 40%),radial-gradient(ellipse at 84% 72%,rgba(233,185,86,.24),transparent 34%),radial-gradient(circle at 97% 45%,rgba(245,205,114,.2),transparent 18%),radial-gradient(ellipse at 45% -10%,rgba(245,205,114,.2),transparent 42%),linear-gradient(160deg,#1A130B 0%,#0B1420 48%,#080D14 70%,#17110A 100%);}
.gate-bokeh{position:absolute;inset:0;z-index:0;pointer-events:none;filter:blur(3px);opacity:.9;background:radial-gradient(circle at 70% 24%,rgba(255,214,140,.45) 0 6px,transparent 9px),radial-gradient(circle at 76% 14%,rgba(255,214,140,.3) 0 14px,transparent 18px),radial-gradient(circle at 93% 30%,rgba(255,214,140,.38) 0 11px,transparent 15px),radial-gradient(circle at 88% 58%,rgba(255,214,140,.3) 0 8px,transparent 11px),radial-gradient(circle at 97% 88%,rgba(255,214,140,.45) 0 18px,transparent 23px),radial-gradient(circle at 72% 92%,rgba(255,214,140,.35) 0 9px,transparent 12px),radial-gradient(circle at 18% 6%,rgba(255,214,140,.3) 0 7px,transparent 10px),radial-gradient(circle at 4% 52%,rgba(255,214,140,.35) 0 10px,transparent 14px),radial-gradient(circle at 30% 97%,rgba(255,214,140,.4) 0 8px,transparent 11px);}
.gate-clock{position:absolute;left:-6%;top:6%;width:min(44vw,640px);height:auto;z-index:0;pointer-events:none;opacity:.5;}
.gate-quote{position:absolute;right:4%;top:11%;z-index:0;pointer-events:none;font-family:'Great Vibes',cursive;font-size:40px;line-height:1.3;color:var(--cm-gold-soft);transform:rotate(-12deg);text-shadow:0 2px 14px rgba(0,0,0,.6);}
.gate-quote svg{display:block;margin:4px 0 0 110px;}
.sender-gate .login-card{position:relative;z-index:1;max-width:580px;padding:48px 52px 40px;border-radius:24px;background:linear-gradient(145deg,rgba(29,22,15,.90),rgba(5,12,19,.95));border:1px solid rgba(229,177,75,.85);box-shadow:0 28px 70px rgba(0,0,0,.48),0 0 40px rgba(211,155,51,.08);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);animation:gateIn .35s ease-out both;}
@keyframes gateIn{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:none;}}
.gate-logo{width:250px;height:222px;margin:0 auto 30px;background:#FFFDF8;border-radius:16px;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:0 12px 30px rgba(0,0,0,.35);}
.gate-logo img{width:306px;height:306px;flex-shrink:0;}
.sender-gate .login-ttl{font-family:'Playfair Display','Cormorant Garamond',Georgia,serif;font-size:52px;font-weight:500;color:var(--cm-text);margin-bottom:12px;line-height:1.1;}
.sender-gate .login-ttl em{color:var(--cm-gold-soft);font-style:normal;}
.sender-gate .login-sub{font-size:17px;color:var(--cm-muted);margin-bottom:30px;line-height:1.55;}
.gate-inp-wrap{position:relative;}
.gate-inp-ico{position:absolute;left:22px;top:50%;transform:translateY(-50%);color:var(--cm-text);pointer-events:none;display:flex;}
.sender-gate .login-inp{padding:16px 20px;border-radius:15px;background:rgba(5,10,16,.72);border:1px solid rgba(225,171,70,.55);color:var(--cm-text);font-size:16px;margin-bottom:16px;outline:none;transition:border-color .18s,box-shadow .18s;}
.sender-gate .gate-inp-wrap .login-inp{height:70px;padding-left:58px;font-size:18px;}
.sender-gate .login-inp::placeholder{color:var(--cm-muted);}
.sender-gate .login-inp:focus,.sender-gate .login-inp:focus-visible{outline:none;border-color:var(--cm-gold-light);background:rgba(5,10,16,.85);color:var(--cm-text);box-shadow:0 0 0 3px rgba(245,205,114,.14);}
.sender-gate .login-inp option{background:var(--cm-navy);color:var(--cm-text);}
.sender-gate .login-inp:-webkit-autofill,.sender-gate .login-inp:-webkit-autofill:hover,.sender-gate .login-inp:-webkit-autofill:focus{-webkit-text-fill-color:#F7F2E8 !important;-webkit-box-shadow:0 0 0 1000px #0A1119 inset !important;caret-color:#F7F2E8;}
.sender-gate .login-show{height:60px;padding:0 16px;margin-bottom:18px;border-radius:14px;background:rgba(8,13,20,.8);border:1px solid rgba(225,171,70,.5);color:var(--cm-text);font-size:18px;font-weight:600;box-shadow:none;transition:background .18s,border-color .18s;}
.sender-gate .login-show:hover{filter:none;transform:none;background:rgba(20,26,34,.9);border-color:rgba(225,171,70,.75);}
.sender-gate .login-show:active{transform:none;box-shadow:none;}
.sender-gate .login-btn{min-height:72px;padding:14px;border-radius:15px;background:linear-gradient(180deg,#F8D67E 0%,#E7AE45 100%);border:none;color:#111820;font-size:22px;font-weight:700;text-shadow:none;box-shadow:0 10px 28px rgba(217,164,65,.28);transition:transform .18s,box-shadow .18s;}
.sender-gate .login-btn:hover{filter:none;transform:translateY(-1px);box-shadow:0 14px 34px rgba(217,164,65,.38);}
.sender-gate .login-btn:active{transform:translateY(0);box-shadow:0 8px 22px rgba(217,164,65,.28);}
.sender-gate .login-btn:disabled{opacity:.6;cursor:not-allowed;transform:none;}
.sender-gate .login-hint{margin-top:26px;font-size:17px;color:var(--cm-muted);}
.sender-gate .link-daftar{color:var(--cm-gold-soft);text-decoration-thickness:1px;text-underline-offset:4px;}
.sender-gate .link-daftar:hover{color:var(--cm-gold-light);}
/* LOGIN ADMIN — versi terang mengikuti gambar referensi (khusus halaman Akses Admin) */
.axl-lux{--ax-navy:#18284A;--ax-gold:#D4A437;--ax-champ:#F5D68A;--ax-hi:#FFF0BD;--ax-text:#18284A;--ax-muted:#4B5568;min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:32px 16px;background:radial-gradient(ellipse at 80% 0%,rgba(245,214,138,.35),transparent 45%),radial-gradient(ellipse at 10% 100%,rgba(24,40,74,.10),transparent 50%),linear-gradient(180deg,#F7F5F0 0%,#ECEFF4 100%);font-family:'Outfit',sans-serif;}
.axl-card{position:relative;width:100%;max-width:480px;border-radius:30px;padding:44px 40px 104px;overflow:hidden;border:1.5px solid transparent;background:radial-gradient(ellipse at 0% 0%,rgba(226,232,242,.9),transparent 45%) padding-box,radial-gradient(ellipse at 100% 75%,rgba(226,232,242,.7),transparent 40%) padding-box,linear-gradient(180deg,#FFFFFF 0%,#FBFBFD 60%,#F6F7FA 100%) padding-box,linear-gradient(140deg,var(--ax-champ) 0%,var(--ax-gold) 30%,#E9D29A 55%,var(--ax-gold) 80%,var(--ax-champ) 100%) border-box;box-shadow:0 0 0 6px rgba(255,255,255,.6),0 24px 60px rgba(24,40,74,.16),0 0 40px rgba(212,164,55,.18);animation:admIn .35s ease-out both;}
.axl-card::before{content:"";position:absolute;left:12%;right:12%;top:-1px;height:2px;background:linear-gradient(90deg,transparent,var(--ax-hi),transparent);opacity:.9;pointer-events:none;}
.axl-wave-top{position:absolute;top:0;right:0;width:62%;height:auto;pointer-events:none;}
.axl-wave-bot{position:absolute;left:0;bottom:0;width:100%;height:92px;pointer-events:none;}
.axl-dots{display:none;}
.axl-in{position:relative;z-index:1;display:flex;flex-direction:column;align-items:stretch;}
.axl-brand{align-self:center;width:220px;height:194px;margin-bottom:22px;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:22px;}
.axl-brand img{width:270px;height:270px;flex-shrink:0;max-width:none;mix-blend-mode:multiply;}
.axl-title-row{display:flex;align-items:center;gap:14px;margin-bottom:14px;}
.axl-line{flex:1;height:1.5px;background:linear-gradient(90deg,transparent,var(--ax-gold));}
.axl-line.r{background:linear-gradient(90deg,var(--ax-gold),transparent);}
.axl-badge{position:relative;display:inline-flex;align-items:center;gap:10px;padding:10px 26px;border-radius:999px;overflow:hidden;border:1.5px solid transparent;background:linear-gradient(180deg,#FFFBEF 0%,#FBEFCF 100%) padding-box,linear-gradient(135deg,var(--ax-hi),var(--ax-gold) 50%,var(--ax-champ)) border-box;box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 6px 18px rgba(212,164,55,.22);white-space:nowrap;}
.axl-badge::after{content:"";position:absolute;left:8%;right:8%;top:0;height:46%;border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.7),transparent);pointer-events:none;}
.axl-badge svg{position:relative;z-index:1;flex-shrink:0;filter:drop-shadow(0 1px 2px rgba(180,130,40,.35));}
.axl-badge h1{position:relative;z-index:1;margin:0;font-family:'Outfit',sans-serif;font-size:30px;font-weight:700;line-height:1.1;color:var(--ax-navy);}
.axl-badge h1 em{font-style:normal;background:linear-gradient(180deg,#E7B94E 0%,var(--ax-gold) 55%,#B5862A 100%);-webkit-background-clip:text;background-clip:text;color:transparent;}
.axl-sub{text-align:center;font-size:16px;line-height:1.55;color:var(--ax-muted);margin-bottom:26px;}
.axl-field{position:relative;margin-bottom:14px;}
.axl-field svg{position:absolute;left:20px;top:50%;transform:translateY(-50%);color:var(--ax-navy);pointer-events:none;}
.axl-inp{width:100%;height:62px;padding:0 18px 0 56px;border-radius:16px;border:1.5px solid #C9D0DC;background:linear-gradient(180deg,#FFFFFF 0%,#F6F8FB 100%);box-shadow:inset 0 1px 2px rgba(24,40,74,.05),0 2px 6px rgba(24,40,74,.05);color:var(--ax-navy);font-family:'Outfit',sans-serif;font-size:16px;outline:none;transition:border-color .18s,box-shadow .18s;}
.axl-inp::placeholder{color:#6B7486;}
.axl-inp:focus,.axl-inp:focus-visible{border-color:var(--ax-gold);box-shadow:0 0 0 3px rgba(212,164,55,.2),0 2px 10px rgba(212,164,55,.18);}
.axl-inp:disabled{opacity:.65;}
.axl-inp:-webkit-autofill,.axl-inp:-webkit-autofill:hover,.axl-inp:-webkit-autofill:focus{-webkit-text-fill-color:#18284A !important;-webkit-box-shadow:0 0 0 1000px #FFFFFF inset !important;caret-color:#18284A;}
.axl-show{position:relative;width:100%;height:56px;margin-bottom:20px;border-radius:16px;border:1.5px solid #D7DCE5;background:linear-gradient(180deg,#FFFFFF 0%,#F4F6F9 100%);box-shadow:inset 0 1px 0 #fff,0 2px 6px rgba(24,40,74,.06);color:var(--ax-navy);font-family:'Outfit',sans-serif;font-size:17px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;transition:border-color .18s,background .18s,transform .12s;}
.axl-show:hover{border-color:rgba(212,164,55,.6);background:linear-gradient(180deg,#FFFFFF 0%,#FBF6EA 100%);}
.axl-show:active{transform:translateY(1px);}
.axl-btn{position:relative;overflow:hidden;width:100%;min-height:66px;border-radius:18px;border:1px solid rgba(255,240,189,.9);background:linear-gradient(180deg,#FBE3A0 0%,var(--ax-champ) 18%,#E4B44C 55%,var(--ax-gold) 80%,#C8952F 100%);color:#121826;font-family:'Outfit',sans-serif;font-size:23px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.85),inset 0 -3px 6px rgba(150,104,24,.3),0 12px 26px rgba(212,164,55,.32);transition:transform .18s,box-shadow .18s,filter .18s;}
.axl-btn::before{content:"";position:absolute;left:0;right:0;top:0;height:48%;background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,0));pointer-events:none;}
.axl-btn::after{content:"";position:absolute;top:0;bottom:0;width:38%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-18deg);transition:left .55s ease;pointer-events:none;}
.axl-btn:hover{transform:translateY(-1px);filter:brightness(1.03);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 -3px 6px rgba(150,104,24,.3),0 16px 32px rgba(212,164,55,.4);}
.axl-btn:hover::after{left:120%;}
.axl-btn:active{transform:translateY(1px);box-shadow:inset 0 2px 6px rgba(150,104,24,.4),0 6px 14px rgba(212,164,55,.25);}
.axl-btn:disabled{opacity:.7;cursor:not-allowed;transform:none;filter:saturate(.8);}
.axl-btn span,.axl-btn svg{position:relative;z-index:1;}
.axl-err{margin-top:12px;padding:10px 14px;border-radius:12px;background:#FEF2F2;border:1px solid #FECACA;color:#B42318;font-size:14px;text-align:center;}
.axl-note{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:26px;text-align:left;}
.axl-note-ico{width:50px;height:50px;flex-shrink:0;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--ax-gold);background:radial-gradient(circle at 35% 30%,#FFF6DC,#F8E6B8);box-shadow:0 4px 12px rgba(212,164,55,.2);}
.axl-note p{margin:0;font-size:15px;line-height:1.55;color:var(--ax-muted);}
@keyframes admIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:none;}}
@media(max-width:520px){.axl-lux{padding:20px 14px;}.axl-card{padding:32px 20px 86px;border-radius:24px;}.axl-wave-bot{height:74px;}.axl-brand{width:176px;height:156px;margin-bottom:18px;}.axl-brand img{width:216px;height:216px;}.axl-title-row{gap:8px;}.axl-badge{padding:9px 18px;gap:8px;}.axl-badge h1{font-size:25px;}.axl-sub{font-size:14px;margin-bottom:20px;}.axl-inp{height:56px;font-size:15px;}.axl-show{height:50px;font-size:15px;}.axl-btn{min-height:58px;font-size:20px;}.axl-note{margin-top:20px;}.axl-note p{font-size:14px;}}
@media(max-width:360px){.axl-line{display:none;}.axl-badge h1{font-size:22px;}}
@media(max-height:640px){.axl-lux{align-items:flex-start;}}
@media(prefers-reduced-motion:reduce){.axl-card{animation:none;}.axl-btn,.axl-btn::after,.axl-show,.axl-inp{transition:none;}.axl-btn:hover{transform:none;}}
@media(max-width:1180px){.gate-quote{display:none;}.gate-clock{opacity:.3;}}
@media(max-width:768px){.sender-gate{padding:24px 16px;}.sender-gate .login-card{width:100%;max-width:none;padding:28px 24px 26px;}.sender-gate .login-ttl{font-size:36px;}.sender-gate .login-sub{font-size:15px;margin-bottom:24px;}.gate-logo{width:196px;height:174px;margin-bottom:22px;}.gate-logo img{width:240px;height:240px;}.sender-gate .gate-inp-wrap .login-inp{height:58px;font-size:14px;padding-left:48px;padding-right:12px;}.gate-inp-ico{left:18px;}.sender-gate .login-show{height:52px;font-size:16px;}.sender-gate .login-btn{min-height:58px;font-size:19px;}.sender-gate .login-hint{font-size:15px;}.gate-clock{display:none;}.gate-bokeh{opacity:.5;}}
@media(prefers-reduced-motion:reduce){.sender-gate .login-card{animation:none;}.sender-gate .login-btn,.sender-gate .login-btn:hover{transition:none;transform:none;}}
/* DASHBOARD PENGIRIM (Premium) */
.dhdr{--cm-gold:#D7A33C;--cm-gold-2:#F1C761;position:sticky;top:0;z-index:99;height:76px;display:flex;align-items:center;gap:20px;padding:0 max(24px,calc((100% - 1440px)/2 + 56px));background:linear-gradient(180deg,#0E0B07,#080807);border-bottom:1px solid rgba(215,163,60,.55);box-shadow:0 1px 0 rgba(241,199,97,.08),0 8px 24px rgba(0,0,0,.18);}
.d-brand{display:flex;align-items:center;gap:12px;cursor:pointer;flex-shrink:0;background:none;border:none;padding:0;}
.d-brand .hdr-logo{width:46px;height:46px;border-radius:10px;}
.d-brand-t{font-family:'Playfair Display','Cormorant Garamond',serif;font-size:24px;font-weight:500;color:#FFF9EF;}
.d-brand-t em{color:var(--cm-gold-2);font-style:normal;}
.d-nav{flex:1;display:flex;justify-content:center;gap:6px;}
.d-nb{height:44px;padding:0 18px;border-radius:12px;border:1px solid transparent;background:transparent;color:rgba(255,249,239,.72);font-family:'Outfit',sans-serif;font-size:14px;font-weight:500;cursor:pointer;display:flex;align-items:center;gap:8px;transition:color .18s,background .18s,border-color .18s;white-space:nowrap;}
.d-nb:hover{color:#FFF9EF;background:rgba(255,255,255,.04);}
.d-nb.on{color:var(--cm-gold-2);background:rgba(215,163,60,.1);border-color:rgba(215,163,60,.45);box-shadow:0 0 18px rgba(215,163,60,.12);}
.d-right{display:flex;align-items:center;gap:14px;flex-shrink:0;}
.d-credit{height:40px;padding:0 16px;border-radius:20px;display:flex;align-items:center;gap:8px;background:linear-gradient(180deg,#F8D67E,#D7A33C);color:#17130E;font-size:13px;font-weight:700;border:none;}
.d-credit b{font-size:15px;}
.d-ico-btn{position:relative;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,249,239,.14);background:rgba(255,255,255,.03);color:#FFF9EF;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:border-color .18s;}
.d-ico-btn:hover{border-color:rgba(215,163,60,.6);}
.d-badge{position:absolute;top:4px;right:4px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#E85050;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid #0E0B07;}
.d-prof-wrap{position:relative;}
.d-prof{display:flex;align-items:center;gap:10px;height:48px;padding:0 6px 0 4px;border-radius:26px;background:none;border:none;cursor:pointer;color:#FFF9EF;font-family:'Outfit',sans-serif;text-align:left;}
.d-av{overflow:hidden;width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#F1C761,#A87922);color:#17130E;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.d-prof-n{display:block;font-size:14px;font-weight:600;line-height:1.2;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.d-prof-s{display:block;font-size:11px;color:rgba(255,249,239,.55);max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.d-menu-ov{position:fixed;inset:0;z-index:98;}
.d-menu{position:absolute;right:0;top:calc(100% + 10px);z-index:100;min-width:200px;background:#FFFFFF;border:1px solid rgba(173,126,40,.18);border-radius:14px;padding:8px;box-shadow:0 18px 40px rgba(39,28,12,.18);}
.d-menu button{width:100%;height:44px;padding:0 12px;border:none;background:none;border-radius:10px;text-align:left;font-family:'Outfit',sans-serif;font-size:14px;color:#17130E;cursor:pointer;display:flex;align-items:center;gap:10px;}
.d-menu button:hover{background:#FBF3E2;}
.d-menu .d-menu-out{color:#C0392B;}
.d-menu-err{padding:6px 12px;font-size:12px;color:#C0392B;}
.av-pick{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 14px;margin-bottom:14px;border:1px dashed rgba(173,126,40,.4);border-radius:12px;background:#FDF9EF;}
.av-pick-ph{width:56px;height:56px;border-radius:50%;overflow:hidden;flex-shrink:0;background:linear-gradient(135deg,#F1C761,#A87922);color:#17130E;font-weight:700;font-size:17px;display:flex;align-items:center;justify-content:center;border:1.5px solid #D7A33C;}
.av-pick-t{flex:1;min-width:160px;font-size:12px;color:#6B6560;line-height:1.5;}
.av-pick-t strong{display:block;font-size:13px;color:#0F0E0C;}
.av-pick-b{display:flex;gap:8px;flex-wrap:wrap;}
.av-pick-b button{min-height:40px;padding:0 14px;border-radius:9px;font-family:'Outfit',sans-serif;font-size:12px;font-weight:600;cursor:pointer;}
.av-btn{background:#17130E;color:#F1C761;border:none;}
.av-btn-x{background:#fff;color:#C0392B;border:1px solid #F3C4C0;}
.av-err{flex-basis:100%;font-size:12px;color:#C0392B;}

.dash{--cm-gold:#D7A33C;--cm-gold-2:#F1C761;--cm-gold-light:#FFE5A0;--cm-cream:#FFF9EF;--cm-text:#17130E;--cm-muted:#766E65;--cm-green:#1FA86A;--cm-border:rgba(173,126,40,.18);--cm-shadow:0 10px 30px rgba(39,28,12,.07),0 2px 8px rgba(39,28,12,.04);min-height:calc(100vh - 76px);background:radial-gradient(circle at 50% 0%,rgba(223,174,75,.08),transparent 32%),#FBF8F2;color:var(--cm-text);}
.dash-in{max-width:1440px;margin:0 auto;padding:28px 56px 64px;}
.dhero{position:relative;min-height:360px;border-radius:26px;overflow:hidden;border:1px solid rgba(215,163,60,.5);box-shadow:0 22px 50px rgba(39,28,12,.22),0 0 30px rgba(215,163,60,.08);background-color:#0C0905;isolation:isolate;display:flex;align-items:center;margin-bottom:22px;}
.dhero::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(10,7,3,1) 0%,rgba(10,7,3,1) 38%,rgba(10,7,3,.72) 47%,rgba(10,7,3,.15) 66%,rgba(10,7,3,.12) 100%);}
/* Lebar 108%: tepi kanan video (tulisan yang terpotong) sengaja di luar bingkai. */
.dhero-bg{position:absolute;inset:0 0 0 38%;overflow:hidden;pointer-events:none;isolation:isolate;}
.dhero-bg img,.dhero-bg video{position:absolute;left:0;top:0;width:108%;height:100%;max-width:none;object-fit:cover;object-position:0 85%;}
.dhero-bg video{opacity:0;transition:opacity .9s linear;}
.dhero-copy{position:relative;z-index:1;padding:44px 56px;max-width:620px;}
.dhero-eye{font-size:13px;letter-spacing:4px;text-transform:uppercase;color:rgba(255,249,239,.85);margin-bottom:12px;}
.dhero-name{font-family:'Playfair Display','Cormorant Garamond',Georgia,serif;font-size:58px;font-weight:500;line-height:1.08;margin-bottom:16px;background:linear-gradient(180deg,#FFE5A0 0%,#E4B356 55%,#C58E2C 100%);-webkit-background-clip:text;background-clip:text;color:transparent;overflow-wrap:anywhere;}
.dhero-p{font-size:18px;line-height:1.5;color:#FFF9EF;margin-bottom:26px;}
.dhero-btns{display:flex;gap:18px;flex-wrap:wrap;margin-bottom:26px;}
.d-cta{height:58px;padding:0 26px 0 14px;border-radius:14px;display:inline-flex;align-items:center;gap:12px;font-family:'Outfit',sans-serif;font-size:16px;font-weight:700;cursor:pointer;transition:transform .18s,box-shadow .18s;}
.d-cta:hover{transform:translateY(-1px);}
.d-cta:active{transform:translateY(0);}
.d-cta-p{background:linear-gradient(180deg,#F8D67E 0%,#E3AE4A 55%,#C9922F 100%);color:#17130E;border:1px solid rgba(255,229,160,.7);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 10px 24px rgba(215,163,60,.25);}
.d-cta-p:hover{box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 14px 30px rgba(215,163,60,.35);}
.d-cta-plus{width:32px;height:32px;border-radius:50%;background:#17130E;color:#F1C761;display:flex;align-items:center;justify-content:center;}
.d-cta-s{background:#FFF9EF;color:#17130E;border:1px solid #FFF9EF;padding:0 30px;box-shadow:0 8px 20px rgba(0,0,0,.18);}
.d-cta-s:hover{box-shadow:0 12px 26px rgba(0,0,0,.24);}
.dhero-q{font-family:'Cormorant Garamond',serif;font-style:italic;font-size:22px;line-height:1.4;color:rgba(255,249,239,.82);}
.dhero-q::after{content:"";display:block;width:96px;height:1px;margin-top:14px;background:linear-gradient(90deg,#D7A33C,transparent);}

.dstats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;margin-bottom:22px;}
.dstat{display:flex;align-items:center;gap:16px;padding:22px 20px;background:#fff;border:1px solid var(--cm-border);border-radius:18px;box-shadow:var(--cm-shadow);cursor:pointer;text-align:left;font-family:'Outfit',sans-serif;transition:transform .18s,box-shadow .18s;}
.dstat:hover{transform:translateY(-1px);box-shadow:0 14px 34px rgba(39,28,12,.1);}
.d-icirc{width:54px;height:54px;border-radius:50%;background:linear-gradient(135deg,#FBEFD2,#F4DFAE);color:#9A6B18;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.dstat-n{display:block;font-family:'Playfair Display',serif;font-size:34px;font-weight:500;color:#B8862B;line-height:1;}
.dstat-l{display:block;font-size:14px;color:var(--cm-muted);margin-top:4px;}
.d-chev{margin-left:auto;color:#B7AA98;flex-shrink:0;}

.dgrid{display:grid;grid-template-columns:minmax(0,2fr) minmax(320px,1fr);gap:18px;align-items:start;}
.dcol{display:flex;flex-direction:column;gap:18px;min-width:0;}
.dcard{background:#fff;border:1px solid var(--cm-border);border-radius:18px;box-shadow:var(--cm-shadow);padding:24px;}
.dcard-h{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px;}
.dcard-t{font-family:'Playfair Display',serif;font-size:24px;font-weight:500;color:var(--cm-text);}
.dcard-s{font-size:13px;color:var(--cm-muted);margin-top:4px;}
.d-link{background:none;border:none;color:#B8862B;font-family:'Outfit',sans-serif;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;padding:8px 0;min-height:44px;}
.d-link:hover{color:#8A6214;}

.dtoken{background:radial-gradient(ellipse at 100% 0%,rgba(241,199,97,.18),transparent 55%),linear-gradient(135deg,#1B140A,#0B0907);border:1px solid rgba(215,163,60,.45);border-radius:18px;padding:22px 24px;color:#FFF9EF;box-shadow:var(--cm-shadow);}
.dtoken-top{display:flex;align-items:center;gap:16px;margin-bottom:16px;}
.dtoken-coin{width:50px;height:50px;border-radius:50%;background:linear-gradient(135deg,#FFE5A0,#C9922F);color:#3B2708;display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 0 18px rgba(241,199,97,.28);}
.dtoken-l{font-size:16px;font-weight:600;}
.dtoken-h{font-size:12px;color:rgba(255,249,239,.6);margin-top:2px;}
.dtoken-v{margin-left:auto;text-align:right;font-family:'Playfair Display',serif;font-size:32px;color:#F1C761;line-height:1;white-space:nowrap;}
.dtoken-v span{font-family:'Outfit',sans-serif;font-size:14px;color:rgba(255,249,239,.6);}
.dtoken-bar{height:8px;border-radius:4px;background:#2E2211;overflow:hidden;}
.dtoken-fill{height:100%;border-radius:4px;background:linear-gradient(90deg,#C9922F,#F1C761,#FFE5A0);box-shadow:0 0 12px rgba(241,199,97,.5);transition:width .4s;}
.dtoken-fill.empty{background:#E85050;box-shadow:none;}

.drows{display:flex;flex-direction:column;gap:12px;}
.drow{display:flex;align-items:center;gap:16px;min-height:86px;padding:14px 18px;background:#fff;border:1px solid var(--cm-border);border-radius:15px;box-shadow:0 2px 10px rgba(39,28,12,.04);cursor:pointer;transition:border-color .18s,box-shadow .18s;}
.drow:hover{border-color:rgba(215,163,60,.45);box-shadow:0 8px 20px rgba(39,28,12,.07);}
.drow-th{width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0;border:2px solid #F4DFAE;overflow:hidden;}
.drow-th img{width:100%;height:100%;object-fit:cover;display:block;}
.drow-inf{flex:1;min-width:0;}
.drow-cat{font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--cm-muted);}
.drow-name{font-family:'Playfair Display',serif;font-size:18px;color:var(--cm-text);margin:2px 0;}
.drow-prev{font-size:13px;color:var(--cm-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.drow-meta{display:flex;align-items:center;gap:16px;flex-shrink:0;}
.d-status{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px;border-radius:14px;font-size:12px;font-weight:600;white-space:nowrap;}
.d-status.ready{background:#E3F6EC;color:#1FA86A;}
.d-status.wait{background:#FBF1DC;color:#9A6B18;}
.drow-date{font-size:13px;color:var(--cm-muted);white-space:nowrap;min-width:120px;text-align:right;}
.d-kelola{height:44px;padding:0 16px;border-radius:12px;background:#17130E;color:#F1C761;border:none;font-family:'Outfit',sans-serif;font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:8px;white-space:nowrap;}
.d-kelola:hover{background:#2A2115;}
.d-empty{text-align:center;padding:28px 12px;color:var(--cm-muted);font-size:14px;}

.dqa{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
.dqa-i{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-height:118px;padding:16px;border:1px solid var(--cm-border);border-radius:14px;background:#fff;cursor:pointer;text-align:left;font-family:'Outfit',sans-serif;transition:background .18s,border-color .18s;}
.dqa-i:hover{background:#FDF6E8;border-color:rgba(215,163,60,.45);}
.dqa-i .d-icirc{width:42px;height:42px;}
.dqa-t{display:block;font-size:14px;font-weight:600;color:var(--cm-text);line-height:1.25;}
.dqa-h{display:block;font-size:12px;color:var(--cm-muted);margin-top:2px;line-height:1.3;}
.dqa-i .d-chev{position:absolute;top:16px;right:14px;margin:0;}

.dthemes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}
.dtheme{border:1px solid var(--cm-border);border-radius:14px;overflow:hidden;background:#fff;cursor:pointer;text-align:left;padding:0;font-family:'Outfit',sans-serif;transition:border-color .18s,transform .18s;}
.dtheme:hover{border-color:rgba(215,163,60,.5);transform:translateY(-1px);}
.dtheme-img{height:96px;display:flex;align-items:center;justify-content:center;font-size:34px;overflow:hidden;}
.dtheme-img img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .3s;}
.dtheme:hover .dtheme-img img{transform:scale(1.04);}
.dtheme-b{display:block;padding:10px 12px;}
.dtheme-n{display:block;font-size:14px;font-weight:600;color:var(--cm-text);}
.dtheme-c{display:block;font-size:12px;color:var(--cm-muted);margin-top:2px;}

@media(max-width:1200px){.dhdr .d-prof-txt{display:none;}.d-nb{padding:0 12px;}}
@media(max-width:1100px){.dgrid{grid-template-columns:minmax(0,1fr);}.dthemes{grid-template-columns:repeat(4,minmax(0,1fr));}.dash-in{padding:24px 24px 56px;}.dhero-copy{padding:40px;}}
@media(max-width:900px){
.dhdr{height:auto;flex-wrap:wrap;gap:8px 12px;padding:10px 16px 0;}
.d-nav{order:3;flex-basis:100%;justify-content:flex-start;overflow-x:auto;padding-bottom:8px;scrollbar-width:none;}
.d-nav::-webkit-scrollbar{display:none;}
.d-right{margin-left:auto;gap:8px;}
.dstats{grid-template-columns:repeat(2,minmax(0,1fr));}
.dhero::after{background:linear-gradient(90deg,rgba(10,7,3,.95) 0%,rgba(10,7,3,.82) 55%,rgba(10,7,3,.55) 100%);}
.dhero-bg{inset:0;}
.dhero-bg img,.dhero-bg video{object-position:42% center;}
.dash{min-height:auto;}
}
@media(max-width:640px){
.dash-in{padding:16px 16px 48px;}
.d-brand-t{font-size:20px;}
.d-brand .hdr-logo{width:40px;height:40px;}
.d-credit{height:36px;padding:0 12px;font-size:12px;}
.d-credit .d-credit-l{display:none;}.dhdr{gap:8px;}.d-brand{gap:8px;}.d-right{gap:6px;}.d-prof{padding:0;gap:0;}.d-prof>svg{display:none;}.d-ico-btn{width:44px;height:44px;}
.dhero{min-height:0;border-radius:20px;}
.dhero-copy{padding:28px 22px;}
.dhero-eye{font-size:11px;letter-spacing:3px;}
.dhero-name{font-size:38px;}
.dhero-p{font-size:15px;}
.dhero-btns{flex-direction:column;gap:12px;}
.d-cta{width:100%;justify-content:center;height:54px;}
.dhero-q{font-size:18px;}
.dstats{gap:12px;}
.dstat{flex-direction:column;align-items:flex-start;gap:10px;padding:16px;}
.dstat .d-chev{display:none;}
.d-icirc{width:44px;height:44px;}
.dstat-n{font-size:28px;}
.dcard{padding:18px;}
.dcard-t{font-size:22px;}
.drow{flex-wrap:wrap;align-items:flex-start;gap:12px;}
.drow-th{width:46px;height:46px;font-size:20px;}
.drow-inf{flex-basis:calc(100% - 60px);}
.drow-meta{flex-basis:100%;justify-content:space-between;flex-wrap:wrap;gap:10px;}
.drow-date{min-width:0;text-align:left;}
.dqa{grid-template-columns:1fr;}
.dthemes{grid-template-columns:repeat(2,minmax(0,1fr));}
}
@media(prefers-reduced-motion:reduce){.d-cta,.dstat,.dtheme,.dtoken-fill{transition:none;}.d-cta:hover,.dstat:hover,.dtheme:hover{transform:none;}}
/* HALAMAN PENERIMA (Premium) */
.rv-root{min-height:100vh;transition:background .6s;background:radial-gradient(circle at 50% 0%,rgba(223,174,75,.09),transparent 34%),#FBF8F2;}
.rv-page{position:relative;z-index:1;max-width:1000px;margin:0 auto;padding:84px 24px 64px;display:flex;flex-direction:column;gap:18px;}
.rv-sender{display:flex;align-items:center;gap:16px;padding:16px 22px;background:#FFFDF8;border:1px solid rgba(215,163,60,.4);border-radius:20px;box-shadow:0 10px 30px rgba(39,28,12,.07),0 2px 8px rgba(39,28,12,.04);animation:rvIn .3s ease-out both;}
.rv-av{overflow:hidden;width:52px;height:52px;border-radius:50%;flex-shrink:0;background:linear-gradient(135deg,#F1C761,#A87922);color:#17130E;font-weight:700;font-size:17px;display:flex;align-items:center;justify-content:center;}
.rv-av img,.d-av img,.av-pick-ph img{width:100%;height:100%;object-fit:cover;display:block;}
.rv-av:has(img),.d-av:has(img){background:#fff;border:1.5px solid #D7A33C;}
.rv-sname{font-family:'Playfair Display','Cormorant Garamond',serif;font-size:21px;color:#17130E;line-height:1.2;overflow-wrap:anywhere;}
.rv-sco{font-size:14px;color:#766E65;margin-top:2px;overflow-wrap:anywhere;}
.rv-badge{margin-left:auto;flex-shrink:0;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:17px;background:#E3F6EC;color:#168152;border:1px solid #BFE8D2;font-size:14px;font-weight:600;}
.rv-hero{position:relative;min-height:380px;border-radius:24px;overflow:hidden;background:#2E1D0F;border:1px solid rgba(215,163,60,.55);box-shadow:0 24px 54px rgba(39,28,12,.24);display:flex;align-items:center;animation:rvIn .3s .05s ease-out both;}
.rv-hero.locked{background:#0D0A06;}
.rv-hero.opened{min-height:300px;}
.rv-hero-img{position:absolute;right:0;top:0;height:100%;width:auto;max-width:none;display:block;-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 40%);mask-image:linear-gradient(90deg,transparent 0%,#000 40%);}
.rv-hero-ov{position:absolute;inset:0;background:linear-gradient(90deg,rgba(46,29,15,.94) 0%,rgba(46,29,15,.8) 36%,rgba(46,29,15,.12) 66%,rgba(46,29,15,0) 100%);}
.rv-hero.locked .rv-hero-ov{background:linear-gradient(90deg,rgba(10,7,3,.95) 0%,rgba(10,7,3,.82) 36%,rgba(10,7,3,.3) 66%,rgba(10,7,3,.18) 100%);}
.rv-hero-copy{position:relative;z-index:1;padding:44px 52px 64px;max-width:600px;}
.rv-eye{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600;letter-spacing:4px;text-transform:uppercase;color:#F1C761;margin-bottom:14px;}
.rv-eye::after{content:"";width:56px;height:1px;background:linear-gradient(90deg,#D7A33C,transparent);}
.rv-name{font-family:'Playfair Display','Cormorant Garamond',Georgia,serif;font-size:54px;font-weight:500;line-height:1.08;color:#FFF9EF;margin-bottom:14px;overflow-wrap:anywhere;}
.rv-sub{font-size:18px;line-height:1.5;color:rgba(255,249,239,.9);}
.rv-sub strong{color:#FFE5A0;font-weight:600;}
.rv-tag{display:inline-flex;align-items:center;height:30px;padding:0 14px;border-radius:15px;background:rgba(255,249,239,.14);border:1px solid rgba(241,199,97,.5);color:#FFE5A0;font-size:13px;font-weight:600;}
.rv-panel{position:relative;z-index:2;margin:-48px 32px 0;padding:28px;background:#FFFDF8;border:1px solid rgba(173,126,40,.18);border-radius:22px;box-shadow:0 18px 44px rgba(39,28,12,.14),0 2px 8px rgba(39,28,12,.05);display:flex;flex-direction:column;gap:16px;animation:rvIn .3s .1s ease-out both;}
.rv-open{width:100%;min-height:68px;padding:12px 20px;border-radius:15px;background:linear-gradient(180deg,#0B5A36,#063D25);border:1px solid #D7A33C;color:#FFF9EF;font-family:'Outfit',sans-serif;font-size:20px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 10px 24px rgba(6,61,37,.28);transition:transform .18s,box-shadow .18s,filter .18s;}
.rv-open:hover{transform:translateY(-1px);filter:brightness(1.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 14px 30px rgba(6,61,37,.34);}
.rv-open:disabled{opacity:.7;cursor:wait;transform:none;}
.rv-open:active{transform:translateY(0);}
.rv-safe{display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:12px;background:#EEF9F3;border:1px solid #CDEBDB;color:#17694A;font-size:14px;line-height:1.5;}
.rv-safe svg{flex-shrink:0;color:#1FA86A;}
.rv-safe strong{font-weight:600;}
.rv-report{align-self:center;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:10px;background:#FFF6F5;border:1px solid #F3C4C0;color:#C7392F;font-family:'Outfit',sans-serif;font-size:13px;font-weight:600;cursor:pointer;transition:background .18s;}
.rv-report:hover{background:#FDEBE9;}
.rv-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;}
.rv-cd-c{padding:16px 6px;text-align:center;background:#FBF6EA;border:1px solid rgba(173,126,40,.18);border-radius:14px;}
.rv-cd-n{font-family:'Playfair Display',serif;font-size:36px;font-weight:500;color:#B8862B;line-height:1;}
.rv-cd-l{font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#766E65;margin-top:8px;}
.rv-when{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;padding:12px 14px;border-radius:12px;background:#FBF6EA;border:1px dashed rgba(173,126,40,.35);font-size:14px;color:#766E65;text-align:center;}
.rv-when strong{color:#17130E;}
.rv-from{display:flex;align-items:center;gap:12px;padding-bottom:16px;border-bottom:1px solid rgba(173,126,40,.18);}
.rv-from .rv-av{width:42px;height:42px;font-size:14px;}
.rv-from-l{font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#766E65;}
.rv-from-n{font-size:15px;font-weight:600;color:#17130E;overflow-wrap:anywhere;}
.rv-msg{font-family:'Cormorant Garamond',serif;font-size:21px;line-height:1.75;color:#2C2825;white-space:pre-wrap;overflow-wrap:anywhere;}
.rv-imgs img{width:100%;border-radius:14px;margin-top:10px;object-fit:cover;display:block;}
.rv-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding-top:16px;border-top:1px solid rgba(173,126,40,.18);font-size:13px;color:#766E65;}
.rv-foot-b{display:flex;gap:8px;flex-wrap:wrap;}
.rv-share{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:10px;background:#17130E;color:#F1C761;border:none;font-family:'Outfit',sans-serif;font-size:13px;font-weight:600;cursor:pointer;}
/* Amplop surat: depan (alamat) -> berbalik -> penutup terbuka -> surat keluar */
.lt-scene{display:flex;flex-direction:column;align-items:center;padding:26px 0 78px;perspective:1600px;animation:rvIn .4s ease-out both;}
.lt-float{width:min(100%,560px);animation:ltFloat 4s ease-in-out infinite;}
.lt-btn{display:block;width:100%;padding:0;border:none;background:none;cursor:pointer;color:inherit;font-family:'Outfit',sans-serif;-webkit-tap-highlight-color:transparent;}
.lt-btn:focus-visible{outline:3px solid #D7A33C;outline-offset:10px;border-radius:16px;}
.lt-card{position:relative;display:block;width:100%;aspect-ratio:8/5;transform-style:preserve-3d;transition:transform .25s ease;}
.lt-btn:hover .lt-card{transform:rotateX(4deg) rotateY(-5deg);}
.lt-face{position:absolute;inset:0;display:block;border-radius:14px;-webkit-backface-visibility:hidden;backface-visibility:hidden;}
.lt-front{overflow:hidden;padding:9px;background:var(--e-edge);box-shadow:0 24px 54px rgba(39,28,12,.24),0 3px 10px rgba(39,28,12,.12);}
.lt-paper-in{position:relative;display:flex;flex-direction:column;justify-content:flex-end;height:100%;padding:26px 28px;border-radius:7px;text-align:left;background:var(--e-paper);}
.lt-brand{position:absolute;left:28px;top:24px;font-family:'Playfair Display','Cormorant Garamond',serif;font-size:17px;color:var(--e-ink);}
.lt-brand em{font-style:normal;color:var(--e-by);}
.lt-stamp{position:absolute;right:22px;top:20px;width:92px;height:106px;padding:6px;background:#fff;border:2px dotted #CDBB95;box-shadow:0 3px 8px rgba(39,28,12,.14);transform:rotate(3deg);}
.lt-stamp img{width:100%;height:100%;object-fit:cover;display:block;}
.lt-to{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:calc(100% - 100px);padding-bottom:.14em;font-family:'Playfair Display','Cormorant Garamond',serif;font-size:40px;line-height:1.14;color:var(--e-ink);overflow-wrap:anywhere;}
.lt-line{display:block;margin-top:3px;font-size:16px;color:var(--e-sub);}
.lt-by{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px;padding-bottom:.08em;font-size:21px;font-weight:600;line-height:1.25;color:var(--e-by);overflow-wrap:anywhere;}
.lt-back{transform:rotateY(180deg);}
.lt-back>span{position:absolute;display:block;}
.lt-inside{inset:0;z-index:0;border-radius:14px;background:var(--e-in);box-shadow:0 24px 54px rgba(39,28,12,.24);}
.lt-letter{left:6%;right:6%;top:7%;height:86%;z-index:2;padding:7% 8%;border-radius:6px;text-align:left;background:#FFFDF8;box-shadow:0 4px 14px rgba(39,28,12,.18);}
.lt-letter b{display:block;font-family:'Playfair Display','Cormorant Garamond',serif;font-size:24px;font-weight:500;color:#17130E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.lt-letter i{display:block;height:2px;margin-top:14px;border-radius:2px;background:#E9DDC4;}
.lt-letter i:last-child{width:55%;}
.lt-pocket{inset:0;z-index:3;border-radius:14px;background:linear-gradient(180deg,var(--e-b1),var(--e-b2));clip-path:polygon(0 0,50% 58%,100% 0,100% 100%,0 100%);}
.lt-fold{inset:0;z-index:3;border-radius:14px;background:linear-gradient(180deg,var(--e-f1),var(--e-b1));clip-path:polygon(0 100%,50% 48%,100% 100%);}
.lt-flap{left:0;right:0;top:0;height:62%;z-index:4;transform-origin:top;background:linear-gradient(180deg,var(--e-f1),var(--e-f2));clip-path:polygon(0 0,100% 0,50% 100%);}
.lt-seal{left:50%;top:58%;z-index:5;width:72px;height:72px;margin:-36px 0 0 -36px;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 35% 30%,#F1C761,#A87922);border:3px solid #C9922F;box-shadow:0 5px 14px rgba(80,52,8,.4);color:#17130E;font-size:22px;font-weight:700;line-height:66px;text-align:center;}
.lt-seal img{width:100%;height:100%;object-fit:cover;display:block;background:#fff;}
.lt-hint{margin-top:26px;font-size:15px;color:#6B6257;text-align:center;}
.lt-scene.is-open .lt-float{animation:none;}
.lt-scene.is-open .lt-btn{cursor:default;}
.lt-scene.is-open .lt-hint{visibility:hidden;}
.lt-scene.is-open .lt-card,.lt-scene.is-open .lt-btn:hover .lt-card{transition:none;animation:ltTurn .95s cubic-bezier(.45,.05,.25,1) forwards;}
.lt-scene.is-open .lt-seal{animation:ltSeal .35s 1.05s ease-in forwards;}
.lt-scene.is-open .lt-flap{animation:ltFlap .7s 1.3s ease-in-out forwards;}
.lt-scene.is-open .lt-letter{animation:ltRise .95s 1.95s cubic-bezier(.2,.7,.2,1) forwards;}
.rv-root.is-opening .rv-sender,.rv-root.is-opening .rv-panel{opacity:0;pointer-events:none;transition:opacity .35s;animation:none;}
.rv-root.is-opening{overflow-x:hidden;}
.ev-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;}
.ev-opt{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 8px 10px;border:2px solid rgba(0,0,0,.08);border-radius:12px;background:#fff;color:#17130E;font-family:'Outfit',sans-serif;text-align:center;cursor:pointer;transition:border-color .18s,background .18s;}
.ev-opt:hover{border-color:#D7A33C;}
.ev-opt.on{border-color:#C9922F;background:#FBF3E0;}
.ev-opt:focus-visible{outline:3px solid #D7A33C;outline-offset:2px;}
.ev-mini{position:relative;width:min(100%,104px);aspect-ratio:8/5;padding:4px;margin-bottom:6px;border-radius:6px;background:var(--e-edge);box-shadow:0 3px 8px rgba(39,28,12,.18);}
.ev-mini span{display:block;width:100%;height:100%;border-radius:3px;background:var(--e-paper);}
.ev-mini::before{content:"";position:absolute;left:12px;bottom:12px;width:44%;height:4px;border-radius:2px;background:var(--e-ink);box-shadow:0 -8px 0 -1px var(--e-by);}
.ev-l{font-size:14px;font-weight:600;}
.ev-m{font-size:12px;line-height:1.3;color:#6B6257;}
.ev-s{margin-top:4px;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;background:#E3F6EC;color:#14704A;}
.ev-prev{margin-top:14px;padding:0 18px;border-radius:14px;overflow:hidden;background:#F7F1E4;}
.ev-prev .lt-scene{padding:46px 0 34px;}
.ev-prev .lt-float{width:min(100%,420px);}
.ev-prev .lt-to{font-size:29px;}
.ev-prev .lt-by{font-size:18px;}
.ev-prev .lt-stamp{width:70px;height:82px;}
.ev-prev .lt-hint{margin-top:22px;}
/* Kapsul: koin pengunci berputar -> kapsul terbelah -> surat gulung keluar -> tali lepas -> surat terbentang. Akhirnya harus sama dengan CAPSULE_MS. */
.kp-card{position:relative;display:block;width:100%;transition:transform .25s ease;}
.lt-btn:hover .kp-card{transform:translateY(-3px);}
.kp-text{display:block;padding:0 10px 14px;text-align:center;}
.kp-text .lt-to{max-width:none;}
.kp-stage{position:relative;display:block;width:100%;aspect-ratio:28/15;margin-top:-5%;}
.kp-stage svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;}
.kp-stage g[class]{transform-origin:280px 150px;}
.kp-spare,.kp-glow{opacity:0;}
.kp-cord{stroke-dasharray:1 1;stroke-dashoffset:0;}
.kp-paper{position:absolute;left:13.8%;width:72.4%;top:-16.7%;height:110%;display:block;padding:11% 9%;text-align:left;visibility:hidden;background:linear-gradient(90deg,#E9D3A2 0,#FBF1D9 7%,#FFFAEE 50%,#FBF1D9 93%,#E9D3A2 100%);clip-path:inset(50% 0);}
.kp-paper b{display:block;font-family:'Playfair Display','Cormorant Garamond',serif;font-size:26px;font-weight:500;line-height:1.3;color:#17130E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.kp-paper i{display:block;height:2px;margin-top:8%;border-radius:2px;background:#E3D0A6;}
.kp-paper i:last-child{width:55%;}
.kp-idle .kp-turn{animation:kpHint 5s 1.5s ease-in-out infinite;}
.kp-stuck .kp-stage{animation:ltKnock .55s ease-in-out;}
.kp-stuck .kp-turn{animation:kpStuck .55s ease-in-out;}
.is-open .kp-card,.lt-scene.is-open .lt-btn:hover .kp-card{transform:none;}
.is-open .kp-text{animation:kpOut .4s 1.5s ease-out forwards;}
.is-open .kp-turn{animation:kpTurn 1.25s .1s cubic-bezier(.6,-.12,.3,1) forwards;}
.is-open .kp-whole{animation:kpBump .3s 1.3s ease-out;}
.is-open .kp-glow{animation:kpGlow 1.7s 1.35s ease-out forwards;}
.is-open .kp-coin{animation:kpCoin .6s 1.5s cubic-bezier(.4,0,.7,.4) forwards;}
.is-open .kp-l{animation:kpLeft 1s 1.75s cubic-bezier(.5,0,.3,1) forwards;}
.is-open .kp-r{animation:kpRight 1s 1.75s cubic-bezier(.5,0,.3,1) forwards;}
.is-open .kp-shade{animation:kpOut .8s 1.8s ease-out forwards;}
.is-open .kp-roll{animation:kpRoll .95s 1.9s cubic-bezier(.3,.1,.2,1) forwards;}
.is-open .kp-loop{animation:kpPull .55s 2.85s ease-in forwards;}
.is-open .kp-tail-l{animation:kpTailL .55s 2.85s ease-in-out forwards;}
.is-open .kp-tail-r{animation:kpTailR .55s 2.85s ease-in-out forwards;}
.is-open .kp-string{animation:kpDrop .6s 3.35s cubic-bezier(.5,0,.8,.5) forwards;}
.is-open .kp-spare{animation:kpDown 1.1s 3.75s cubic-bezier(.45,0,.2,1) forwards;}
.is-open .kp-main{animation:kpUp 1.1s 3.75s cubic-bezier(.45,0,.2,1) forwards;}
.is-open .kp-paper{animation:kpSheet 1.1s 3.75s cubic-bezier(.45,0,.2,1) forwards;}
@keyframes kpHint{0%,86%,100%{transform:rotate(0);}90%{transform:rotate(-9deg);}95%{transform:rotate(6deg);}}
@keyframes kpStuck{0%,100%{transform:rotate(0);}25%{transform:rotate(-13deg);}55%{transform:rotate(9deg);}80%{transform:rotate(-4deg);}}
@keyframes kpTurn{to{transform:rotate(450deg);}}
@keyframes kpBump{0%,100%{transform:none;}35%{transform:translateY(3px) scale(1.012);}}
@keyframes kpGlow{0%{opacity:0;transform:scale(.1,.7);}30%{opacity:1;}100%{opacity:0;transform:scale(1.5,1.15);}}
@keyframes kpCoin{0%{transform:none;opacity:1;}30%{transform:translateY(-12px) scale(1.16);opacity:1;}100%{transform:translateY(120px) scale(.9) rotate(30deg);opacity:0;}}
@keyframes kpLeft{0%{transform:none;opacity:1;}55%{opacity:1;}100%{transform:translate(-190px,16px) rotate(-9deg);opacity:0;}}
@keyframes kpRight{0%{transform:none;opacity:1;}55%{opacity:1;}100%{transform:translate(190px,16px) rotate(9deg);opacity:0;}}
@keyframes kpRoll{to{transform:translateY(-35px) scale(1.55);}}
@keyframes kpPull{0%{stroke-dashoffset:0;opacity:1;}99%{stroke-dashoffset:-1;opacity:1;}100%{stroke-dashoffset:-1;opacity:0;}}
@keyframes kpTailL{to{transform:translate(-10px,8px) rotate(9deg);}}
@keyframes kpTailR{to{transform:translate(10px,8px) rotate(-9deg);}}
@keyframes kpDrop{0%{transform:none;opacity:1;}100%{transform:translateY(96px) rotate(5deg);opacity:0;}}
@keyframes kpUp{to{transform:translateY(-106px) scaleY(.4);}}
@keyframes kpDown{0%{opacity:1;transform:none;}100%{opacity:1;transform:translateY(106px) scaleY(.4);}}
@keyframes kpSheet{0%{visibility:visible;clip-path:inset(50% 0);}100%{visibility:visible;clip-path:inset(0 0);}}
@keyframes kpOut{to{opacity:0;}}
.kp-ini{font-family:'Playfair Display','Cormorant Garamond',serif;font-size:26px;font-weight:700;}
.ev-prev .kp-paper b{font-size:20px;}
.ev-wide{grid-column:1/-1;flex-direction:row;gap:16px;padding:10px 16px;text-align:left;}
.ev-wide>span:last-child{display:flex;flex-direction:column;gap:3px;min-width:0;}
.kp-mini{flex:0 0 auto;width:148px;}
.kp-mini .kp-stage{margin-top:0;}
/* Botol: sumbat digoyang sampai lepas -> botol ditarik, surat gulung meluncur lewat lehernya -> sesudah itu sama dengan kapsul. Akhirnya juga CAPSULE_MS. */
.kp-stage g.bt-cork{transform-origin:466px 150px;}
.kp-stage g.bt-tag{transform-origin:424px 188px;}
.bt-slip{transform:translateX(-84px);}
.bt-lift{transform:translateY(28px);}
.bt-slip .kp-roll{transform:scale(.7);}
.kp-idle .bt-tag{animation:kpHint 5s 1.5s ease-in-out infinite;}
.kp-stuck .bt-tag{animation:kpStuck .55s ease-in-out;}
.kp-stuck .bt-cork{animation:btStuck .55s ease-in-out;}
.is-open .bt-cork{animation:btCork 1.5s .1s linear forwards;}
.is-open .bt-tag{animation:kpStuck .6s .25s ease-in-out 2;}
.is-open .bt-lift{animation:btLevel .5s 1.3s ease-in-out forwards;}
.is-open .bt-glass{animation:btAway 1.15s 1.5s cubic-bezier(.5,0,.3,1) forwards;}
.is-open .bt-slip{animation:btLevel 1.15s 1.5s cubic-bezier(.5,0,.3,1) forwards;}
.is-open .bt-slip .kp-roll{animation:btRoll .65s 2.2s cubic-bezier(.5,0,.25,1) forwards;}
@keyframes btStuck{0%,100%{transform:none;}25%{transform:translateX(5px) rotate(-3deg);}55%{transform:translateX(3px) rotate(3deg);}80%{transform:translateX(1px);}}
@keyframes btCork{0%{transform:none;opacity:1;}14%{transform:translateX(3px) rotate(-3deg);}28%{transform:translateX(7px) rotate(3deg);}42%{transform:translateX(11px) rotate(-3deg);}56%{transform:translateX(16px) rotate(2deg);}68%{transform:translateX(18px);opacity:1;}80%{transform:translate(64px,-46px) rotate(38deg);opacity:1;}100%{transform:translate(112px,-34px) rotate(96deg);opacity:0;}}
@keyframes btLevel{to{transform:none;}}
@keyframes btAway{0%{transform:none;opacity:1;}60%{opacity:1;}100%{transform:translateX(-345px);opacity:0;}}
@keyframes btRoll{to{transform:translateY(-35px) scale(1.55);}}
/* Peti harta: gembok terbuka lalu jatuh -> tutup terangkat, cahaya emas keluar -> surat gulung naik, petinya turun -> sesudah itu sama dengan kapsul, hanya lebih lambat .9 detik. Akhirnya harus sama dengan CHEST_MS. */
.kp-stage g.pt-lock{transform-origin:280px 140px;}
.kp-stage g.pt-bow{transform-origin:302px 166px;}
.kp-stage g.pt-star{transform-origin:314px 170px;}
.kp-stage g.pt-lid{transform-origin:280px 112px;}
.kp-stage g.pt-under,.kp-stage g.pt-beam{transform-origin:280px 120px;}
.pt-under,.pt-beam,.pt-spark,.pt-shine,.pt-star{opacity:0;}
.pt-stage .kp-roll{transform:translateY(62px) scale(.62);}
.pt-shine{animation:ptShine 5s 1s ease-in-out infinite;}
.pt-star{animation:ptStar 5s 1s ease-in-out infinite;}
.kp-mini .pt-shine,.kp-mini .pt-star{animation:none;}
.kp-idle .pt-lock{animation:kpHint 5s 2.2s ease-in-out infinite;}
.kp-stuck .pt-lock{animation:kpStuck .55s ease-in-out;}
.kp-stuck .pt-lid{animation:ptRattle .55s ease-in-out;}
.is-open .pt-shine,.is-open .pt-star{visibility:hidden;}
.is-open .pt-bow{animation:ptBow .4s .15s cubic-bezier(.3,1.5,.5,1) forwards;}
.is-open .pt-lock{animation:ptFall .85s .6s linear forwards;}
.is-open .pt-lid{animation:ptLid .32s 1.35s ease-in forwards;}
.is-open .pt-under{animation:ptUnder .5s 1.67s cubic-bezier(.2,.8,.3,1.12) forwards;}
.is-open .pt-beam{animation:ptBeam 1.9s 1.6s ease-out forwards;}
.is-open .pt-spark{animation:ptSpark 1.4s 1.8s ease-out forwards;}
.is-open .pt-away{animation:ptAway .75s 2.9s ease-in forwards;}
.is-open .pt-stage .kp-glow{animation:kpGlow 2s 1.7s ease-out forwards;}
.is-open .pt-stage .kp-shade{animation:kpOut .75s 2.9s ease-in forwards;}
.is-open .pt-stage .kp-roll{animation:ptRise 1.65s 2.1s ease-in-out forwards;}
.is-open .pt-stage .kp-loop{animation:kpPull .55s 3.75s ease-in forwards;}
.is-open .pt-stage .kp-tail-l{animation:kpTailL .55s 3.75s ease-in-out forwards;}
.is-open .pt-stage .kp-tail-r{animation:kpTailR .55s 3.75s ease-in-out forwards;}
.is-open .pt-stage .kp-string{animation:kpDrop .6s 4.25s cubic-bezier(.5,0,.8,.5) forwards;}
.is-open .pt-stage .kp-spare{animation:kpDown 1.1s 4.65s cubic-bezier(.45,0,.2,1) forwards;}
.is-open .pt-stage .kp-main{animation:kpUp 1.1s 4.65s cubic-bezier(.45,0,.2,1) forwards;}
.is-open .pt-stage .kp-paper{animation:kpSheet 1.1s 4.65s cubic-bezier(.45,0,.2,1) forwards;}
@keyframes ptShine{0%{opacity:1;transform:none;}16%{opacity:1;transform:translateX(136px);}17%,100%{opacity:0;transform:translateX(136px);}}
@keyframes ptStar{0%,8%{opacity:0;transform:scale(.2) rotate(0);}15%{opacity:1;transform:scale(1) rotate(45deg);}26%,100%{opacity:0;transform:scale(.2) rotate(90deg);}}
@keyframes ptRattle{0%,100%{transform:none;}20%{transform:translateY(-4px) rotate(-.7deg);}45%{transform:none;}65%{transform:translateY(-3px) rotate(.6deg);}85%{transform:none;}}
@keyframes ptBow{to{transform:translateY(-12px) rotate(20deg);}}
@keyframes ptFall{0%{transform:none;opacity:1;animation-timing-function:cubic-bezier(.5,0,1,.6);}42%{transform:translateY(40px) rotate(11deg);opacity:1;animation-timing-function:ease-out;}56%{transform:translateY(29px) rotate(15deg);opacity:1;animation-timing-function:ease-in;}70%{transform:translateY(42px) rotate(19deg);opacity:1;}100%{transform:translateY(44px) rotate(19deg);opacity:0;}}
@keyframes ptLid{0%{transform:none;opacity:1;}99%{transform:translateY(-4px) scaleY(.08);opacity:1;}100%{transform:translateY(-4px) scaleY(.08);opacity:0;}}
@keyframes ptUnder{0%{opacity:1;transform:scaleY(.06);}100%{opacity:1;transform:none;}}
@keyframes ptBeam{0%{opacity:0;transform:scale(.7,.1);}30%{opacity:1;transform:none;}65%{opacity:.9;}100%{opacity:0;transform:scale(1.12,1);}}
@keyframes ptSpark{0%{opacity:0;transform:translateY(26px) scale(.7);}25%{opacity:1;}70%{opacity:1;}100%{opacity:0;transform:translateY(-62px) scale(1.12);}}
@keyframes ptAway{0%{transform:none;opacity:1;}100%{transform:translateY(64px);opacity:0;}}
@keyframes ptRise{0%{transform:translateY(62px) scale(.62);}50%{transform:translateY(-76px) scale(.8);}62%{transform:translateY(-76px) scale(.8);}100%{transform:translateY(-35px) scale(1.55);}}
/* Isi surat yang ditulis bolpoin: seluruh tulisannya sudah ada di halaman; yang bergerak hanya tirainya (mask) dan bolpoinnya. */
.pn{position:relative;margin:0 -16px;padding:0 16px;overflow-x:clip;}
.pn-ink{font-family:'Caveat','Segoe Print','Bradley Hand',cursive;font-size:29px;font-weight:500;line-height:1.5;color:#1F3A8A;}
.pn-ink.wait{-webkit-mask:linear-gradient(#000,#000) 0 0/0 0 no-repeat;mask:linear-gradient(#000,#000) 0 0/0 0 no-repeat;}
.pn-pen{position:absolute;left:0;top:0;width:74px;height:74px;pointer-events:none;filter:drop-shadow(5px 7px 4px rgba(39,28,12,.22));transition:opacity .35s;}
.pn-pen.off{opacity:0;}
.pn-all{display:inline-flex;align-items:center;min-height:44px;margin-top:10px;padding:0 16px;border:1px solid rgba(173,126,40,.35);border-radius:10px;background:#FFFDF8;color:#6B4E16;font-family:'Outfit',sans-serif;font-size:13px;font-weight:600;cursor:pointer;}
.pn .pn-all{position:sticky;bottom:14px;box-shadow:0 4px 14px rgba(39,28,12,.14);}
.pn-all:hover{background:#FBF3E0;}
.pn-all:focus-visible,.pn-opt:focus-visible{outline:3px solid #D7A33C;outline-offset:2px;}
.pn-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
.pn-opt{display:flex;flex-direction:column;gap:4px;padding:14px 16px;border:2px solid rgba(0,0,0,.08);border-radius:12px;background:#fff;color:#17130E;font-family:'Outfit',sans-serif;text-align:left;cursor:pointer;transition:border-color .18s,background .18s;}
.pn-opt:hover{border-color:#D7A33C;}
.pn-opt.on{border-color:#C9922F;background:#FBF3E0;}
.pn-opt .pn-ink{font-size:25px;line-height:1.15;}
.pn-opt .rv-msg{font-size:21px;line-height:1.35;}
.pn-demo{margin-top:12px;padding:18px 20px;border-radius:14px;background:#FFFDF8;border:1px solid rgba(173,126,40,.18);}
@media(max-width:768px){.pn-ink{font-size:26px;}.pn-opts{grid-template-columns:1fr;}}
@media(max-width:768px){.kp-paper b,.ev-prev .kp-paper b{font-size:17px;}.kp-mini{width:112px;}.ev-wide{gap:12px;padding:10px 12px;}}
@media(prefers-reduced-motion:reduce){.kp-card,.kp-text,.kp-stage,.kp-stage *{animation:none!important;transition:none;}}
.suc-box.sent{max-width:400px;}
.sent-p{font-size:15px;line-height:1.55;color:#4B443B;overflow-wrap:anywhere;}
.sent-c,.sent-x{width:100%;min-height:46px;margin-top:10px;border-radius:10px;font-family:'Outfit',sans-serif;font-size:14px;font-weight:600;cursor:pointer;}
.sent-c{background:#fff;border:1px solid #CDBB95;color:#17130E;}
.sent-x{background:none;border:none;color:#6B6257;text-decoration:underline;text-underline-offset:3px;}
.sent-n{margin-top:12px;font-size:13px;line-height:1.5;color:#6B6257;}
.send-err{margin-top:12px;padding:14px 16px;border-radius:12px;background:#FEF2F2;border:1px solid #F3C4C0;color:#7F1D1D;font-size:14px;line-height:1.5;}
.send-err p{margin:4px 0 0;}
.send-err small{display:block;margin-top:10px;font-size:12px;color:#8A4B46;}
.send-err-b{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;}
.send-err-b button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #C7392F;background:#fff;color:#9B1C1C;font-family:'Outfit',sans-serif;font-size:14px;font-weight:600;cursor:pointer;}
.fg-note{margin-top:6px;font-size:12px;line-height:1.5;color:#6B6257;}
.lt-lock{position:absolute;right:22px;bottom:20px;display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#F1C761,#A87922);color:#17130E;box-shadow:0 4px 12px rgba(80,52,8,.35);}
.lt-knock{animation:ltKnock .55s ease-in-out;}
.wr-big{text-align:center;font-family:'Playfair Display','Cormorant Garamond',serif;font-size:34px;line-height:1.1;color:#17130E;}
.wr-big b{font-size:64px;font-weight:500;color:#A87922;}
.wr-line{margin-top:-6px;text-align:center;font-size:16px;line-height:1.5;color:#6B6257;}
.wr-bar{height:10px;border-radius:5px;background:#EFE4CC;overflow:hidden;}
.wr-bar span{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#C9922F,#F1C761);}
.wr-ends{display:flex;justify-content:space-between;gap:12px;margin-top:8px;font-size:13px;color:#6B6257;}
.wr-ends span:last-child{text-align:right;}
.wr-tease{margin:0;padding:16px 18px;border-radius:14px;background:#FBF3E0;border:1px solid rgba(173,126,40,.25);text-align:center;}
.wr-tease figcaption{font-size:13px;color:#7A5A1C;}
.wr-tease blockquote{margin:6px 0 0;font-family:'Cormorant Garamond',serif;font-size:23px;font-style:italic;line-height:1.35;color:#17130E;overflow-wrap:anywhere;}
.wr-peek{text-align:center;font-size:15px;color:#6B6257;}
.wr-peek strong{color:#17130E;}
.wr-remind{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;font-size:15px;color:#17130E;}
.wr-remind>span{flex-basis:100%;text-align:center;}
.wr-b{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:10px;background:#17130E;color:#F1C761;font-size:14px;font-weight:600;text-decoration:none;}
.wr-b:hover{background:#2A2115;}
@keyframes ltKnock{0%,100%{transform:rotate(0);}20%{transform:rotate(-3deg);}45%{transform:rotate(2.6deg);}70%{transform:rotate(-1.6deg);}}
@keyframes ltFloat{0%,100%{transform:translateY(0);}50%{transform:translateY(-8px);}}
@keyframes ltTurn{from{transform:translateY(0) rotateY(0);}to{transform:translateY(24%) rotateY(180deg);}}
@keyframes ltSeal{to{opacity:0;transform:scale(1.35);}}
@keyframes ltFlap{0%{transform:scaleY(1);z-index:4;}50%{transform:scaleY(0);z-index:4;}51%{z-index:1;}100%{transform:scaleY(-1);z-index:1;}}
@keyframes ltRise{to{transform:translateY(-40%);}}
@keyframes rvIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:none;}}
@media(max-width:768px){
.rv-page{padding:96px 16px 48px;gap:14px;}
.lt-scene{padding:16px 0 50px;}
.ev-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
.lt-lock{right:13px;bottom:12px;width:38px;height:38px;}
.wr-big{font-size:28px;}
.wr-big b{font-size:54px;}
.ev-prev{padding:0 12px;}
.ev-prev .lt-to{font-size:23px;}
.ev-prev .lt-stamp{width:54px;height:64px;}
.lt-paper-in{padding:16px 18px;}
.lt-brand{left:18px;top:15px;font-size:15px;}
.lt-stamp{right:13px;top:12px;width:62px;height:72px;padding:4px;}
.lt-to{font-size:27px;max-width:calc(100% - 66px);}
.lt-line{font-size:14px;margin-top:1px;}
.lt-by{font-size:17px;}
.lt-letter b{font-size:18px;}
.lt-letter i{margin-top:10px;}
.lt-seal{width:56px;height:56px;margin:-28px 0 0 -28px;font-size:18px;line-height:50px;}
.rv-sender{padding:12px 14px;gap:12px;border-radius:18px;}
.rv-av{width:44px;height:44px;font-size:15px;}
.rv-sname{font-size:18px;}
.rv-sco{font-size:13px;}
.rv-badge{height:30px;padding:0 10px;font-size:13px;}
.rv-hero{min-height:420px;align-items:flex-end;border-radius:20px;}
.rv-hero.opened{min-height:340px;}
.rv-hero-img{left:0;right:0;width:100%;height:58%;object-fit:cover;-webkit-mask-image:none;mask-image:none;}
.rv-hero-ov{background:linear-gradient(180deg,rgba(46,29,15,0) 0%,rgba(46,29,15,.18) 32%,#2E1D0F 58%);}
.rv-hero.locked .rv-hero-ov{background:linear-gradient(180deg,rgba(13,10,6,.15) 0%,rgba(13,10,6,.45) 32%,#0D0A06 58%);}
.rv-hero-copy{padding:28px 22px 44px;text-shadow:0 0 3px rgba(46,29,15,.9),0 1px 8px rgba(46,29,15,.9);}
.rv-eye{font-size:11px;letter-spacing:3px;}
.rv-name{font-size:38px;}
.rv-sub{font-size:16px;}
.rv-panel{margin:-24px 10px 0;padding:18px;border-radius:20px;}
.rv-open{min-height:58px;font-size:17px;}
.rv-cd{gap:8px;}
.rv-cd-n{font-size:28px;}
.rv-cd-l{font-size:10px;letter-spacing:1px;}
.rv-msg{font-size:19px;}
}
@media(prefers-reduced-motion:reduce){.rv-sender,.rv-hero,.rv-panel,.lt-scene,.lt-float{animation:none;}.lt-btn:hover .lt-card{transform:none;}.lt-knock{animation:none;}.lt-scene.is-open .lt-card,.lt-scene.is-open .lt-btn:hover .lt-card,.lt-scene.is-open .lt-seal,.lt-scene.is-open .lt-flap,.lt-scene.is-open .lt-letter{animation:none;}.rv-open,.rv-open:hover{transition:none;transform:none;}}
.adm-hdr{background:#111827;border-bottom:1px solid #374151;height:52px;display:flex;align-items:center;justify-content:space-between;padding:0 22px;position:sticky;top:0;z-index:99;}
.adm-logo{display:flex;align-items:center;gap:8px;color:#D1D5DB;font-size:13px;font-weight:600;}
.adm-logo img{width:34px;height:34px;object-fit:cover;border-radius:6px;}
.adm-badge{background:#374151;color:#D1D5DB;font-size:9px;font-weight:600;padding:2px 9px;border-radius:20px;}
.adm-logout{background:transparent;border:1px solid #374151;color:#6B7280;padding:4px 10px;border-radius:6px;font-size:10px;cursor:pointer;font-family:'Outfit',sans-serif;}
.adm-logout:hover{border-color:#6B7280;color:#9CA3AF;}
.adm-stat{background:#1F2937;border-radius:10px;padding:13px 10px;text-align:center;border:1px solid #374151;}
.adm-stat-n{font-family:'Cormorant Garamond',serif;font-size:28px;color:#C9A84C;line-height:1;}
.adm-stat-l{font-size:9px;color:#6B7280;text-transform:uppercase;letter-spacing:1px;margin-top:3px;}
.mod-item2{background:#1F2937;border-radius:10px;padding:13px 16px;border:1px solid #4B0082;display:flex;align-items:center;gap:12px;margin-bottom:8px;}
.mod-ttl2{font-size:12px;font-weight:600;color:#F9FAFB;margin-bottom:2px;}
.mod-sub2{font-size:10px;color:#6B7280;}
.btn-ok{padding:5px 12px;border-radius:6px;border:none;background:#064e3b;color:#6EE7B7;font-size:10px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;}
.btn-del{padding:5px 12px;border-radius:6px;border:none;background:#450a0a;color:#FCA5A5;font-size:10px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;}
.fb,.rv-join{padding:22px;border-radius:18px;background:#FFFDF8;border:1px solid rgba(173,126,40,.22);color:#2B241C;font-family:'Outfit',sans-serif;}
.fb-t{margin:0;font-family:'Playfair Display',serif;font-size:21px;font-weight:500;line-height:1.3;}
.fb-p{margin:8px 0 14px;font-size:14px;line-height:1.6;color:#6B6258;}
.fb-stars{display:flex;flex-wrap:wrap;align-items:center;margin:8px 0 0 -6px;padding:0;border:0;min-width:0;}
.fb-stars legend{padding:0 0 4px 6px;font-size:14px;color:#6B6258;}
.fb-stars label{position:relative;display:flex;align-items:center;justify-content:center;width:46px;height:46px;margin:0;border-radius:10px;font-size:34px;line-height:1;letter-spacing:0;color:#D9D0C0;cursor:pointer;}
.fb-stars label.on{color:#C98A1B;}
.fb-stars input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;}
.fb-stars label:focus-within{outline:2px solid #8A5A0A;outline-offset:-2px;}
.fb-word{padding-left:8px;font-size:14px;font-weight:600;color:#7A5310;}
.fb-q{display:block;margin:16px 0 0;font-size:15px;font-weight:500;line-height:1.5;text-transform:none;letter-spacing:0;color:#2B241C;}
.fb-q textarea{display:block;width:100%;margin-top:8px;padding:12px;border:1px solid #CFC2AB;border-radius:12px;background:#fff;color:#2B241C;font:400 16px/1.5 'Outfit',sans-serif;resize:vertical;}
.fb-ok{display:flex;align-items:center;gap:10px;min-height:44px;margin:8px 0;font-size:14px;font-weight:400;text-transform:none;letter-spacing:0;color:#4A4238;cursor:pointer;}
.fb-ok input{flex-shrink:0;width:20px;height:20px;margin:0;accent-color:#8A5A0A;}
.fb-send{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;padding:0 18px;border:0;border-radius:12px;background:#17130E;color:#F6D48A;font:600 15px 'Outfit',sans-serif;text-decoration:none;cursor:pointer;}
.fb-send:disabled{opacity:.6;}
.fb-edit{min-height:44px;padding:0;border:0;background:none;font:600 14px 'Outfit',sans-serif;color:#7A5310;text-decoration:underline;cursor:pointer;}
.fb-err{margin:12px 0 0;font-size:14px;color:#A32018;}
.rv-after{display:grid;gap:14px;margin:18px 32px 32px;}
@media(max-width:700px){.rv-after{margin:14px 10px 28px;}}
.own-sum{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px;}
.own-score{margin:4px 0;font-size:26px;font-weight:600;color:#F9FAFB;}
.own-score span,.own-stars{color:#F1C761;}
.own-stars{font-size:18px;letter-spacing:2px;}
.own-stars i{font-style:normal;color:#4B5563;}
.own-root{min-height:100vh;background:#0B1120;}
.own-root .adm-logout{min-height:36px;font-size:13px;color:#D1D5DB;}
@media(max-width:700px){.own-root .adm-hdr{height:auto;flex-wrap:wrap;gap:6px 10px;padding:8px 14px 0;}.own-root .nav{order:3;flex-basis:100%;flex-wrap:nowrap;overflow-x:auto;padding-bottom:8px;scrollbar-width:none;}.own-root .nb{min-height:40px;font-size:13px;}}
.own{padding-top:24px;color:#D1D5DB;}
.own-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;}
.own-sub,.own-d{font-size:13px;color:#9CA3AF;line-height:1.55;overflow-wrap:anywhere;}
.own-h{margin:26px 0 10px;font-size:15px;font-weight:600;color:#F9FAFB;}
.own-empty,.own-demo{padding:14px 16px;border-radius:10px;border:1px dashed #4B5563;font-size:13px;color:#9CA3AF;}
.own-demo{max-width:828px;margin:16px auto 0;color:#FCD34D;border-color:#92701F;}
.own-card{margin-bottom:12px;padding:16px;border-radius:14px;background:#1F2937;border:1px solid #374151;}
.own-card.new{border-color:#C9A84C;}
.own-row{display:flex;justify-content:space-between;align-items:center;gap:10px;}
.own-n{font-size:17px;font-weight:600;color:#F9FAFB;overflow-wrap:anywhere;}
.own-tag{flex-shrink:0;padding:3px 10px;border-radius:20px;font-size:12px;background:#374151;color:#D1D5DB;}
.own-tag.on{background:#064E3B;color:#6EE7B7;}
.own-q{margin:8px 0;padding:8px 12px;border-radius:8px;background:#111827;font-size:13px;line-height:1.5;overflow-wrap:anywhere;}
.own-warn{margin-top:10px;padding:10px 12px;border-radius:8px;border:1px solid #92701F;color:#FCD34D;font-size:13px;line-height:1.5;}
.own-tok{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:8px;font-size:14px;}
.own-tok b{color:#F1C761;}
.own-act{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px;}
.own-amt{display:flex;align-items:center;gap:8px;font-size:13px;margin:0;text-transform:none;letter-spacing:0;color:#D1D5DB;}
.own-amt input,.own-search{min-height:44px;padding:0 12px;border-radius:10px;border:1px solid #4B5563;background:#111827;color:#F9FAFB;font-family:'Outfit',sans-serif;font-size:16px;}
.own-amt input{width:86px;}
.own-search{width:100%;margin-bottom:12px;}
.own-b{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #4B5563;background:#374151;color:#F9FAFB;font-family:'Outfit',sans-serif;font-size:14px;font-weight:600;text-decoration:none;cursor:pointer;}
.own-b:hover{filter:brightness(1.12);}
.own-b:disabled{opacity:.5;cursor:not-allowed;}
.own-b.gold{background:#D7A33C;border-color:#D7A33C;color:#17130E;}
.own-b.wa{background:#128C7E;border-color:#128C7E;}
.own-b.red{background:transparent;border-color:#7F1D1D;color:#FCA5A5;}
.own-msg{margin-top:14px;padding:12px 14px;border-radius:10px;font-size:14px;line-height:1.5;}
.own-msg.good{background:#064E3B;color:#D1FAE5;}
.own-msg.bad{background:#450A0A;color:#FECACA;}
.policy2{background:#1F2937;border:1px solid #374151;border-radius:9px;padding:14px 16px;font-size:11px;color:#9CA3AF;line-height:1.75;margin-top:16px;}
.policy2 strong{color:#D1D5DB;}
.nb-adm{color:rgba(156,163,175,.7);}
.nb-adm:hover{color:#9CA3AF;border-color:rgba(156,163,175,.3);}
.nb-adm.on{background:#374151;color:#F9FAFB;border-color:#374151;}

@media(max-width:600px){
  .hdr,.adm-hdr{padding:0 12px;height:48px;}
  .wrap{padding:18px 12px 70px;}
  .card{padding:16px 13px;}
  .frow,.rtype-grid,.ai-row{grid-template-columns:1fr;gap:0;}
  .rtype-grid{grid-template-columns:repeat(3,1fr);gap:6px;}
  .theme-grid{grid-template-columns:repeat(3,1fr);gap:5px;}
  .stats{grid-template-columns:repeat(2,1fr);}
  .how-grid,.feat-grid,.price-grid{grid-template-columns:1fr;}
  .price-card.pop{transform:none;}
  .citem{flex-direction:column;align-items:flex-start;}.cmeta{text-align:left;}
  .cd-n{font-size:20px;}.lk-body,.op-body{padding:13px 12px;}
  .login-card{padding:26px 18px;}
}
`;

// Zona perangkat yang membaca, untuk halaman penerima. Di luar Indonesia: selisihnya dari UTC pada tanggal itu, misalnya UTC+3.
const HOME_ZONES = { "Asia/Jakarta":"WIB", "Asia/Pontianak":"WIB", "Asia/Makassar":"WITA", "Asia/Ujung_Pandang":"WITA", "Asia/Jayapura":"WIT" };
function readerZone(iso){
  let name=""; try { name=Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
  if (HOME_ZONES[name]) return HOME_ZONES[name];
  const m=-new Date(iso).getTimezoneOffset(), a=Math.abs(m);
  return `UTC${m<0?"-":"+"}${Math.floor(a/60)}${a%60?":"+String(a%60).padStart(2,"0"):""}`;
}

/* ═══════════════════ PARTICLES ═══════════════════ */
function Particles({ emoji }) {
  const pts = Array.from({length:10},(_,i)=>({id:i,left:Math.random()*100,delay:Math.random()*8,dur:6+Math.random()*8,size:13+Math.random()*10}));
  return (
    <div className="particles">
      {pts.map(p => (
        <div key={p.id} className="particle" style={{left:`${p.left}%`,fontSize:p.size,animationDelay:`${p.delay}s`,animationDuration:`${p.dur}s`}}>{emoji}</div>
      ))}
    </div>
  );
}

/* ═══════════════════ AI BOX ═══════════════════ */
function AIBox({ theme, recipientType, to, from, onUse }) {
  const [name,setName]=useState(to||""); const [sender,setSender]=useState(from||""); const [tone,setTone]=useState("hangat");
  const [loading,setLoading]=useState(false); const [result,setResult]=useState(""); const [err,setErr]=useState(null);
  const th = THEMES.find(t=>t.id===theme)||THEMES[0];
  const rt = RECIPIENT_TYPES.find(r=>r.id===recipientType)||RECIPIENT_TYPES[0];

  async function gen() {
    if (!name.trim() || loading) return;
    setLoading(true); setResult(""); setErr(null);
    const res = await callServer("generate-message", { accessCode:sessionStorage.getItem("timecapsule_sender_access"), to:name, from:sender, tone, theme:th.label, relation:rt.label });
    setLoading(false);
    if (res.status===200 && res.data.text) setResult(res.data.text);
    else setErr({ text:serverError(res), code:res.data.code });
  }

  return (
    <div className="ai-box">
      <div className="ai-ttl">✨ Bantu tulis dengan AI</div>
      <div className="ai-row">
        <input className="ai-inp" placeholder="Nama penerima *" value={name} onChange={e=>setName(e.target.value)}/>
        <input className="ai-inp" placeholder="Nama pengirim" value={sender} onChange={e=>setSender(e.target.value)}/>
      </div>
      <select className="ai-inp" style={{width:"100%",marginBottom:8}} value={tone} onChange={e=>setTone(e.target.value)}>
        <option value="hangat">😊 Hangat & Tulus</option>
        <option value="romantis">💕 Romantis</option>
        <option value="profesional">💼 Profesional</option>
        <option value="lucu">😄 Lucu & Santai</option>
        <option value="puitis">🌹 Puitis</option>
        <option value="singkat">⚡ Singkat & Padat</option>
        <option value="haru">😢 Haru & Mendalam</option>
      </select>
      <button className="ai-btn" onClick={gen} disabled={loading||!name}>
        {loading ? <><span className="ai-spin"/> Sedang menulis…</> : result ? "Buat versi lain" : "Buatkan pesan"}
      </button>
      {err && <div className="ai-err" role="alert">{err.text}{err.code && <small>Kode untuk admin: {err.code}</small>}</div>}
      {result && (
        <div>
          <div className="ai-result">{result}</div>
          <button className="ai-use" onClick={()=>onUse(result)}>← Gunakan pesan ini</button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════ PENILAIAN ═══════════════════ */
const STAR_WORDS = ["","Kurang berkenan","Masih perlu dibenahi","Cukup baik","Suka","Suka sekali"];
// identity: { slug } untuk penerima, { accessCode } untuk pengirim.
function FeedbackCard({ identity, title, question, doneText }) {
  const [rating,setRating]=useState(0);
  const [wish,setWish]=useState("");
  const [allowPublic,setAllowPublic]=useState(false);
  const [state,setState]=useState("idle"); // idle | busy | done
  const [err,setErr]=useState("");
  async function submit(e) {
    e.preventDefault();
    if (!rating || state==="busy") return;
    setState("busy"); setErr("");
    const res=await callServer("submit-feedback",{ ...identity, rating, wish, allowPublic });
    if (res.status===200) setState("done"); else { setErr(serverError(res)); setState("idle"); }
  }
  if (state==="done") return (
    <section className="fb" role="status">
      <h2 className="fb-t">Terima kasih, sudah kami terima</h2>
      <p className="fb-p">{doneText}</p>
      <button type="button" className="fb-edit" onClick={()=>setState("idle")}>Ubah penilaian</button>
    </section>
  );
  return (
    <form className="fb" onSubmit={submit}>
      <h2 className="fb-t">{title}</h2>
      <fieldset className="fb-stars">
        <legend>Beri bintang untuk CapsuleMe</legend>
        {[1,2,3,4,5].map(n=>(
          <label key={n} className={n<=rating?"on":""}>
            <input type="radio" name="fb-rating" value={n} checked={rating===n} onChange={()=>setRating(n)} aria-label={`${n} bintang, ${STAR_WORDS[n]}`}/>
            <span aria-hidden="true">★</span>
          </label>
        ))}
        <span className="fb-word" aria-hidden="true">{STAR_WORDS[rating]}</span>
      </fieldset>
      {rating>0 && <>
        <label className="fb-q">{question}
          <textarea value={wish} onChange={e=>setWish(e.target.value)} maxLength={600} rows={3} placeholder="Boleh dikosongkan"/>
        </label>
        <label className="fb-ok"><input type="checkbox" checked={allowPublic} onChange={e=>setAllowPublic(e.target.checked)}/>Boleh ditampilkan ke publik dengan nama depanku</label>
        <button className="fb-send" disabled={state==="busy"}>{state==="busy"?"Mengirim…":"Kirim penilaian"}</button>
      </>}
      {err && <p className="fb-err" role="alert">{err}</p>}
    </form>
  );
}

/* ═══════════════════ REPORT MODAL ═══════════════════ */
function ReportModal({ onClose }) {
  const [sel,setSel]=useState(null); const [sent,setSent]=useState(false);
  const reasons = [{id:"explicit",icon:"🔞",label:"Konten dewasa / pornografi"},{id:"violence",icon:"⚠️",label:"Konten kekerasan"},{id:"spam",icon:"🚫",label:"Spam / penipuan"},{id:"harass",icon:"😡",label:"Pelecehan / intimidasi"},{id:"other",icon:"📝",label:"Lainnya"}];

  if (sent) return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{maxWidth:340}} onClick={e=>e.stopPropagation()}>
        <div className="modal-hdr"><div className="modal-ttl">✅ Laporan Terkirim</div><button className="modal-close" onClick={onClose}>✕</button></div>
        <div className="modal-body" style={{textAlign:"center",padding:"30px 20px"}}>
          <div style={{fontSize:40,marginBottom:11}}>🛡️</div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,marginBottom:8}}>Terima Kasih!</div>
          <div style={{fontSize:12,color:"#6B6560",lineHeight:1.65,marginBottom:16}}>Laporan diterima dan akan ditinjau dalam 24 jam.</div>
          <button className="btn-accent" onClick={onClose}>Tutup</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{maxWidth:380}} onClick={e=>e.stopPropagation()}>
        <div className="modal-hdr"><div className="modal-ttl">🚩 Laporkan Konten</div><button className="modal-close" onClick={onClose}>✕</button></div>
        <div className="modal-body">
          <p style={{fontSize:11,color:"#6B6560",marginBottom:11,lineHeight:1.65}}>Pilih alasan pelaporan. Tim kami meninjau dalam 24 jam.</p>
          <div className="report-opts">
            {reasons.map(r => (
              <div key={r.id} className={`report-opt ${sel===r.id?"on":""}`} onClick={()=>setSel(r.id)}>
                <span style={{fontSize:16}}>{r.icon}</span><span>{r.label}</span>
                {sel===r.id && <span style={{marginLeft:"auto",color:"#DC2626"}}>✓</span>}
              </div>
            ))}
          </div>
          <button className="btn-main" style={{background:sel?"#DC2626":"#ccc"}} disabled={!sel} onClick={()=>setSent(true)}>🚩 Kirim Laporan</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════ NOTIF MODAL ═══════════════════ */
// Kirim via WhatsApp (link api.whatsapp.com): WhatsApp pengirim terbuka dengan pesan siap kirim.
// Nomor diambil dari kolom kontak penerima; kalau bukan nomor, pengirim memilih kontak sendiri di WhatsApp.
function waNumber(contact){
  const raw=String(contact||"").trim();
  if(!raw || raw.includes("@")) return "";
  let d=raw.replace(/\D/g,"");
  if(d.startsWith("0")) d="62"+d.slice(1);
  else if(d.startsWith("8")) d="62"+d;
  return d.length>=10 && d.length<=15 ? d : "";
}
const waMessage = c => `Halo *${c.to}*! 👋\n\n*${c.from}* ${c.company?`dari *${c.company}* `:""}mengirimkan *CapsuleMe* spesial untukmu! 📦\n\nTerbuka pada:\n📅 *${fmtLong(c.openAt)}*\n\n🔗 ${recipientLink(c)}\n\n_Pesan resmi via CapsuleMe._`;
// api.whatsapp.com/send dipakai langsung (bukan wa.me) karena pengalihan wa.me merusak emoji di pesan.
const waLink = c => { const n=waNumber(c.email); return `https://api.whatsapp.com/send?${n?`phone=${n}&`:""}text=${encodeURIComponent(waMessage(c))}`; };

function NotifModal({ capsule, onClose }) {
  const [tab,setTab]=useState("email");
  const theme = themeOf(capsule);
  const waText = waMessage(capsule);
  const waNo = waNumber(capsule.email);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="modal-hdr"><div className="modal-ttl">📬 Preview Notifikasi</div><button className="modal-close" onClick={onClose}>✕</button></div>
        <div className="modal-body">
          <div className="ntabs">
            <button className={`ntab ${tab==="email"?"on":""}`} onClick={()=>setTab("email")}>📧 Email</button>
            <button className={`ntab ${tab==="wa"?"on":""}`} onClick={()=>setTab("wa")}>💬 WhatsApp</button>
          </div>
          {tab==="email" && (
            <div className="email-shell">
              <div className="email-bar"><div className="edot" style={{background:"#FF5F57"}}/><div className="edot" style={{background:"#FEBC2E"}}/><div className="edot" style={{background:"#28C840"}}/><span style={{marginLeft:7,fontSize:10,color:"#666"}}>Kotak Masuk</span></div>
              <div className="email-meta">
                <div className="emrow"><span className="emlbl">Dari:</span><span>noreply@capsuleme.app</span></div>
                <div className="emrow"><span className="emlbl">Ke:</span><span>{capsule.email||capsule.to}</span></div>
                <div className="emrow"><span className="emlbl">Hal:</span><span style={{fontWeight:600}}>📦 Ada Capsule dari {capsule.from}</span></div>
              </div>
              <div>
                <div className="email-hdr2"><div className="email-logo2">Time<span style={{color:"#D6CFC7",fontStyle:"italic"}}>Capsule</span></div></div>
                <div className="email-cnt">
                  <span style={{display:"inline-block",padding:"2px 10px",borderRadius:20,fontSize:10,fontWeight:600,background:theme.accent+"18",color:theme.accent,marginBottom:10}}>{theme.emoji} {theme.label}</span>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:17,marginBottom:8,lineHeight:1.35}}>Halo, {capsule.to}! 👋<br/>Ada pesan istimewa untukmu.</div>
                  <div style={{fontSize:11,color:"#444",lineHeight:1.7,marginBottom:10}}><strong>{capsule.from}</strong>{capsule.company?` dari ${capsule.company}`:""} menyiapkan sesuatu spesial untukmu.</div>
                  <div className="email-locked-box"><div style={{fontSize:22,marginBottom:4}}>🔒</div><div style={{fontSize:10,color:"#6B6560"}}>Terbuka pada</div><div style={{fontSize:12,fontWeight:700,marginTop:3}}>{fmtLong(capsule.openAt)}</div></div>
                  <div style={{textAlign:"center",marginBottom:11}}><span className="email-cta2">🎁 Lihat Capsuleku</span></div>
                  <div className="email-trust2">🛡️ Dikirim resmi via CapsuleMe. Tidak perlu login.</div>
                </div>
                <div className="email-footer2"><div>© 2026 CapsuleMe</div><div>capsuleme.id</div></div>
              </div>
            </div>
          )}
          {tab==="wa" && (
            <div className="wa-shell">
              <div className="wa-top"><div className="wa-av">{initials(capsule.from||"CM")}</div><div><div className="wa-nm">{capsule.from}</div><div className="wa-st">Dikirim dari WhatsApp kamu</div></div></div>
              <div className="wa-body">
                <div className="wa-bubble"><div className="wa-txt">{waText}</div><div className="wa-time">09:00 ✓✓</div></div>
                <a className="wa-send" href={waLink(capsule)} target="_blank" rel="noopener noreferrer">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.7 14.9L2 22l5.2-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>
                  Kirim via WhatsApp
                </a>
                <div className="wa-hint">{waNo ? <>Akan terbuka chat ke <strong>+{waNo}</strong>. Periksa pesannya, lalu tekan kirim di WhatsApp.</> : <>Nomor WA penerima belum diisi. WhatsApp akan meminta kamu <strong>memilih kontak</strong> sendiri.</>}{capsule.localOnly && <><br/><strong>Perhatian:</strong> capsule ini hanya tersimpan di perangkat ini, jadi link-nya belum bisa dibuka penerima.</>}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════ LINK MODAL ═══════════════════ */
// Setelah capsule tersimpan. Belum ada pemberitahuan otomatis, jadi pengirim sendiri yang membagikan link-nya.
function SentModal({ capsule, onClose }) {
  const [copied,setCopied]=useState(false);
  const link = recipientLink(capsule);
  const copy = () => navigator.clipboard?.writeText(link).then(()=>{ setCopied(true); setTimeout(()=>setCopied(false),2000); },()=>{});
  return (
    <div className="suc-ov">
      <div className="suc-box sent" role="dialog" aria-modal="true" aria-labelledby="sent-ttl">
        <div className="suc-ico">{capsule.localOnly?"📦":"✉️"}</div>
        <div className="suc-ttl" id="sent-ttl">{capsule.localOnly ? "Tersimpan di perangkat ini" : "Surat siap dikirim!"}</div>
        {capsule.localOnly ? <>
          <div className="sent-p">Server sedang tidak tersedia, jadi link-nya belum bisa dibuka {capsule.to}. Buat ulang capsule ini saat server sudah normal.</div>
          <button className="sent-x" onClick={onClose}>Tutup</button>
        </> : <>
          <div className="sent-p"><strong>Satu langkah lagi:</strong> kirim link-nya ke {capsule.to}. CapsuleMe belum memberi tahu penerima secara otomatis.</div>
          <a className="wa-send" href={waLink(capsule)} target="_blank" rel="noopener noreferrer">Kirim via WhatsApp</a>
          <button className="sent-c" onClick={copy}>{copied?"Link tersalin":"Salin link"}</button>
          <div className="sent-n">{waNumber(capsule.email) ? `Terkirim dari WhatsApp kamu ke +${waNumber(capsule.email)}.` : "Terkirim dari WhatsApp kamu. Pilih kontaknya di sana."} Isi pesan tetap terkunci sampai {fmtLong(capsule.openAt)}.</div>
          <button className="sent-x" onClick={onClose}>Nanti saja, simpan di Kapsulku</button>
        </>}
      </div>
    </div>
  );
}

function LinkModal({ capsule, onClose, onPreview, onNotif }) {
  const [copied,setCopied]=useState(false);
  const link = recipientLink(capsule);
  function copy(){ navigator.clipboard?.writeText(link); setCopied(true); setTimeout(()=>setCopied(false),2000); }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{maxWidth:400}} onClick={e=>e.stopPropagation()}>
        <div className="modal-hdr"><div className="modal-ttl">⚙ Kelola Capsule</div><button className="modal-close" onClick={onClose}>✕</button></div>
        <div className="modal-body">
          <label style={{marginBottom:6}}>Link Penerima</label>
          <div className="link-row"><span className="link-url">🔗 {link}</span><button className={`copy-btn ${copied?"ok":""}`} onClick={copy}>{copied?"✓ Tersalin":"Salin"}</button></div>
          <div style={{display:"flex",flexDirection:"column",gap:7}}>
            <button className="btn-main" onClick={onPreview}>👁️ Preview Tampilan Penerima</button>
            <a className="wa-send" href={waLink(capsule)} target="_blank" rel="noopener noreferrer">💬 Kirim via WhatsApp</a>
            <button className="btn-main" style={{background:"#0F4C75"}} onClick={onNotif}>📬 Preview Notifikasi Email & WA</button>
          </div>
          {capsule.localOnly && <p style={{marginTop:10,fontSize:11,color:"#B45309",background:"#FFFBEB",border:"1px solid #FDE68A",borderRadius:8,padding:"8px 10px",textAlign:"center"}}>Capsule ini hanya tersimpan di perangkat ini karena server tidak tersedia saat dibuat. Link belum bisa dibuka dari perangkat lain.</p>}
          <p style={{marginTop:10,fontSize:10,color:"#6B6560",textAlign:"center"}}>Penerima tidak perlu login. Tidak ada data yang diminta.</p>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════ RECEIVER PAGE ═══════════════════ */
// Lama animasi buka surat (ms); harus sama dengan akhir animasi .lt-letter di CSS.
const LETTER_MS = 3300;
// Kapsul dan botol punya lebih banyak adegan; harus sama dengan akhir animasi .kp-paper di CSS, ditambah jeda untuk melihat suratnya terbentang.
const CAPSULE_MS = 5300;
// Peti harta: gembok dan tutupnya butuh waktu lebih lama; harus sama dengan akhir animasi .pt-stage .kp-paper di CSS, ditambah jeda yang sama.
const CHEST_MS = 6200;
// Gaya surat. id disimpan bersama capsule (kolom envelope). Daftar ini satu-satunya sumber: server menerima id apa pun yang bentuknya benar
// (lihat ENVELOPE_ID di netlify/functions/create-capsule.js), dan id yang tidak dikenal layar ini tampil sebagai amplop Klasik.
// edge = tepi, paper = kertas depan, body = badan amplop (terang, gelap), flap = penutup (terang, gelap).
// Gaya bergambar (bukan amplop) menambah tiga isian, dan hanya itu yang membedakannya bagi kode lain:
//   art   = komponen gambarnya; digambar di dalam .kp-stage (bidang 560 x 300) dan digerakkan CSS saat .is-open
//   thing = sebutannya di petunjuk ("Ketuk kapsul untuk membukanya")
//   ms    = lama semua adegannya sampai isi pesan ditampilkan; adegan di CSS harus selesai sebelum itu
// Menambah gaya bergambar: satu baris di sini, komponen gambarnya, dan CSS-nya. Pemilih, pratinjau, halaman penerima, dan server tidak diubah.
const ENVELOPES = [
  { id:"klasik",   label:"Klasik",   mood:"Pos udara, hangat",      edge:"repeating-linear-gradient(135deg,#C9922F 0 14px,#FFF9EF 14px 24px,#18284A 24px 38px,#FFF9EF 38px 48px)", paper:"linear-gradient(160deg,#FFFDF8,#F8EFDC)", ink:"#17130E", sub:"#6B6257", by:"#18284A", body:["#F6E9CD","#ECD9B0"], flap:["#F4E4C2","#E6CE9C"], inside:"#C9AE78" },
  { id:"romantis", label:"Romantis", mood:"Lembut, penuh cinta",    edge:"#B4234A", paper:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='84' height='84'%3E%3Cg fill='%23B4234A' fill-opacity='.13'%3E%3Cpath d='M20 30c-9-7-13-11-13-16a7 7 0 0 1 13-4 7 7 0 0 1 13 4c0 5-4 9-13 16z'/%3E%3Cpath d='M62 72c-6-5-9-8-9-11a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 3-3 6-9 11z'/%3E%3C/g%3E%3C/svg%3E\"),linear-gradient(160deg,#FFF8F8,#FBE3E6)", ink:"#5B1027", sub:"#80515E", by:"#A11D42", body:["#F6D3D9","#EBB6C0"], flap:["#EFC0C9","#DE98A6"], inside:"#A84460" },
  { id:"ceria",    label:"Ceria",    mood:"Pesta dan kejutan",      edge:"repeating-linear-gradient(90deg,#E4572E 0 22px,#E9A820 22px 44px,#2A9D8F 44px 66px,#2F7FD1 66px 88px)", paper:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='110' height='90'%3E%3Cg fill-opacity='.5'%3E%3Crect x='10' y='14' width='10' height='4' rx='2' fill='%23E4572E' transform='rotate(30 15 16)'/%3E%3Ccircle cx='52' cy='12' r='3' fill='%232A9D8F'/%3E%3Crect x='84' y='30' width='10' height='4' rx='2' fill='%23E9A820' transform='rotate(-35 89 32)'/%3E%3Ccircle cx='28' cy='58' r='3' fill='%237B4FC9'/%3E%3Crect x='62' y='68' width='10' height='4' rx='2' fill='%232F7FD1' transform='rotate(15 67 70)'/%3E%3C/g%3E%3C/svg%3E\"),#FFFDF7", ink:"#26214A", sub:"#5E5A78", by:"#C2401B", body:["#FFE3A3","#FBCF72"], flap:["#FFD37E","#F2B53F"], inside:"#C9812A" },
  { id:"resmi",    label:"Resmi",    mood:"Rapi, untuk perusahaan", edge:"#18284A", paper:"linear-gradient(160deg,#FFFFFF,#EEF1F6)", ink:"#18284A", sub:"#5A6478", by:"#8A6418", body:["#2B3F6B","#1F3056"], flap:["#354B7C","#253960"], inside:"#101B34" },
  { id:"elegan",   label:"Elegan",   mood:"Hitam emas, mewah",      edge:"linear-gradient(135deg,#F1C761,#A87922 45%,#F1C761)", paper:"linear-gradient(160deg,#23211D,#12110F)", ink:"#FFF3D6", sub:"#C9BFA9", by:"#F1C761", body:["#2A2723","#1B1916"], flap:["#36322C","#24211D"], inside:"#0C0B0A" },
  { id:"alam",     label:"Alam",     mood:"Tenang dan segar",       edge:"#5C7F5F", paper:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cg fill='%23436B4A' fill-opacity='.13'%3E%3Cpath d='M12 40C12 20 28 12 42 12c0 18-12 30-30 28z'/%3E%3Cpath d='M56 86c0-14 11-20 22-20 0 13-9 22-22 20z'/%3E%3C/g%3E%3C/svg%3E\"),linear-gradient(160deg,#FCFDF8,#EAF0E0)", ink:"#24382A", sub:"#5B6B5D", by:"#38663F", body:["#D5E1C9","#BDCFAE"], flap:["#C5D5B6","#A9C098"], inside:"#6E8A66" },
  { id:"lembut",   label:"Lembut",   mood:"Pastel, manis",          edge:"repeating-linear-gradient(135deg,#C9DDF5 0 16px,#FFFFFF 16px 26px,#F7D3E0 26px 42px,#FFFFFF 42px 52px)", paper:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='90'%3E%3Cg fill='%238E7CC3' fill-opacity='.2'%3E%3Cpath d='M20 8l3 9 9 3-9 3-3 9-3-9-9-3 9-3z'/%3E%3Ccircle cx='64' cy='60' r='5'/%3E%3C/g%3E%3C/svg%3E\"),linear-gradient(160deg,#FFFFFF,#F3EEFB)", ink:"#3E3560", sub:"#6C6488", by:"#7A4B9E", body:["#E6DDF5","#D5C8EC"], flap:["#DCD0F0","#C7B6E4"], inside:"#9A86BF" },
  { id:"tenang",   label:"Tenang",   mood:"Sederhana, khidmat",     edge:"#8A929C", paper:"linear-gradient(160deg,#FFFFFF,#F1F2F4)", ink:"#2C3138", sub:"#666D77", by:"#3E4751", body:["#E4E7EB","#D2D7DD"], flap:["#D9DDE2","#C3C9D1"], inside:"#8F98A3" },
  // Bergambar: warnanya dari sini hanya dipakai untuk tulisannya.
  { id:"kapsul",   label:"Kapsul",   mood:"Surat digulung, diikat tali, lalu dikunci di dalam kapsul. Saat waktunya tiba, koinnya berputar dan kapsulnya terbuka.", edge:"#18284A", paper:"#FFFAEE", ink:"#17130E", sub:"#6B6257", by:"#8A6418", body:["#3B588C","#18284A"], flap:["#FFE9A8","#A87922"], inside:"#0A1430", art:CapsuleArt, thing:"kapsul", ms:CAPSULE_MS },
  { id:"botol",    label:"Botol kaca", mood:"Surat digulung, diikat tali, lalu disimpan di botol kaca bening bersumbat gabus. Saat waktunya tiba, sumbatnya lepas dan suratnya meluncur keluar.", edge:"#8FA9B5", paper:"#FFFAEE", ink:"#17130E", sub:"#6B6257", by:"#8A6418", body:["#E4EFF3","#8FA9B5"], flap:["#EBC792","#8D5E2C"], inside:"#5E7987", art:BottleArt, thing:"botol", ms:CAPSULE_MS },
  { id:"peti",     label:"Peti harta", mood:"Surat digulung, diikat tali, lalu disimpan di peti kayu bergembok emas. Saat waktunya tiba, gemboknya jatuh, petinya terbuka, dan suratnya naik bersama cahaya emas.", edge:"#74431E", paper:"#FFFAEE", ink:"#17130E", sub:"#6B6257", by:"#8A6418", body:["#A4683A","#4A2810"], flap:["#FFE9A8","#A87922"], inside:"#2A1607", art:ChestArt, thing:"peti", ms:CHEST_MS },
];
// Cara isi surat muncul sesudah dibuka: langsung jadi, atau ditulis bolpoin. Pilihan kedua disimpan sebagai akhiran pada id gaya surat
// (mis. "peti-tulis"), karena kolom envelope dan server sudah menerima bentuk itu; jadi tanpa kolom baru. Gaya surat baru tidak boleh berakhiran ini.
const PEN = "-tulis";
const penned = id => typeof id==="string" && id.endsWith(PEN);
const shapeId = id => penned(id) ? id.slice(0,-PEN.length) : id;
const envelopeOf = id => ENVELOPES.find(e=>e.id===shapeId(id)) || ENVELOPES[0];
const envelopeVars = e => ({ "--e-edge":e.edge, "--e-paper":e.paper, "--e-ink":e.ink, "--e-sub":e.sub, "--e-by":e.by, "--e-b1":e.body[0], "--e-b2":e.body[1], "--e-f1":e.flap[0], "--e-f2":e.flap[1], "--e-in":e.inside });
// Saran amplop dari tema dan penerima. Duka dan cinta mengikuti tema; surat kantor selalu Resmi kecuali tema pesta.
const THEME_ENVELOPE = { birthday:"ceria", surprise:"ceria", christmas:"ceria", love:"romantis", anniversary:"romantis", sympathy:"tenang", newbaby:"lembut", friendship:"lembut", graduation:"elegan", achievement:"elegan", promotion:"elegan", lebaran:"alam", hajj:"alam", mothersday:"lembut", fathersday:"elegan", teachersday:"ceria", fasting:"alam", iftar:"alam", newhouse:"alam", motivation:"alam" };
function suggestEnvelope({ theme, recipientType }){
  const byTheme = THEME_ENVELOPE[theme] || "klasik";
  if (isBusiness(recipientType) && !["ceria","tenang"].includes(byTheme)) return "resmi";
  if (recipientType==="partner" && byTheme!=="tenang" && byTheme!=="ceria") return "romantis";
  return byTheme;
}
// Surat dari perusahaan memakai nama perusahaan; selain itu nama pengirim (company berisi hubungan, mis. "Sahabat").
const letterSender = c => (isBusiness(c.recipientType) && c.company) || c.from;

function EnvelopePicker({ form, avatar, onPick }) {
  const suggested = suggestEnvelope(form);
  const current = form.envelope || suggested;
  const [trying,setTrying]=useState(false);
  useEffect(()=>{ if(!trying) return; const t=setTimeout(()=>setTrying(false),openMs(current)+900); return()=>clearTimeout(t); },[trying,current]);
  const pick = id => { setTrying(false); onPick(id); };
  const sender = letterSender({...form, from:form.from.trim()||"Nama Kamu"});
  return (
    <>
      <div className="ev-grid">
        {ENVELOPES.filter(e=>e.art).map(e=>{ const Art=e.art; return (
          <button type="button" key={e.id} className={`ev-opt ev-wide ${current===e.id?"on":""}`} aria-pressed={current===e.id} onClick={()=>pick(e.id)}>
            <span className="kp-mini" aria-hidden="true"><Art seal={avatar} by={sender}/></span>
            <span><span className="ev-l">{e.label}</span><span className="ev-m">{e.mood}</span></span>
          </button>
        ); })}
        {ENVELOPES.filter(e=>!e.art).map(e=>(
          <button type="button" key={e.id} className={`ev-opt ${current===e.id?"on":""}`} style={envelopeVars(e)} aria-pressed={current===e.id} onClick={()=>pick(e.id)}>
            <span className="ev-mini" aria-hidden="true"><span/></span>
            <span className="ev-l">{e.label}</span>
            <span className="ev-m">{e.mood}</span>
            {suggested===e.id && <span className="ev-s">Disarankan</span>}
          </button>
        ))}
      </div>
      <div className="ev-prev">
        <LetterEnvelope key={current} style={current} to={form.to.trim()||"Nama Penerima"} by={sender} stamp={THEME_PHOTOS[form.theme]||THEME_HERO_FALLBACK} seal={avatar} open={trying} onOpen={()=>setTrying(true)} hint="Ketuk untuk mencoba animasinya" still/>
      </div>
    </>
  );
}

// Halaman tunggu: jawaban saat amplop terkunci diketuk, dan kalimat yang berganti setiap hari.
const KNOCK_LINES = ["Belum waktunya. Sabar ya.","Suratnya masih tersegel rapat.","Ada yang menulis ini khusus untukmu.","Hampir penasaran? Tunggu sampai harinya tiba."];
const DAILY_LINES = ["Seseorang meluangkan waktu untuk menulis ini kepadamu.","Hal baik memang layak ditunggu.","Coba tebak, kira-kira apa isinya?","Satu hari lagi terlewati, satu langkah lebih dekat.","Kira-kira siapa yang lebih tidak sabar, kamu atau pengirimnya?","Pesan ini sudah menunggumu sejak hari ia ditulis.","Simpan sedikit rasa penasaranmu untuk hari itu."];
const DAY = 86400000;
// Selisih tanggal kalender, supaya "besok" tetap berarti besok walau kurang dari 24 jam.
const daysUntil = iso => { const a=new Date(), b=new Date(iso); return Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(a.getFullYear(),a.getMonth(),a.getDate()))/DAY); };
const icsTime = d => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g,"");
function calendarLinks(c){
  const url=window.location.href, end=new Date(c.openAt).getTime()+15*60000;
  const title=`Buka surat dari ${letterSender(c)}`, text=`Suratmu di CapsuleMe sudah bisa dibuka: ${url}`;
  const esc=s=>s.replace(/[\\;,]/g,"\\$&").replace(/\r?\n/g,"\\n");
  const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CapsuleMe//ID","BEGIN:VEVENT",`UID:${c.id}@capsuleme`,`DTSTAMP:${icsTime(Date.now())}`,`DTSTART:${icsTime(c.openAt)}`,`DTEND:${icsTime(end)}`,`SUMMARY:${esc(title)}`,`DESCRIPTION:${esc(text)}`,"BEGIN:VALARM","ACTION:DISPLAY","TRIGGER:PT0M",`DESCRIPTION:${esc(title)}`,"END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
  return {
    google:`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${icsTime(c.openAt)}/${icsTime(end)}&details=${encodeURIComponent(text)}`,
    ics:`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`,
  };
}
function WaitingRoom({ capsule, cd }) {
  const days=daysUntil(capsule.openAt), soon=days<=0;
  const peek=capsule.peek || { photos:capsule.images?.length||0, words:String(capsule.message||"").trim().split(/\s+/).filter(Boolean).length };
  const start=new Date(capsule.createdAt||0).getTime(), end=new Date(capsule.openAt).getTime();
  const progress=capsule.createdAt && end>start ? Math.min(100,Math.max(3,(Date.now()-start)/(end-start)*100)) : null;
  const links=calendarLinks(capsule);
  return (
    <>
      <div className="wr-big">{soon ? "Hari ini!" : days===1 ? "Besok!" : <><b>{days}</b> hari lagi</>}</div>
      <div className="wr-line">{soon ? "Tinggal hitungan jam. Jangan jauh-jauh ya." : DAILY_LINES[Math.floor(Date.now()/DAY)%DAILY_LINES.length]}</div>
      <div className="rv-cd">{[{v:cd.d,l:"Hari"},{v:cd.h,l:"Jam"},{v:cd.m,l:"Menit"},{v:cd.s,l:"Detik"}].map(({v,l})=><div key={l} className="rv-cd-c"><div className="rv-cd-n">{String(v).padStart(2,"0")}</div><div className="rv-cd-l">{l}</div></div>)}</div>
      {progress!==null && <div className="wr-road"><div className="wr-bar" role="progressbar" aria-label="Perjalanan surat" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress)}><span style={{width:`${progress}%`}}/></div><div className="wr-ends"><span>Ditulis {fmtDate(capsule.createdAt)}</span><span>Dibuka {fmtDate(capsule.openAt)}</span></div></div>}
      {capsule.teaser && <figure className="wr-tease"><figcaption>Petunjuk dari {capsule.from}</figcaption><blockquote>{capsule.teaser}</blockquote></figure>}
      <div className="wr-peek">Di dalamnya ada <strong>{peek.words} kata</strong>{peek.photos>0 && <> dan <strong>{peek.photos} foto</strong></>} untukmu.</div>
      <div className="rv-when"><DIcon name="calendar" size={18}/>Terbuka pada <strong>{fmtLong(capsule.openAt)} {readerZone(capsule.openAt)}</strong></div>
      <div className="wr-remind">
        <span>Ingatkan aku di hari itu</span>
        <a className="wr-b" href={links.google} target="_blank" rel="noopener noreferrer">Google Kalender</a>
        <a className="wr-b" href={links.ics} download="surat-capsuleme.ics">Kalender iPhone / lainnya</a>
      </div>
    </>
  );
}

const openMs = style => envelopeOf(style).ms || LETTER_MS;
const lessMotion = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
// Gambar kapsul mengikuti logo: ujung biru tua, gelang emas, kaca, dan surat tergulung di dalamnya. Koordinatnya 560 x 300, pusatnya 280,150.
// Koin memegang palang yang menahan kedua belahan. Diputar 450 derajat, palangnya sejajar dengan sambungan dan kapsulnya bisa terbuka.
const CAP_LOOPS = ["M280 147C262 116 226 98 216 116C208 132 246 146 280 150","M280 147C298 116 334 98 344 116C352 132 314 146 280 150"];
const CAP_TAILS = [["kp-tail-l","M279 151C268 170 258 180 250 206"],["kp-tail-r","M281 151C292 168 300 184 312 202"]];
const Cord = ({ d, cls="" }) => <>{[["#5E1512",7],["#A8322B",5],["#D9766C",1.4]].map(([c,w])=><path key={w} className={`kp-cord ${cls}`} d={d} pathLength="1" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round"/>)}</>;
const Rolled = ({ cls }) => (
  <g className={cls}>
    <path d="M146 104A12 46 0 0 0 146 196H414A12 46 0 0 0 414 104Z" fill="url(#kp-sheet)"/>
    <path d="M135 166C210 161 330 172 408 166" fill="none" stroke="#A98449" strokeOpacity=".55" strokeWidth="1.6"/>
    <path d="M135 168.500C210 163.500 330 174.500 408 168.500" fill="none" stroke="#FFF8E6" strokeOpacity=".7" strokeWidth="1.4"/>
    <ellipse cx="414" cy="150" rx="12" ry="46" fill="#E8CF9C" stroke="#B08B4F" strokeWidth="1.2"/>
    <ellipse cx="414.500" cy="151" rx="8.500" ry="33" fill="#D7B87F" stroke="#A07A40" strokeWidth="1.2"/>
    <ellipse cx="415" cy="152" rx="5" ry="20" fill="#B8935A" stroke="#8A6630" strokeWidth="1.2"/>
  </g>
);
const CapHalf = ({ cls, flip }) => (
  <g className={cls}><g transform={flip?"translate(560 0) scale(-1 1)":undefined}>
    <rect x="124" y="78" width="146" height="144" fill="url(#kp-glass)"/>
    <path d="M130 92H262" stroke="#fff" strokeOpacity=".85" strokeWidth="7" strokeLinecap="round"/>
    <path d="M130 105H236" stroke="#fff" strokeOpacity=".4" strokeWidth="2.500" strokeLinecap="round"/>
    <path d="M130 211H262" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round"/>
    <path d="M124 78.500H270M124 221.500H270" stroke="#6E83A6" strokeOpacity=".7" strokeWidth="1.500"/>
    <path d="M116 76H96A74 74 0 0 0 96 224H116Z" fill="url(#kp-navy)"/>
    <path d="M44 122C52 100 70 88 100 87" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="7" strokeLinecap="round"/>
    <path d="M52 192C64 207 80 213 102 213" fill="none" stroke="#7F9BCB" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round"/>
    <rect x="110" y="73" width="16" height="154" rx="4" fill="url(#kp-gold)"/>
    <path d="M115 74V226M121 74V226" stroke="#7A5210" strokeOpacity=".45" strokeWidth="1"/>
    <rect x="264" y="72" width="16" height="156" rx="3" fill="url(#kp-gold)"/>
    <path d="M269 73V227" stroke="#7A5210" strokeOpacity=".45" strokeWidth="1"/>
    <rect x="279" y="72" width="1.200" height="156" fill="#5E3E0A"/>
    <rect x="214" y="134" width="19" height="32" rx="5" fill="url(#kp-gold)" stroke="#8A5E14" strokeWidth="1"/>
  </g></g>
);
// Dipakai kapsul dan botol: warna gulungan, gulungan yang diikat tali, dan surat yang sudah terbentang.
const RollPaint = () => (
  <>
    <linearGradient id="kp-sheet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#DDC28D"/><stop offset=".2" stopColor="#FFF6DF"/><stop offset=".48" stopColor="#F6E5BE"/><stop offset=".84" stopColor="#CFAE74"/><stop offset="1" stopColor="#B8935A"/></linearGradient>
    <radialGradient id="kp-face" cx=".35" cy=".28" r=".85"><stop offset="0" stopColor="#FFF0BD"/><stop offset=".4" stopColor="#E3B451"/><stop offset="1" stopColor="#94661A"/></radialGradient>
    <radialGradient id="kp-light"><stop offset="0" stopColor="#FFF7D6"/><stop offset=".35" stopColor="#FFDF8C" stopOpacity=".75"/><stop offset="1" stopColor="#FFD56B" stopOpacity="0"/></radialGradient>
    <radialGradient id="kp-dark"><stop offset="0" stopColor="#271C0C" stopOpacity=".34"/><stop offset="1" stopColor="#271C0C" stopOpacity="0"/></radialGradient>
  </>
);
const TiedRoll = () => (
  <g className="kp-roll">
    <Rolled cls="kp-spare"/>
    <Rolled cls="kp-main"/>
    <g className="kp-string">
      {[274,283,292].map(x=><Cord key={x} d={`M${x} 104A12 46 0 0 0 ${x} 196`}/>)}
      {CAP_TAILS.map(([c,d])=><g key={c} className={c}><Cord d={d}/></g>)}
      {CAP_LOOPS.map(d=><Cord key={d} d={d} cls="kp-loop"/>)}
      <ellipse cx="280" cy="149" rx="9" ry="7.500" fill="#A8322B" stroke="#5E1512" strokeWidth="1.500"/>
    </g>
  </g>
);
const Unrolled = ({ to }) => <span className="kp-paper"><b>Untuk {to}</b><i/><i/><i/><i/><i/></span>;
function CapsuleArt({ seal, by, to }) {
  return (
    <span className="kp-stage">
      <svg viewBox="0 0 560 300" focusable="false">
        <defs>
          <linearGradient id="kp-navy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2C4675"/><stop offset=".2" stopColor="#3B588C"/><stop offset=".45" stopColor="#18284A"/><stop offset=".82" stopColor="#0A1430"/><stop offset="1" stopColor="#26406F"/></linearGradient>
          <linearGradient id="kp-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A87922"/><stop offset=".16" stopColor="#FFE9A8"/><stop offset=".4" stopColor="#D7A33C"/><stop offset=".76" stopColor="#8A5E14"/><stop offset="1" stopColor="#D9AE55"/></linearGradient>
          <linearGradient id="kp-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C9D8EE" stopOpacity=".75"/><stop offset=".22" stopColor="#fff" stopOpacity=".32"/><stop offset=".55" stopColor="#DCE7F6" stopOpacity=".1"/><stop offset=".85" stopColor="#9FB4D4" stopOpacity=".3"/><stop offset="1" stopColor="#6E88B2" stopOpacity=".6"/></linearGradient>
          <RollPaint/>
          <clipPath id="kp-round"><circle cx="280" cy="150" r="28"/></clipPath>
        </defs>
        <ellipse className="kp-shade" cx="280" cy="252" rx="236" ry="20" fill="url(#kp-dark)"/>
        <g className="kp-l"><rect x="118" y="78" width="162" height="144" fill="#B9C9E2" fillOpacity=".4"/></g>
        <g className="kp-r"><rect x="280" y="78" width="162" height="144" fill="#B9C9E2" fillOpacity=".4"/></g>
      </svg>
      {to && <Unrolled to={to}/>}
      <svg viewBox="0 0 560 300" focusable="false">
        <g className="kp-glow"><ellipse cx="280" cy="150" rx="190" ry="150" fill="url(#kp-light)"/></g>
        <TiedRoll/>
        <g className="kp-whole">
          <CapHalf cls="kp-l"/><CapHalf cls="kp-r" flip/>
          <g className="kp-coin">
            <ellipse cx="280" cy="155" rx="43" ry="42" fill="#271C0C" fillOpacity=".3"/>
            <g className="kp-turn">
              <rect x="219" y="142" width="122" height="16" rx="8" fill="#C08F31" stroke="#7A5210" strokeWidth="1.500"/>
              <path d="M227 146.500H333" stroke="#FFE9A8" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round"/>
            </g>
            <circle cx="280" cy="150" r="41" fill="url(#kp-face)" stroke="#8A5E14" strokeWidth="1.500"/>
            <g className="kp-turn">
              <circle cx="280" cy="150" r="36.500" fill="none" stroke="#7A5210" strokeOpacity=".5" strokeWidth="6" strokeDasharray="1.700 3.030"/>
              <circle cx="280" cy="150" r="30" fill="none" stroke="#8A5E14" strokeWidth="1.500"/>
              {seal ? <image href={seal} x="252" y="122" width="56" height="56" preserveAspectRatio="xMidYMid slice" clipPath="url(#kp-round)"/>
                : <><text x="280" y="160.200" textAnchor="middle" className="kp-ini" fill="#FFE9A8">{initials(by)}</text><text x="280" y="159" textAnchor="middle" className="kp-ini" fill="#5E3E0A">{initials(by)}</text></>}
            </g>
          </g>
        </g>
      </svg>
    </span>
  );
}
// Botol kaca bening yang rebah, lehernya di kanan. Surat gulungnya dikecilkan supaya muat lewat leher; ukuran dan letak akhirnya sama dengan di kapsul.
const BOTTLE = "M60 72H322C366 72 380 106 418 110H474V190H418C380 194 366 228 322 228H60A26 26 0 0 1 34 202V98A26 26 0 0 1 60 72Z";
function BottleArt({ seal, by, to }) {
  return (
    <span className="kp-stage">
      <svg viewBox="0 0 560 300" focusable="false">
        <defs>
          <linearGradient id="bt-clear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7C97A5" stopOpacity=".5"/><stop offset=".08" stopColor="#DCE9EE" stopOpacity=".34"/><stop offset=".2" stopColor="#fff" stopOpacity=".08"/><stop offset=".8" stopColor="#fff" stopOpacity="0"/><stop offset=".93" stopColor="#B9CDD6" stopOpacity=".3"/><stop offset="1" stopColor="#6C8897" stopOpacity=".56"/></linearGradient>
          <linearGradient id="bt-base" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6C8897" stopOpacity=".62"/><stop offset=".45" stopColor="#E6F0F4" stopOpacity=".6"/><stop offset="1" stopColor="#8FA9B5" stopOpacity=".28"/></linearGradient>
          <linearGradient id="bt-lip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8BA5B2" stopOpacity=".8"/><stop offset=".16" stopColor="#fff" stopOpacity=".9"/><stop offset=".42" stopColor="#DCE9EE" stopOpacity=".34"/><stop offset=".8" stopColor="#A9C0CA" stopOpacity=".5"/><stop offset="1" stopColor="#6C8897" stopOpacity=".8"/></linearGradient>
          <linearGradient id="bt-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B98549"/><stop offset=".22" stopColor="#EBC792"/><stop offset=".55" stopColor="#CF9D60"/><stop offset="1" stopColor="#8D5E2C"/></linearGradient>
          <RollPaint/>
          <clipPath id="bt-round"><circle cx="424" cy="220" r="23"/></clipPath>
        </defs>
        <ellipse className="kp-shade" cx="262" cy="245" rx="246" ry="18" fill="url(#kp-dark)"/>
        <ellipse className="kp-shade" cx="206" cy="241" rx="128" ry="6" fill="#FFF8E0" fillOpacity=".85"/>
        <g className="bt-glass">
          <path d={BOTTLE} fill="#F4FAFC" fillOpacity=".34"/>
          <ellipse cx="484" cy="150" rx="8" ry="38" fill="#7C97A5" fillOpacity=".3"/>
        </g>
      </svg>
      {to && <Unrolled to={to}/>}
      <svg viewBox="0 0 560 300" focusable="false">
        <g className="kp-glow"><ellipse cx="280" cy="150" rx="190" ry="150" fill="url(#kp-light)"/></g>
        <g className="bt-slip"><g className="bt-lift"><TiedRoll/></g></g>
        <g className="bt-glass">
          <g className="bt-cork">
            <path d="M444 119L520 115A9 35 0 0 1 520 185L444 181A8 31 0 0 1 444 119Z" fill="url(#bt-wood)"/>
            <path d="M458 132h7M476 146h10M462 163h9M490 129h7M494 171h9M482 176h5M500 150h6M450 150h5" stroke="#7A4E20" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round"/>
            <ellipse cx="520" cy="150" rx="9" ry="35" fill="#EBCB9A" stroke="#A87842" strokeWidth="1.2"/>
            <path d="M518 132v5M522 150v6M517 166v4" stroke="#A87842" strokeOpacity=".7" strokeWidth="2.500" strokeLinecap="round"/>
          </g>
          <path d={BOTTLE} fill="url(#bt-clear)"/>
          <path d="M60 72H68C50 96 50 204 68 228H60A26 26 0 0 1 34 202V98A26 26 0 0 1 60 72Z" fill="url(#bt-base)"/>
          <path d="M72 80H320C360 81 376 114 416 118H464M72 220H320C360 219 376 186 416 182H464" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.500"/>
          <path d="M84 95H312" stroke="#fff" strokeOpacity=".95" strokeWidth="9" strokeLinecap="round"/>
          <path d="M84 108H216M232 108H252" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round"/>
          <path d="M334 97C360 103 374 122 404 127M420 127H452" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="6" strokeLinecap="round"/>
          <path d="M84 211H300" stroke="#fff" strokeOpacity=".55" strokeWidth="3.500" strokeLinecap="round"/>
          <path d="M336 208C360 200 374 182 408 177" fill="none" stroke="#7C97A5" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round"/>
          <path d={BOTTLE} fill="none" stroke="#5E7987" strokeOpacity=".85" strokeWidth="1.800"/>
          <path d="M466 103A9 47 0 0 0 466 197H484A9 47 0 0 0 484 103Z" fill="url(#bt-lip)" stroke="#5E7987" strokeOpacity=".8" strokeWidth="1.500"/>
          <path d="M484 103A9 47 0 0 0 484 197" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.500"/>
          {[415,422,429].map(x=><g key={x} fill="none" strokeLinecap="round"><path d={`M${x} 109A10 41 0 0 0 ${x} 191`} stroke="#6F5126" strokeWidth="6"/><path d={`M${x} 109A10 41 0 0 0 ${x} 191`} stroke="#D6B071" strokeWidth="4"/></g>)}
          <g className="bt-tag">
            <circle cx="425" cy="224" r="33" fill="#271C0C" fillOpacity=".22"/>
            <circle cx="424" cy="220" r="33" fill="url(#kp-face)" stroke="#8A5E14" strokeWidth="1.500"/>
            <circle cx="424" cy="220" r="25.500" fill="none" stroke="#8A5E14" strokeWidth="1.500"/>
            <path d="M424 184V192" stroke="#6F5126" strokeWidth="5" strokeLinecap="round"/>
            {seal ? <image href={seal} x="401" y="197" width="46" height="46" preserveAspectRatio="xMidYMid slice" clipPath="url(#bt-round)"/>
              : <><text x="424" y="229.700" textAnchor="middle" className="kp-ini" fill="#FFE9A8">{initials(by)}</text><text x="424" y="228.500" textAnchor="middle" className="kp-ini" fill="#5E3E0A">{initials(by)}</text></>}
          </g>
        </g>
      </svg>
    </span>
  );
}
// Peti harta dari kayu tua, dilihat dari depan: tutup melengkung, sabuk besi berpaku emas, dan gembok emas berfoto pengirim. Urutan gambarnya menentukan yang
// menutupi: bagian dalam tutup, rongga, cahaya, surat gulung, harta, lalu badan peti. Gulungannya menunggu di balik badan peti dan naik dari sana.
const CHEST_COINS = [[128,147],[158,143],[190,146],[222,141],[254,145],[306,145],[338,141],[370,146],[402,143],[432,147],[143,136],[176,133],[208,131],[241,133],[320,133],[352,131],[385,133],[417,136],[192,122],[226,121],[334,121],[368,122]];
const CHEST_GEMS = [[166,128,"#C02942","#FF9AA8"],[270,136,"#1E8E5A","#9BF0C4"],[296,133,"#2D5FC4","#A9C8FF"],[398,128,"#C02942","#FF9AA8"]];
const CHEST_SPARKS = [[150,92,7],[196,52,5],[238,84,4],[326,60,6],[372,94,4],[414,58,7],[110,40,4],[452,24,5]];
const star = (x,y,r) => `M${x} ${y-r*2}L${x+r*.45} ${y-r*.45}L${x+r*2} ${y}L${x+r*.45} ${y+r*.45}L${x} ${y+r*2}L${x-r*.45} ${y+r*.45}L${x-r*2} ${y}L${x-r*.45} ${y-r*.45}Z`;
const Rivets = ({ at }) => <>{at.map(([x,y])=><g key={`${x} ${y}`}><circle cx={x} cy={y+1} r="3.600" fill="#17110A" fillOpacity=".6"/><circle cx={x} cy={y} r="3.200" fill="#E3B451"/><circle cx={x-.8} cy={y-1} r="1.200" fill="#FFF3C8"/></g>)}</>;
function ChestArt({ seal, by, to }) {
  return (
    <span className="kp-stage pt-stage">
      <svg viewBox="0 0 560 300" focusable="false">
        <defs>
          <linearGradient id="pt-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8A5429"/><stop offset=".45" stopColor="#74431E"/><stop offset="1" stopColor="#4A2810"/></linearGradient>
          <linearGradient id="pt-dome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5E3415"/><stop offset=".2" stopColor="#A4683A"/><stop offset=".55" stopColor="#7E4A22"/><stop offset="1" stopColor="#4F2B12"/></linearGradient>
          <linearGradient id="pt-iron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7C828A"/><stop offset=".35" stopColor="#555B63"/><stop offset="1" stopColor="#2B2F35"/></linearGradient>
          <linearGradient id="pt-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF0BD"/><stop offset=".35" stopColor="#E8BA55"/><stop offset=".7" stopColor="#B8822A"/><stop offset="1" stopColor="#8A5E14"/></linearGradient>
          <linearGradient id="pt-silk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A1420"/><stop offset=".6" stopColor="#8E2435"/><stop offset="1" stopColor="#C4553F"/></linearGradient>
          <linearGradient id="pt-deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2A1607"/><stop offset="1" stopColor="#8A5A14"/></linearGradient>
          <linearGradient id="pt-rays" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#FFE28A" stopOpacity=".95"/><stop offset=".45" stopColor="#FFD56B" stopOpacity=".42"/><stop offset="1" stopColor="#FFD56B" stopOpacity="0"/></linearGradient>
          <RollPaint/>
          <clipPath id="pt-round"><circle cx="280" cy="195" r="23"/></clipPath>
          <clipPath id="pt-face"><rect x="238" y="160" width="84" height="78" rx="17"/></clipPath>
        </defs>
        <ellipse className="kp-shade" cx="280" cy="264" rx="226" ry="18" fill="url(#kp-dark)"/>
      </svg>
      {to && <Unrolled to={to}/>}
      <svg viewBox="0 0 560 300" focusable="false">
        <g className="pt-away">
          <g className="pt-under">
            <path d="M92 122V52C92 22 132 6 178 6H382C428 6 468 22 468 52V122Z" fill="url(#pt-dome)" stroke="#2F1808" strokeWidth="2"/>
            <path d="M108 122V58C108 34 142 20 182 20H378C418 20 452 34 452 58V122Z" fill="url(#pt-silk)" stroke="#D7A33C" strokeWidth="3"/>
            <path d="M196 22V122M280 20V122M364 22V122" stroke="#3E0C16" strokeOpacity=".5" strokeWidth="3"/>
            <path d="M200 23V122M284 21V122M368 23V122" stroke="#E98A7C" strokeOpacity=".35" strokeWidth="1.500"/>
          </g>
          <path d="M100 118H460L470 156H90Z" fill="url(#pt-deep)"/>
        </g>
        <g className="kp-glow"><ellipse cx="280" cy="130" rx="210" ry="130" fill="url(#kp-light)"/></g>
        <g className="pt-beam">
          <path d="M112 146L-6 -84H566L448 146Z" fill="url(#pt-rays)"/>
          <path d="M170 146L96 -84H176L214 146ZM262 146L244 -84H316L298 146ZM346 146L384 -84H464L390 146Z" fill="url(#pt-rays)" fillOpacity=".7"/>
        </g>
        <TiedRoll/>
        <g className="pt-away">
          {CHEST_COINS.slice().reverse().map(([x,y])=><g key={`${x} ${y}`}><ellipse cx={x} cy={y+3} rx="18" ry="8" fill="#8A5E14"/><ellipse cx={x} cy={y} rx="18" ry="8" fill="#F0C661" stroke="#9A6B1B" strokeWidth="1"/><ellipse cx={x-1} cy={y-.5} rx="11.500" ry="4.500" fill="none" stroke="#FFF0BD" strokeWidth="1.300"/></g>)}
          {CHEST_GEMS.map(([x,y,c,l])=><g key={x}><path d={`M${x-11} ${y-2}L${x-6} ${y-9}H${x+6}L${x+11} ${y-2}L${x} ${y+10}Z`} fill={c} stroke="#1B0E05" strokeOpacity=".5"/><path d={`M${x-11} ${y-2}H${x+11}M${x-4} ${y-2}L${x} ${y+9}L${x+4} ${y-2}L${x} ${y-9}Z`} fill={l} fillOpacity=".45" stroke={l} strokeWidth=".8"/></g>)}
          <path d="M94 152H466L458 258A7 7 0 0 1 451 264H109A7 7 0 0 1 102 258Z" fill="url(#pt-wood)" stroke="#2F1808" strokeWidth="2"/>
          <path d="M98 192H462M100 222H460" stroke="#2F1808" strokeOpacity=".75" strokeWidth="2.500"/>
          <path d="M98 194.500H462M100 224.500H460" stroke="#C48A55" strokeOpacity=".4" strokeWidth="1.200"/>
          <path d="M116 178C150 173 190 183 236 177M330 181C370 175 410 184 446 178M112 208C160 213 200 203 246 209M322 207C360 213 404 203 448 210M118 238C164 233 204 243 250 237M316 240C366 234 404 244 444 238" fill="none" stroke="#3A1F0C" strokeOpacity=".5" strokeWidth="1.500" strokeLinecap="round"/>
          <path d="M94 152H113L120 264H109A7 7 0 0 1 102 258ZM466 152H447L440 264H451A7 7 0 0 0 458 258Z" fill="url(#pt-iron)" stroke="#1C1F23" strokeWidth="1"/>
          <path d="M152 152H180L181 264H156ZM408 152H380L379 264H404Z" fill="url(#pt-iron)" stroke="#1C1F23" strokeWidth="1"/>
          <path d="M101 248H459L458 258A7 7 0 0 1 451 264H109A7 7 0 0 1 102 258Z" fill="url(#pt-iron)" stroke="#1C1F23" strokeWidth="1"/>
          <rect x="88" y="150" width="384" height="15" rx="4" fill="url(#pt-iron)" stroke="#1C1F23" strokeWidth="1"/>
          <path d="M92 152.500H468" stroke="#E3B451" strokeWidth="2" strokeLinecap="round"/>
          <Rivets at={[[103,158],[457,158],[166,158],[394,158],[167,182],[168,208],[168,234],[393,182],[392,208],[392,234],[112,256],[448,256],[168,256],[392,256],[224,256],[280,256],[336,256]]}/>
        </g>
        <g className="pt-spark">{CHEST_SPARKS.map(([x,y,r])=><path key={x} d={star(x,y,r)} fill="#FFF3C8" stroke="#E3B451" strokeWidth=".8"/>)}</g>
        <g className="pt-lid">
          <path d="M88 152V112C88 72 130 50 178 50H382C430 50 472 72 472 112V152Z" fill="url(#pt-dome)" stroke="#2F1808" strokeWidth="2"/>
          <path d="M104 80C150 74 410 74 456 80M91 108H469" fill="none" stroke="#2F1808" strokeOpacity=".7" strokeWidth="2.500"/>
          <path d="M104 82.500C150 76.500 410 76.500 456 82.500M91 110.500H469" fill="none" stroke="#D39A63" strokeOpacity=".4" strokeWidth="1.200"/>
          <path d="M196 64C230 60 270 68 300 63M188 94C226 99 262 89 306 95M110 124C130 120 142 128 150 124M190 124C214 129 234 119 250 125M312 124C334 119 356 129 376 123M330 92C346 96 360 90 372 94" fill="none" stroke="#3A1F0C" strokeOpacity=".5" strokeWidth="1.500" strokeLinecap="round"/>
          <path d="M88 152V112C88 96 95 82 107 72L117 84C110 92 107 101 107 112V152ZM472 152V112C472 96 465 82 453 72L443 84C450 92 453 101 453 112V152Z" fill="url(#pt-iron)" stroke="#1C1F23" strokeWidth="1"/>
          <path d="M152 152V53C160 51 170 50 180 50V152ZM408 152V53C400 51 390 50 380 50V152Z" fill="url(#pt-iron)" stroke="#1C1F23" strokeWidth="1"/>
          <path d="M130 62C150 55 166 54 184 54H376C394 54 410 55 430 62" fill="none" stroke="#FFD9A6" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round"/>
          <rect x="84" y="136" width="392" height="15" rx="4" fill="url(#pt-iron)" stroke="#1C1F23" strokeWidth="1"/>
          <path d="M88 138.500H472" stroke="#E3B451" strokeWidth="2" strokeLinecap="round"/>
          <Rivets at={[[97,144],[463,144],[166,144],[394,144],[166,66],[166,92],[166,118],[394,66],[394,92],[394,118],[98,112],[462,112]]}/>
          <path d="M250 112H310V146A8 8 0 0 1 302 154H258A8 8 0 0 1 250 146Z" fill="#8F6420" stroke="#4E340A" strokeWidth="1.500"/>
          <path d="M255 116.500H305" stroke="#E8BA55" strokeOpacity=".9" strokeWidth="2" strokeLinecap="round"/>
        </g>
        <g className="pt-lock">
          <rect x="242" y="166" width="84" height="78" rx="17" fill="#140C04" fillOpacity=".38"/>
          <g className="pt-bow">
            <path d="M258 168V146A22 22 0 0 1 302 146V168" fill="none" stroke="#6E4A10" strokeWidth="13" strokeLinecap="round"/>
            <path d="M258 168V146A22 22 0 0 1 302 146V168" fill="none" stroke="#DDAE4C" strokeWidth="9.500" strokeLinecap="round"/>
            <path d="M255.500 164V146A24.500 24.500 0 0 1 288 123" fill="none" stroke="#FFF3C8" strokeOpacity=".9" strokeWidth="2.200" strokeLinecap="round"/>
          </g>
          <rect x="238" y="160" width="84" height="78" rx="17" fill="url(#pt-gold)" stroke="#7A5210" strokeWidth="2"/>
          <rect x="243" y="165" width="74" height="68" rx="13" fill="none" stroke="#FFF6D8" strokeOpacity=".65" strokeWidth="1.500"/>
          <circle cx="280" cy="195" r="27" fill="url(#kp-face)" stroke="#7A5210" strokeWidth="1.500"/>
          {seal ? <image href={seal} x="257" y="172" width="46" height="46" preserveAspectRatio="xMidYMid slice" clipPath="url(#pt-round)"/>
            : <><text x="280" y="204.700" textAnchor="middle" className="kp-ini" fill="#FFE9A8">{initials(by)}</text><text x="280" y="203.500" textAnchor="middle" className="kp-ini" fill="#5E3E0A">{initials(by)}</text></>}
          <path d="M280 224.500a3.600 3.600 0 0 1 1.800 6.700l1 4.300h-5.600l1-4.300a3.600 3.600 0 0 1 1.800-6.700Z" fill="#3E2606"/>
          <g clipPath="url(#pt-face)"><g className="pt-shine"><path d="M192 244L222 154H240L210 244ZM218 244L248 154H253L223 244Z" fill="#fff" fillOpacity=".7"/></g></g>
          <g className="pt-star"><path d={star(314,170,9)} fill="#fff" stroke="#FFE9A8" strokeWidth="1"/></g>
        </g>
      </svg>
    </span>
  );
}
function LetterEnvelope({ style, to, by, stamp, onStampError, seal, open, onOpen, hint, still, locked }) {
  const ref = useRef(), look = envelopeOf(style), Art = look.art, thing = look.thing || "surat";
  const [knocks,setKnocks]=useState(0);
  // Huruf tulisan tangannya diambil selagi suratnya belum dibuka, supaya sudah siap saat bolpoin mulai menulis.
  const byPen = penned(style);
  useEffect(()=>{ if(byPen) document.fonts?.load?.("500 29px Caveat").catch(()=>{}); },[byPen]);
  useEffect(()=>{ if(open && !still && ref.current) ref.current.scrollIntoView({ block:"center", behavior:lessMotion()?"auto":"smooth" }); },[open,still]);
  return (
    <div className={`lt-scene ${open?"is-open":""}`} style={envelopeVars(look)} ref={ref}>
      <div className="lt-float">
        <button type="button" className="lt-btn" onClick={locked?()=>setKnocks(n=>n+1):onOpen} disabled={open} aria-label={`${to}, kamu dapat surat dari ${by}. ${locked?"Masih terkunci":"Buka surat"}`}>
          {Art ? <span key={knocks} className={`kp-card ${open?"":knocks?"kp-stuck":locked?"":"kp-idle"}`} aria-hidden="true">
            <span className="kp-text"><span className="lt-to">{to},</span><span className="lt-line">kamu dapat surat dari</span><span className="lt-by">{by}</span></span>
            <Art seal={seal} by={by} to={to}/>
          </span> : <span key={knocks} className={`lt-card ${knocks?"lt-knock":""}`} aria-hidden="true">
            <span className="lt-face lt-front">
              <span className="lt-paper-in">
                <span className="lt-brand">Capsule<em>Me</em></span>
                <span className="lt-stamp"><img src={stamp} alt="" onError={onStampError}/></span>
                <span className="lt-to">{to},</span>
                <span className="lt-line">kamu dapat surat dari</span>
                <span className="lt-by">{by}</span>
                {locked && <span className="lt-lock"><DIcon name="lock" size={22} sw={2}/></span>}
              </span>
            </span>
            <span className="lt-face lt-back">
              <span className="lt-inside"/>
              <span className="lt-letter"><b>Untuk {to}</b><i/><i/><i/></span>
              <span className="lt-pocket"/>
              <span className="lt-fold"/>
              <span className="lt-flap"/>
              <span className="lt-seal">{seal ? <img src={seal} alt=""/> : initials(by)}</span>
            </span>
          </span>}
        </button>
      </div>
      <div className="lt-hint" aria-live="polite">{open ? `Membuka ${thing}…` : locked&&knocks ? KNOCK_LINES[(knocks-1)%KNOCK_LINES.length] : hint||`Ketuk ${thing} untuk membukanya`}</div>
    </div>
  );
}

// Bolpoin menulis isi surat baris demi baris. Teksnya utuh sejak awal (pembaca layar dan salin teks tetap jalan); yang dibuka sedikit demi sedikit
// hanya tirainya. Kalau letak barisnya tidak bisa diukur, atau gerakan dikurangi di perangkat penerima, suratnya langsung tampil penuh.
const PEN_CHAR_MS = 55, PEN_MIN_MS = 1800, PEN_MAX_MS = 30000, PEN_LINE_MS = 170;
function penLines(el) {
  const range = document.createRange(); range.selectNodeContents(el);
  if (!range.getClientRects) return [];
  const box = el.getBoundingClientRect(), high = parseFloat(getComputedStyle(el).lineHeight) || 40, lines = [];
  for (const r of range.getClientRects()) {
    if (r.width < 1) continue;
    const top = r.top-box.top+r.height/2-high/2, last = lines[lines.length-1];
    // Satu baris bisa terdiri dari beberapa potongan (emoji, huruf lain): digabung.
    if (last && Math.abs(last.top-top) < high/2) { last.left=Math.min(last.left,r.left-box.left); last.right=Math.max(last.right,r.right-box.left); }
    else lines.push({ top, high, left:r.left-box.left, right:r.right-box.left });
  }
  return lines;
}
// follow = layar ikut turun bersama bolpoin, sampai penerima menggulir atau menyentuh sendiri; sesudah itu layarnya milik penerima.
const PEN_HANDS = ["wheel","touchstart","pointerdown","keydown"];
function PennedMessage({ text, follow }) {
  const ink = useRef(), pen = useRef();
  const [writing,setWriting]=useState(()=>!lessMotion());
  useEffect(()=>{
    const el=ink.current;
    if (!writing || !el) return;
    let lines=penLines(el), frame=0, away=0, last=0, done=0, lead=!!follow;
    if (!lines.length) { setWriting(false); return; }
    const cover = value => { el.style.webkitMaskImage=el.style.maskImage=value; };
    const size = (images,sizes,places) => { cover(images); for (const p of ["webkitMask","mask"]) { el.style[p+"Repeat"]="no-repeat"; el.style[p+"Size"]=sizes; el.style[p+"Position"]=places; } };
    const clear = () => { for (const p of ["webkitMask","mask"]) for (const k of ["Image","Repeat","Size","Position"]) el.style[p+k]=""; };
    // done = bagian yang sudah ditulis (0 sampai 1), supaya ukuran layar yang berubah di tengah jalan tidak mengulang dari awal.
    const wide = () => lines.reduce((n,l)=>n+l.right-l.left,0);
    const time = Math.min(PEN_MAX_MS, Math.max(PEN_MIN_MS, text.length*PEN_CHAR_MS));
    let rest=0, at=-1;
    const draw = () => {
      let left=done*wide(), i=0;
      while (i<lines.length-1 && left>=lines[i].right-lines[i].left) { left-=lines[i].right-lines[i].left; i++; }
      const l=lines[i], x=Math.min(l.right,l.left+left);
      size("linear-gradient(#000,#000),linear-gradient(90deg,#000 calc(100% - 8px),transparent)", `100% ${Math.max(0,l.top)}px,${x+8}px ${l.high}px`, `0 0,0 ${l.top}px`);
      if (pen.current) pen.current.style.transform=`translate(${el.offsetLeft+x}px,${el.offsetTop+l.top+l.high*.68-74+Math.sin(x/4)*4}px)`;
      return i;
    };
    const step = now => {
      const dt=Math.min(50, last ? now-last : 0); last=now;
      const i=draw(), top=el.getBoundingClientRect().top+lines[i].top;
      // Pindah baris: bolpoin berhenti sebentar. Baris yang belum terlihat di layar menunggu sampai penerima menggulir ke sana.
      const low=top+lines[i].high;
      if (i!==at) { if (at>=0) rest=PEN_LINE_MS; at=i; if (lead && low>window.innerHeight*.72) window.scrollBy({ top:low-window.innerHeight*.5, behavior:"smooth" }); }
      if (rest>0) rest-=dt; else if (low<=window.innerHeight) done+=dt/time;
      if (done<1) { frame=requestAnimationFrame(step); return; }
      cover("none"); pen.current?.classList.add("off"); away=setTimeout(()=>setWriting(false),350);
    };
    draw(); frame=requestAnimationFrame(step);
    const hands = () => { lead=false; };
    for (const k of PEN_HANDS) window.addEventListener(k,hands,{ passive:true });
    const again = () => { const next=penLines(el); if (next.length) lines=next; };
    window.addEventListener("resize",again); document.fonts?.addEventListener?.("loadingdone",again);
    return () => { cancelAnimationFrame(frame); clearTimeout(away); clear(); for (const k of PEN_HANDS) window.removeEventListener(k,hands); window.removeEventListener("resize",again); document.fonts?.removeEventListener?.("loadingdone",again); };
  },[writing,text,follow]);
  return (
    <div className="pn">
      <div className={`rv-msg pn-ink${writing?" wait":""}`} ref={ink}>{text}</div>
      {writing && <>
        <svg className="pn-pen" ref={pen} viewBox="0 0 74 74" aria-hidden="true">
          <g transform="rotate(42 0 74)"><path d="M0 74L-3.4 62H3.4Z" fill="#C9CED6"/><path d="M-1.1 70L0 74L1.1 70Z" fill="#1F3A8A"/><path d="M-3.4 62L-5.4 50H5.4L3.4 62Z" fill="#D7A33C"/><path d="M-5.4 50V2Q-5.4-4 0-4T5.4 2V50Z" fill="#1B2F6E"/><path d="M-3 48V3Q-3 0-1.2-1V48Z" fill="#fff" opacity=".28"/><path d="M-5.4 14H5.4V18H-5.4Z" fill="#F1C761"/><path d="M5.4 4H8.4V32L6.9 35L5.4 32Z" fill="#D7A33C"/><path d="M-2.4-4V-10Q-2.4-11.6 0-11.6T2.4-10V-4Z" fill="#D7A33C"/></g>
        </svg>
        <button type="button" className="pn-all" onClick={()=>setWriting(false)}>Tampilkan semua</button>
      </>}
    </div>
  );
}
// Pilihan pengirim. Contohnya memakai pesan yang sedang ditulis (bagian awalnya), dan tidak berulang selama pengirim mengetik.
const PEN_SAMPLE = "Semoga kamu sehat, bahagia, dan tetap berani mengejar mimpimu.";
function ArrivalPicker({ on, message, onPick }) {
  const [demo,setDemo]=useState(null);
  const play = () => setDemo(d=>({ n:(d?.n||0)+1, text:message.trim().slice(0,120)||PEN_SAMPLE }));
  return (
    <>
      <div className="pn-opts">
        <button type="button" className={`pn-opt ${on?"":"on"}`} aria-pressed={!on} onClick={()=>{ setDemo(null); onPick(false); }}><span className="rv-msg">Langsung jadi</span><span className="ev-m">Isi surat tampil utuh begitu dibuka.</span></button>
        <button type="button" className={`pn-opt ${on?"on":""}`} aria-pressed={on} onClick={()=>{ onPick(true); play(); }}><span className="pn-ink">Ditulis bolpoin</span><span className="ev-m">Muncul sedikit demi sedikit, seperti sedang ditulis tangan. Penerima bisa menekan Tampilkan semua.</span></button>
      </div>
      {on && <>{demo && <div className="pn-demo"><PennedMessage key={demo.n} text={demo.text}/></div>}
        <button type="button" className="pn-all" onClick={play}>{demo ? "Putar contohnya lagi" : "Lihat contohnya"}</button></>}
    </>
  );
}

const SERVER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function ReceiverPage({ capsule, onBack, onUnlock }) {
  // Hitung mundur mengikuti jam server (clockOffset), bukan jam perangkat penerima.
  const opensAt = new Date(new Date(capsule.openAt).getTime()-(capsule.clockOffset||0)).toISOString();
  const [phase,setPhase]=useState(isReady(opensAt)?"ready":"locked");
  const [cd,setCd]=useState(getCD(opensAt));
  const [showReport,setShowReport]=useState(false);
  const theme = themeOf(capsule);

  // Data capsule bisa berganti (cache lokal -> data server): hitung ulang status selama belum dibuka.
  useEffect(()=>{ setPhase(p=>(p==="locked"||p==="ready") ? (isReady(opensAt)?"ready":"locked") : p); setCd(getCD(opensAt)); },[opensAt]);
  // Hitung mundur hanya berjalan saat terkunci. Begitu waktunya tiba: nol, jadi siap, lalu berhenti.
  useEffect(()=>{
    if (phase!=="locked") return;
    const t=setInterval(()=>{
      setCd(getCD(opensAt));
      if (isReady(opensAt)) { clearInterval(t); setPhase("ready"); }
    },1000);
    return()=>clearInterval(t);
  },[opensAt,phase]);
  // Waktunya tiba tapi isi pesan belum ada di sini: minta ke server sampai diberikan.
  const waiting = phase==="ready" && !!capsule.locked;
  useEffect(()=>{
    if (!waiting || !onUnlock) return;
    onUnlock();
    const t=setInterval(onUnlock,3000);
    return()=>clearInterval(t);
  },[waiting,onUnlock]);
  function doOpen(){ if(phase==="ready" && !waiting) setPhase("opening"); }
  // Animasi surat selesai -> tampilkan isi pesan dari atas halaman.
  useEffect(()=>{
    if (phase!=="opening") return;
    const t=setTimeout(()=>{ setPhase("opened"); window.scrollTo(0,0); }, lessMotion()?300:openMs(capsule.envelope));
    return()=>clearTimeout(t);
  },[phase,capsule.envelope]);

  const senderLabel = capsule.company || rtOf(capsule).label;
  // Foto hero mengikuti tema capsule; tema tanpa foto memakai foto kapsul CapsuleMe.
  const heroImg = THEME_PHOTOS[capsule.theme] || THEME_HERO_FALLBACK;
  const senderAvatar = safeAvatar(capsule.avatar);
  const heroFallback = e => { if(!e.currentTarget.dataset.fb){ e.currentTarget.dataset.fb="1"; e.currentTarget.src=THEME_HERO_FALLBACK; } };

  const showLetter = phase!=="opened";

  return (
    <div className={`rv-root ${phase==="opening"?"is-opening":""}`} style={phase==="opened"?{background:theme.bg}:undefined}>
      {phase==="opened" && <Particles emoji={theme.particle}/>}
      {showReport && <ReportModal onClose={()=>setShowReport(false)}/>}
      <div className="trust-bar">
        <span>🔐</span>
        <span className="tb-txt">Dikirim resmi oleh <strong>{senderLabel}</strong> via CapsuleMe</span>
        <span className="tb-vf">✓ Terverifikasi</span>
        <button className="tb-back" onClick={onBack}>← Kembali</button>
      </div>
      <div className="rv-page">
        <div className="rv-sender">
          <div className="rv-av">{senderAvatar ? <img src={senderAvatar} alt=""/> : initials(capsule.from)}</div>
          <div style={{minWidth:0}}><div className="rv-sname">{capsule.from}</div><div className="rv-sco">{senderLabel}</div></div>
          <div className="rv-badge"><DIcon name="check" size={16} sw={2.4}/>Resmi</div>
        </div>

        <div>
          {showLetter ? <LetterEnvelope style={capsule.envelope} to={capsule.to} by={letterSender(capsule)} stamp={heroImg} onStampError={heroFallback} seal={senderAvatar} open={phase==="opening"} onOpen={doOpen} locked={phase==="locked"} hint={phase==="locked"?"Suratnya masih tersegel. Coba ketuk.":waiting?"Menyiapkan suratmu…":undefined}/> :
          <section className={`rv-hero ${phase}`}>
            <img className="rv-hero-img" src={heroImg} alt="" onError={heroFallback} style={{objectPosition:THEME_FOCUS[capsule.theme]||"center"}}/>
            <div className="rv-hero-ov"/>
            <div className="rv-hero-copy">
              {phase==="opened" && <>
                <div className="rv-eye">Untuk</div>
                <h1 className="rv-name">{capsule.to}</h1>
                <span className="rv-tag">{theme.label}</span>
              </>}
            </div>
          </section>}

          <div className="rv-panel">
            {phase==="locked" && <>
              <WaitingRoom capsule={capsule} cd={cd}/>
              <div className="rv-safe"><DIcon name="shield" size={20}/><span><strong>Ini bukan spam.</strong> Pesan resmi via CapsuleMe. Tidak ada data yang diminta.</span></div>
              <button className="rv-report" onClick={()=>setShowReport(true)}><DIcon name="flag" size={16}/>Laporkan Konten</button>
            </>}
            {(phase==="ready"||phase==="opening") && <>
              <button className="rv-open" onClick={doOpen} disabled={waiting}>{waiting ? "Menyiapkan suratmu…" : "Buka Capsule Sekarang"} <DIcon name="arrow" size={22} sw={2.2}/></button>
              <div className="rv-safe"><DIcon name="shield" size={20}/><span><strong>Aman 100%.</strong> Tidak ada data yang diminta.</span></div>
              <button className="rv-report" onClick={()=>setShowReport(true)}><DIcon name="flag" size={16}/>Laporkan Konten</button>
            </>}
            {phase==="opened" && <>
              <div className="rv-from">
                <div className="rv-av">{senderAvatar ? <img src={senderAvatar} alt=""/> : initials(capsule.from)}</div>
                <div style={{minWidth:0}}><div className="rv-from-l">Pesan dari</div><div className="rv-from-n">{capsule.from}{capsule.company?` · ${capsule.company}`:""}</div></div>
              </div>
              {penned(capsule.envelope) ? <PennedMessage text={capsule.message||""} follow/> : <div className="rv-msg">{capsule.message}</div>}
              {capsule.images?.length>0 && <div className="rv-imgs">{capsule.images.map((s,i)=><img key={i} src={s} alt=""/>)}</div>}
              <div className="rv-foot">
                <span>Dikirim via CapsuleMe ✦</span>
                <div className="rv-foot-b"><button className="rv-share"><DIcon name="link" size={16}/>Bagikan</button><button className="rv-report" onClick={()=>setShowReport(true)}><DIcon name="flag" size={16}/>Laporkan</button></div>
              </div>
            </>}
          </div>
          {phase==="opened" && <div className="rv-after">
            {SERVER_ID.test(capsule.slug||"") && <FeedbackCard identity={{ slug:capsule.slug }} title="Bagaimana rasanya menerima surat ini?" question="Kalau CapsuleMe bisa mewujudkan satu hal untukmu, apa itu?" doneText="Setiap harapan kami baca untuk menentukan apa yang dibuat berikutnya."/>}
            <section className="rv-join">
              <h2 className="fb-t">Mau mengirim surat seperti ini?</h2>
              <p className="fb-p">Tulis untuk orang yang kamu sayangi, lalu tentukan sendiri kapan suratnya terbuka.</p>
              <a className="fb-send" href="/daftar?dari=surat">Daftar jadi pengirim</a>
            </section>
          </div>}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════ CREATE FORM ═══════════════════ */
function CreateForm({ setCapsules, onSuccess, credits, spendCredit, onServerCredits, avatar, avatarErr, onPickAvatar, onRemoveAvatar }) {
  const [form,setForm]=useState(()=>({to:"",email:"",from:readSender().name||"",company:"",message:"",openAt:"",theme:"birthday",recipientType:"personal",msgMode:"tulis",envelope:"",teaser:""}));
  const [images,setImages]=useState([]); const [fileErr,setFileErr]=useState(""); const [selTpl,setSelTpl]=useState(null);
  const [sendErr,setSendErr]=useState(null); const [submitting,setSubmitting]=useState(false);
  const fileRef = useRef();
  const fc = e => setForm(f=>({...f,[e.target.name]:e.target.value}));
  // Kolom company berisi nama perusahaan atau hubungan, jadi diisi ulang saat jenis penerima berpindah di antara keduanya.
  const pickType = id => setForm(f=>({...f, recipientType:id, company:isBusiness(id)===isBusiness(f.recipientType) ? f.company : isBusiness(id) ? accountCompany(readSender()) : ""}));
  const canSend = form.to && form.message && form.openAt && credits > 0;
  const tpls = TEMPLATES[form.theme] || [];

  function handleUpload(e) {
    setFileErr("");
    Array.from(e.target.files).forEach(f=>{
      const err=validateFile(f); if(err){setFileErr(err);return;}
      shrinkImage(f)
        .then(url=>setImages(p=>{ if(p.length>=MAX_ATTACH){ setFileErr(`Maksimal ${MAX_ATTACH} gambar per capsule.`); return p; } return [...p,{url}]; }))
        .catch(()=>setFileErr("Gambar tidak bisa dibaca. Coba file lain."));
    });
    e.target.value="";
  }

  async function send(withoutPhotos=false) {
    if (!canSend || submitting) return;
    setSendErr(null);
    setSubmitting(true);
    const contact = form.email.trim();
    // Tanggal buka disimpan lengkap dengan zona waktu, supaya server dan penerima membaca jam yang sama.
    let accountName=""; try { accountName=JSON.parse(sessionStorage.getItem("capsuleme_sender")||"{}").name||""; } catch {}
    const c = { id:Date.now(), from:form.from.trim()||accountName||"Pengirim", company:form.company, to:form.to.trim(), email:contact, message:form.message, theme:form.theme, openAt:new Date(form.openAt).toISOString(), images:withoutPhotos?[]:images.map(i=>i.url), recipientType:form.recipientType, avatar:avatar||"", envelope:(form.envelope||suggestEnvelope(form))+(form.penned?PEN:""), teaser:form.teaser.trim(), createdAt:new Date().toISOString() };
    // Semua capsule dikirim ke server. Email/WA hanya kontak, bukan syarat penyimpanan.
    let serverDown = false;
    try {
      const res = await fetch("/.netlify/functions/create-capsule", {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({
          accessCode: sessionStorage.getItem("timecapsule_sender_access"),
          capsule: c,
          recipients: [{ name: c.to, email: contact }],
        }),
      });
      const isJson = (res.headers.get("content-type")||"").includes("application/json");
      const data = isJson ? await res.json().catch(()=>null) : null;
      // Sisa token selalu mengikuti angka dari server.
      if (data && typeof data.sisa === "number") {
        const s = JSON.parse(sessionStorage.getItem("capsuleme_sender") || "{}");
        sessionStorage.setItem("capsuleme_sender", JSON.stringify({ ...s, sisa:data.sisa, total:data.total, used:data.used }));
        onServerCredits && onServerCredits(data.sisa);
      }
      if (res.ok && data && data.ok) {
        // Slug dan link dari server adalah satu-satunya link resmi capsule ini.
        const saved = data.capsules?.[0] || {};
        if (saved.id) c.serverId = saved.id;
        if (saved.slug) c.slug = saved.slug;
        if (saved.recipient_url) c.recipientUrl = saved.recipient_url;
      } else if (res.status === 404 || res.status === 501 || (res.ok && !isJson)) {
        serverDown = true;
      } else {
        if (data && data.error) setSendErr({ title:data.error, reason:data.reason, code:data.code, photoFailed:!!data.photoFailed });
        else if (res.status===413 || images.length>0) setSendErr({ title:"Capsule belum terkirim. Token tidak dipotong.", reason:"Total ukuran foto mungkin terlalu besar untuk dikirim sekaligus. Kurangi jumlah fotonya.", code:`KIRIM-${res.status}`, photoFailed:images.length>0 });
        else setSendErr({ title:"Capsule belum terkirim.", reason:"Server sedang gangguan. Cek sisa token dulu, lalu coba lagi beberapa menit lagi.", code:`KIRIM-${res.status}` });
        setSubmitting(false);
        return;
      }
    } catch {
      serverDown = true;
    }
    if (serverDown) {
      // Server tidak tersedia (mis. saat npm start): simpan di perangkat ini saja sebagai cadangan.
      if (!spendCredit()) { setSubmitting(false); return; }
      c.localOnly = true;
    }
    setCapsules(p=>[c,...p]); setForm(f=>({...f,to:"",email:"",message:"",openAt:"",teaser:""})); setImages([]); setSelTpl(null); onSuccess();
    setSubmitting(false);
  }

  return (
      <div className="wrap">
        <div className="pg-title">Buat Capsule Baru</div>
        <div className="pg-sub">Tulis pesan yang akan dikenang selamanya · Sisa token: {credits}</div>

      <div className="card">
        <div className="card-ttl">👥 Untuk siapa?</div><div className="card-sub">Pilih kategori penerima</div>
        <div className="rtype-grid">
          {RECIPIENT_TYPES.map(r=><div key={r.id} className={`rtype-opt ${form.recipientType===r.id?"on":""}`} onClick={()=>pickType(r.id)}><div className="rtype-ico">{r.icon}</div><div className="rtype-lbl">{r.label}</div><div className="rtype-desc">{r.desc}</div></div>)}
        </div>
      </div>

      <div className="card" style={{animationDelay:".04s"}}>
        <div className="card-ttl">👤 Pengirim & Penerima</div><div className="card-sub">Isi data pengirim dan penerima</div>
        <div className="av-pick">
          <div className="av-pick-ph">{avatar ? <img src={avatar} alt=""/> : initials(form.from||"Pengirim")}</div>
          <div className="av-pick-t"><strong>Logo atau foto pengirim</strong>{avatar ? "Tersimpan di akunmu dan dipakai di setiap surat." : "Cukup dipasang sekali untuk semua surat. Paling bagus gambar persegi."}</div>
          <div className="av-pick-b">
            <button type="button" className="av-btn" onClick={onPickAvatar}>{avatar ? "Ganti" : "Pilih gambar"}</button>
            {avatar && <button type="button" className="av-btn-x" onClick={onRemoveAvatar}>Hapus</button>}
          </div>
          {avatarErr && <div className="av-err">{avatarErr}</div>}
        </div>
        <div className="frow">
          <div className="fg"><label>Namamu</label><input name="from" value={form.from} onChange={fc} placeholder="Nama kamu"/></div>
          {isBusiness(form.recipientType)
            ? <div className="fg"><label>Nama Perusahaan</label><input name="company" value={form.company} onChange={fc} placeholder="PT. Nama Perusahaan"/></div>
            : <div className="fg"><label>Hubungan</label><select name="company" value={form.company} onChange={fc}><option value="">— Pilih —</option><option>Ayah / Ibu</option><option>Kakak / Adik</option><option>Sahabat</option><option>Pasangan</option><option>Teman</option><option>Kerabat</option></select></div>}
        </div>
        <div className="frow">
          <div className="fg"><label>Nama Penerima *</label><input name="to" value={form.to} onChange={fc} placeholder="Nama penerima"/></div>
          <div className="fg"><label>Email / No. WA</label><input name="email" value={form.email} onChange={fc} placeholder="Email atau WA"/></div>
        </div>
      </div>

      <div className="card" style={{animationDelay:".08s"}}>
        <div className="card-ttl">🎨 Tema — {PICK_THEMES.length} pilihan</div><div className="card-sub">Pilih tema sesuai momen</div>
        <div className="theme-grid">
          {PICK_THEMES.map(t=><div key={t.id} className={`topt ${form.theme===t.id?"on":""}`} onClick={()=>{setForm(f=>({...f,theme:t.id}));setSelTpl(null);}}>{THEME_PHOTOS[t.id] ? <picture>{THEME_BANNERS[t.id] && <source media="(min-width:900px)" srcSet={THEME_BANNERS[t.id]}/>}<img className="topt-ph" src={THEME_PHOTOS[t.id]} alt=""/></picture> : <div className="topt-e topt-box" style={{background:t.bg}}>{t.emoji}</div>}<div className="topt-l">{t.label}</div></div>)}
        </div>
      </div>

      <div className="card" style={{animationDelay:".1s"}}>
        <div className="card-ttl">✉️ Bentuk surat</div><div className="card-sub">Pilih sesuai suasana. Saran mengikuti tema dan penerimamu.</div>
        <EnvelopePicker form={form} avatar={avatar} onPick={id=>setForm(f=>({...f,envelope:id}))}/>
      </div>

      <div className="card" style={{animationDelay:".12s"}}>
        <div className="card-ttl">✍️ Pesan</div><div className="card-sub">Pilih cara membuat pesanmu</div>
        <div className="msg-tabs">
          <button className={`msg-tab ${form.msgMode==="tulis"?"on":""}`} onClick={()=>setForm(f=>({...f,msgMode:"tulis"}))}>✏️ Tulis Sendiri</button>
          <button className={`msg-tab ${form.msgMode==="template"?"on":""}`} onClick={()=>setForm(f=>({...f,msgMode:"template"}))}>📋 Template ({tpls.length})</button>
          <button className={`msg-tab ${form.msgMode==="ai"?"on":""}`} onClick={()=>setForm(f=>({...f,msgMode:"ai"}))}>✨ Generate AI</button>
        </div>

        {form.msgMode==="template" && (
          <div>
            {tpls.length>0
              ? <div className="tpl-list">{tpls.map((t,i)=><div key={i} className={`tpl-item ${selTpl===i?"on":""}`} onClick={()=>{setSelTpl(i);setForm(f=>({...f,message:t.text}));}}><div className="tpl-lbl">{t.label}</div><div className="tpl-prev">{t.text}</div></div>)}</div>
              : <div style={{fontSize:12,color:"#9A9089",textAlign:"center",padding:"12px 0"}}>Belum ada template untuk tema ini.</div>}
            {selTpl!==null && <div className="fg" style={{marginTop:8}}><label>Edit (opsional)</label><textarea name="message" value={form.message} onChange={fc} maxLength={1000}/><div className="charcount">{form.message.length}/1000</div></div>}
          </div>
        )}
        {form.msgMode==="ai" && <AIBox to={form.to} from={letterSender(form)} theme={form.theme} recipientType={form.recipientType} onUse={txt=>setForm(f=>({...f,message:txt,msgMode:"tulis"}))}/>}
        {form.msgMode==="tulis" && <div className="fg" style={{marginBottom:0}}><label>Isi Pesan *</label><textarea name="message" value={form.message} onChange={fc} placeholder="Tulis pesan tulus dari hatimu…" maxLength={1000}/><div className="charcount">{form.message.length}/1000</div></div>}

        <div className="fg" style={{marginTop:13,marginBottom:0}}>
          <label>Lampiran Gambar (opsional)</label>
          <div className="upzone" onClick={()=>fileRef.current.click()}><div style={{fontSize:20,marginBottom:4}}>🖼️</div><div style={{fontSize:11,color:"#6B6560"}}>Klik upload · <strong style={{color:"#C9A84C"}}>JPG, PNG, GIF, WEBP</strong> · max 5MB · maks. {MAX_ATTACH} gambar</div></div>
          <div className="up-warn">🚫 Upload video tidak diizinkan. Hanya gambar.</div>
          {fileErr && <div className="file-err">⚠️ {fileErr}</div>}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" multiple style={{display:"none"}} onChange={handleUpload}/>
          {images.length>0 && <div className="previews">{images.map((img,i)=><div key={i} className="prev"><img src={img.url} alt=""/><button className="prev-rm" onClick={()=>setImages(p=>p.filter((_,j)=>j!==i))}>✕</button></div>)}</div>}
        </div>
      </div>

      <div className="card" style={{animationDelay:".14s"}}>
        <div className="card-ttl">🖊️ Cara isi surat muncul</div><div className="card-sub">Yang dilihat penerima sesudah suratnya terbuka</div>
        <ArrivalPicker on={!!form.penned} message={form.message} onPick={on=>setForm(f=>({...f,penned:on}))}/>
      </div>

      <div className="card" style={{animationDelay:".16s"}}>
        <div className="card-ttl">⏰ Waktu Buka</div><div className="card-sub">Capsule hanya bisa dibuka setelah waktu ini</div>
        <div className="fg"><label>Tanggal & Jam *</label><input type="datetime-local" name="openAt" value={form.openAt} onChange={fc} min={new Date().toISOString().slice(0,16)}/></div>
        <div className="fg"><label>Petunjuk untuk penerima (opsional)</label><input name="teaser" maxLength={140} value={form.teaser} onChange={fc} placeholder="Contoh: Ingat hujan di Bandung?"/><div className="fg-note">Terlihat selama surat masih terkunci, supaya penerima makin penasaran. Isi pesan dan foto tetap rahasia sampai waktunya.</div></div>
        {form.openAt && <div className="dt-box">🔒 Terkunci hingga {fmtLong(form.openAt)}</div>}
      </div>

      <button className="btn-main" onClick={()=>send()} disabled={!canSend || submitting}>{submitting ? "Menyimpan..." : credits > 0 ? `📦 Kirim Capsule ${themeOf(form).emoji}` : "Token habis"}</button>
      {credits<=0 && <div className="fg-note" role="status">Tokenmu sudah habis. Tambah token {rupiah(TOKEN_PRICE)} per surat, hubungi admin CapsuleMe.</div>}
      {sendErr && <div className="send-err" role="alert">
        <strong>{sendErr.title}</strong>
        {sendErr.reason && <p>{sendErr.reason}</p>}
        {sendErr.photoFailed && <div className="send-err-b">
          <button type="button" onClick={()=>send()} disabled={submitting}>Coba lagi</button>
          <button type="button" onClick={()=>send(true)} disabled={submitting}>Kirim tanpa foto</button>
        </div>}
        {sendErr.code && <small>Kode untuk admin: {sendErr.code}</small>}
      </div>}
    </div>
  );
}

/* ═══════════════════ ABOUT PAGE ═══════════════════ */
function AboutPage({ onStart }) {
  return (
    <div>
      <div className="about-hero">
        <div style={{position:"relative",zIndex:1}}>
          <div className="hero-tag">✦ Platform Pesan Istimewa</div>
          <h1 className="hero-h1">Pesan yang Terbuka<br/>di <em>Momen yang Tepat</em></h1>
          <p className="hero-p">CapsuleMe memungkinkan siapa saja mengirimkan ucapan yang terkunci waktu — untuk keluarga, sahabat, pasangan, atau karyawan. Dibuka saat momennya paling berarti.</p>
          <div className="hero-btns">
            <button className="btn-hp" onClick={onStart}>Mulai Gratis →</button>
          </div>
          <span className="hero-cap">📦</span>
        </div>
      </div>

      <div className="how-sec" id="how">
        <div className="sec-lbl">Cara Kerja</div>
        <div className="sec-ttl">Semudah 4 Langkah</div>
        <div className="sec-sub">Tidak perlu keahlian teknis. Cukup tulis, tentukan waktu, dan kirim.</div>
        <div className="how-grid">
          {[{n:1,ico:"✍️",ttl:"Tulis Pesan",txt:"Tulis sendiri, pilih template, atau biarkan AI yang membuatkan pesanmu."},{n:2,ico:"🎨",ttl:"Pilih Tema",txt:"20 tema tersedia — ulang tahun, kelulusan, lebaran, anniversary, dan banyak lagi."},{n:3,ico:"⏰",ttl:"Tentukan Waktu",txt:"Tentukan kapan capsule boleh dibuka. Bisa besok, bulan depan, atau tahun depan."},{n:4,ico:"🎁",ttl:"Penerima Membuka",txt:"Penerima mendapat link. Saat waktunya tiba — pesan terbuka dengan animasi berkesan."}].map((s,i)=>(
            <div key={s.n} className="how-card" style={{animationDelay:`${i*.1}s`}}>
              <div className="how-num">{s.n}</div><div className="how-ico">{s.ico}</div><div className="how-ttl">{s.ttl}</div><div className="how-txt">{s.txt}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="feat-sec">
        <div style={{maxWidth:820,margin:"0 auto"}}>
          <div className="sec-lbl" style={{color:"rgba(201,168,76,.7)"}}>Fitur Unggulan</div>
          <div className="sec-ttl" style={{color:"#F7F4EF",marginBottom:8}}>Dirancang untuk Semua</div>
          <div className="sec-sub" style={{color:"#6B6560",marginBottom:32}}>Dari ucapan personal hingga kebutuhan perusahaan.</div>
          <div className="feat-grid">
            {[{ico:"🤖",ttl:"Generate AI",txt:"Biarkan AI membuatkan pesan yang tulus dan berkesan — dalam hitungan detik."},{ico:"📋",ttl:"35+ Template",txt:"Template siap pakai untuk 20 tema berbeda. Pilih, edit, kirim."},{ico:"🔒",ttl:"Kunci Waktu",txt:"Pesan tidak bisa dibuka sebelum waktunya. Sistem kunci otomatis menjaga kejutan."},{ico:"🛡️",ttl:"Aman & Terpercaya",txt:"Badge verifikasi, nama pengirim jelas, tanpa login untuk penerima."},{ico:"🏢",ttl:"Fitur Perusahaan",txt:"HRD kirim ucapan ke seluruh karyawan sekaligus. Bangun kedekatan tim."},{ico:"📬",ttl:"Notifikasi Email & WA",txt:"Penerima otomatis dinotifikasi. Saat capsule siap — mereka langsung tahu."},{ico:"🎨",ttl:"16 Tema Momen",txt:"Dari ulang tahun hingga ucapan duka. Setiap momen punya temanya."},{ico:"🖼️",ttl:"Lampiran Gambar",txt:"Tambahkan foto kenangan. Gambar terbuka bersama pesan utama."},{ico:"🚩",ttl:"Moderasi Konten",txt:"Sistem pelaporan aktif 24/7. Upload video diblokir penuh."}].map((f,i)=>(
              <div key={i} className="feat-card"><div className="feat-ico">{f.ico}</div><div className="feat-ttl">{f.ttl}</div><div className="feat-txt">{f.txt}</div></div>
            ))}
          </div>
        </div>
      </div>

      <div className="price-sec">
        <div className="sec-lbl">Harga</div>
        <div className="sec-ttl">Mulai Gratis, Bayar Sesuai Pakai</div>
        <div className="sec-sub" style={{marginBottom:32}}>1 token untuk 1 surat ke 1 penerima. Tanpa langganan.</div>
        <div className="price-grid two">
          {[
            {name:"Pendaftaran pertama",amt:"Gratis",per:`${FREE_TOKENS} token`,feats:["Semua tema dan amplop","Teks dan foto","Bantuan AI menulis pesan","Logo atau foto pengirim"],pop:false},
            {name:"Tambah token",amt:rupiah(TOKEN_PRICE),per:"per token",feats:["Fitur sama lengkapnya","Beli sesuai kebutuhan","Untuk pribadi dan perusahaan","Ditambahkan oleh admin"],pop:true},
          ].map((p,i)=>(
            <div key={i} className={`price-card ${p.pop?"pop":""}`}>
              <div className="price-name">{p.name}</div>
              <div className="price-amt">{p.amt}</div>
              <div className="price-per">{p.per}</div>
              <div className="price-feats">{p.feats.map((f,j)=><div key={j} className="price-feat"><span style={{color:"#16A34A",fontWeight:700}}>✓</span>{f}</div>)}</div>
              <button className="btn-main" style={{background:p.pop?"#C9A84C":"#0F0E0C",color:p.pop?"#0F0E0C":"#C9A84C"}} onClick={onStart}>Buat Capsule</button>
            </div>
          ))}
        </div>
      </div>

      <div className="trust-sec">
        <div className="sec-lbl" style={{color:"rgba(201,168,76,.6)"}}>Keamanan</div>
        <div className="sec-ttl" style={{color:"#F7F4EF",marginBottom:0}}>Dibangun dengan Keamanan Utama</div>
        <div className="trust-row">
          {[{ico:"🔐",txt:"Enkripsi pesan"},{ico:"🛡️",txt:"Moderasi aktif"},{ico:"🚫",txt:"Video diblokir"},{ico:"✅",txt:"Verifikasi pengirim"},{ico:"🔒",txt:"Penerima tanpa login"},{ico:"📋",txt:"Syarat jelas"}].map((t,i)=>(
            <div key={i} className="trust-item"><span style={{fontSize:18}}>{t.ico}</span><span>{t.txt}</span></div>
          ))}
        </div>
      </div>

      <div className="footer">
        <div className="footer-logo">Time<span>Capsule</span></div>
        <div className="footer-txt">Platform pesan istimewa berbasis waktu.<br/>Untuk momen yang tak terlupakan.</div>
        <div className="footer-links">
          <span className="footer-link" onClick={onStart}>Buat Capsule</span>
          <span className="footer-link">Syarat & Ketentuan</span>
          <span className="footer-link">Kebijakan Privasi</span>
          <span className="footer-link">Hubungi Kami</span>
        </div>
        <div style={{marginTop:16,fontSize:10,color:"#3D3530"}}>© 2026 CapsuleMe · All rights reserved</div>
      </div>
    </div>
  );
}

/* ═══════════════════ SENDER APP ═══════════════════ */
// Foto tema (public/assets/themes). Tema tanpa foto tetap memakai emoji.
const THEME_PHOTOS = {
  birthday:"/assets/themes/birthday.jpg",
  graduation:"/assets/themes/graduation.jpg",
  achievement:"/assets/themes/achievement.jpg",
  friendship:"/assets/themes/friendship.jpg",
  lebaran:"/assets/themes/lebaran.jpg",
  newbaby:"/assets/themes/newbaby.jpg",
  love:"/assets/themes/love.jpg",
  anniversary:"/assets/themes/anniversary.jpg",
  surprise:"/assets/themes/surprise.jpg",
  promotion:"/assets/themes/promotion.jpg",
  mothersday:"/assets/themes/mothersday.jpg",
  fathersday:"/assets/themes/fathersday.jpg",
  teachersday:"/assets/themes/teachersday.jpg",
  newchapter:"/assets/themes/newchapter.jpg",
  hajj:"/assets/themes/hajj.jpg",
  iftar:"/assets/themes/iftar.jpg",
  fasting:"/assets/themes/fasting.jpg",
  farewell:"/assets/themes/farewell.jpg",
  motivation:"/assets/themes/motivation.jpg",
  newhouse:"/assets/themes/newhouse.jpg",
};

// Versi melebar dengan tulisan, khusus kartu pilihan tema di layar lebar. Di HP kartunya sempit, jadi tetap memakai THEME_PHOTOS.
const THEME_BANNERS = {
  achievement:"/assets/themes/achievement-wide.jpg",
  friendship:"/assets/themes/friendship-wide.jpg",
  lebaran:"/assets/themes/lebaran-wide.jpg",
  newbaby:"/assets/themes/newbaby-wide.jpg",
  anniversary:"/assets/themes/anniversary-wide.jpg",
  promotion:"/assets/themes/promotion-wide.jpg",
  mothersday:"/assets/themes/mothersday-wide.jpg",
  fathersday:"/assets/themes/fathersday-wide.jpg",
  teachersday:"/assets/themes/teachersday-wide.jpg",
  newchapter:"/assets/themes/newchapter-wide.jpg",
  hajj:"/assets/themes/hajj-wide.jpg",
  iftar:"/assets/themes/iftar-wide.jpg",
  fasting:"/assets/themes/fasting-wide.jpg",
  newhouse:"/assets/themes/newhouse-wide.jpg",
};

// Tema tanpa foto (atau ID tak dikenal) memakai foto kapsul CapsuleMe sebagai hero.
const THEME_HERO_FALLBACK = "/assets/capsuleme-premium-hero.jpg";
// Titik fokus foto hero di layar HP (object-position).
const THEME_FOCUS = { birthday:"45% center", graduation:"55% center", farewell:"70% center", motivation:"35% center" };

const D_ICONS = {
  check:   <path d="m5 12 5 5 9-10"/>,
  shield:  <><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/></>,
  flag:    <><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></>,
  calendar:<><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16"/><path d="M8 3v4"/><path d="M16 3v4"/></>,
  link:    <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></>,
  plus:    <><path d="M12 5v14"/><path d="M5 12h14"/></>,
  arrow:   <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
  chev:    <path d="m9 6 6 6-6 6"/>,
  chevDown:<path d="m6 9 6 6 6-6"/>,
  folder:  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>,
  capsule: <><rect x="2.5" y="8" width="19" height="8" rx="4"/><path d="M12 8v8"/></>,
  lock:    <><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></>,
  unlock:  <><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.5 0-.9-.7-1.3-.7-2.1 0-.9.7-1.4 1.6-1.4H17a4 4 0 0 0 4-4c0-5-4-9-9-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/></>,
  bell:    <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/></>,
  coin:    <><circle cx="12" cy="12" r="8"/><path d="M12 8v8"/><path d="M9.5 10.5h4a1.5 1.5 0 0 1 0 3h-3"/></>,
  gear:    <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></>,
  info:    <><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></>,
  logout:  <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></>,
  home:    <><path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10"/></>,
};
function DIcon({ name, size=20, sw=1.8 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{D_ICONS[name]}</svg>;
}

// Video latar hero dashboard. Dua pemutar bergantian: menjelang akhir, putaran berikutnya muncul perlahan di atasnya,
// karena bingkai pertama video lebih gelap daripada bingkai terakhirnya. `loop` tetap terpasang kalau pemutar kedua belum siap.
// Kalau video gagal atau diblokir perangkat, gambar diam di bawahnya (.dhero-bg) yang tampil.
const HERO_VIDEO = "/assets/capsuleme-hero.mp4";
// Diunduh satu kali sampai penuh sebelum diputar, dipakai kedua pemutar: di jaringan lambat video tidak tersendat di tengah jalan.
let heroFile = null;
const loadHero = () => heroFile || (heroFile = fetch(HERO_VIDEO)
  .then(r => { if (!r.ok) throw new Error("video " + r.status); return r.blob(); })
  .then(b => URL.createObjectURL(b))
  .catch(() => { heroFile = null; return HERO_VIDEO; }));
const HERO_FADE_AT = 1.3; // detik sebelum akhir
const HERO_FADE_MS = 900; // sama dengan transition .dhero-bg video
function HeroVideo() {
  const first = useRef(null), second = useRef(null);
  const [still] = useState(lessMotion);
  useEffect(() => {
    if (still) return;
    const pair = [first.current, second.current];
    let now = 0, timer = null, gone = false;
    const play = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    const resume = () => { if (!document.hidden && pair[now].src && pair[now].paused) play(pair[now]); };
    const show = () => { pair[now].style.opacity = 1; };
    const tick = () => {
      const cur = pair[now], next = pair[1 - now];
      if (timer || !(cur.duration > 0) || cur.duration - cur.currentTime > HERO_FADE_AT || next.readyState < 3) return;
      cur.style.zIndex = 0; next.style.zIndex = 1;
      play(next); next.style.opacity = 1;
      timer = setTimeout(() => { timer = null; now = 1 - now; cur.pause(); cur.currentTime = 0; cur.style.opacity = 0; resume(); }, HERO_FADE_MS);
    };
    // React tidak menulis atribut muted; tanpa itu sebagian ponsel menolak memutar otomatis.
    pair.forEach(v => { v.defaultMuted = true; v.muted = true; v.addEventListener("timeupdate", tick); });
    pair[0].addEventListener("playing", show, { once:true });
    document.addEventListener("visibilitychange", resume);
    document.addEventListener("pointerdown", resume);
    loadHero().then(url => { if (gone) return; pair.forEach(v => { v.src = url; }); play(pair[0]); });
    return () => {
      gone = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      document.removeEventListener("pointerdown", resume);
      pair.forEach(v => { v.removeEventListener("timeupdate", tick); v.pause(); });
    };
  }, [still]);
  const video = { muted:true, preload:"auto", loop:true, playsInline:true, disablePictureInPicture:true, disableRemotePlayback:true, tabIndex:-1 };
  return (
    <div className="dhero-bg" aria-hidden="true">
      <img src="/assets/capsuleme-hero-poster.jpg" alt=""/>
      {!still && <><video ref={first} {...video} autoPlay/><video ref={second} {...video}/></>}
    </div>
  );
}

function SenderApp({ accessCode, onLogout }) {
  const [tab,setTab]=useState("home");
  const [capsules,setCapsules]=useState(readCapsules);
  // credits adalah cermin sisa token dari Supabase (sender.sisa). Angka lokal hanya dipakai kalau data pengirim belum ada.
  const [credits,setCredits]=useState(() => {
    try { const s=JSON.parse(sessionStorage.getItem("capsuleme_sender")||"{}"); if (typeof s.sisa==="number") return s.sisa; } catch {}
    return Number(localStorage.getItem("timecapsule_sender_credits")) || DEFAULT_CREDITS;
  });
  const [showSuccess,setShowSuccess]=useState(false);
  const [linkModal,setLinkModal]=useState(null);
  const [notifModal,setNotifModal]=useState(null);
  const [viewing,setViewing]=useState(null);
  const readyCount = capsules.filter(c=>isReady(c.openAt)).length;
  const sender = JSON.parse(sessionStorage.getItem("capsuleme_sender") || "{}");
  const [menuOpen,setMenuOpen]=useState(false);
  const avatarKey = `capsuleme_sender_avatar_${sender.id ?? accessCode ?? "local"}`;
  const [avatar,setAvatar]=useState(()=>safeAvatar(localStorage.getItem(avatarKey)));
  const [avatarErr,setAvatarErr]=useState("");
  const avatarRef = useRef();
  async function handleAvatarFile(e) {
    const file=e.target.files[0]; e.target.value="";
    if (!file) return;
    const err=validateFile(file);
    if (err) { setAvatarErr(err); return; }
    let url; try { url=await makeAvatar(file); } catch { setAvatarErr("Gambar tidak bisa dibaca. Coba file lain."); return; }
    saveAvatar(url);
  }
  // Logo disimpan di akun; salinan di perangkat hanya supaya langsung tampil.
  const avatarTouched = useRef(false);
  function showAvatar(url) {
    setAvatar(url);
    try { url ? localStorage.setItem(avatarKey,url) : localStorage.removeItem(avatarKey); } catch {}
  }
  async function saveAvatar(url) {
    avatarTouched.current=true; showAvatar(url); setAvatarErr("");
    const res=await callServer("sender-profile",{ accessCode, avatar:url });
    if (res.status!==200) setAvatarErr("Baru berubah di perangkat ini, belum tersimpan di akun. Coba lagi nanti.");
  }
  useEffect(()=>{
    let on=true;
    (async()=>{
      const res=await callServer("sender-profile",{ accessCode });
      if (!on || avatarTouched.current || res.status!==200) return;
      if (res.data.avatar!==null) { showAvatar(safeAvatar(res.data.avatar)); return; }
      // Akun belum punya logo: pindahkan logo yang sudah terpasang di perangkat ini.
      const local=safeAvatar(localStorage.getItem(avatarKey));
      if (local) callServer("sender-profile",{ accessCode, avatar:local });
    })();
    return ()=>{ on=false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[accessCode]);
  function removeAvatar() { saveAvatar(""); }
  const pickAvatar = () => avatarRef.current && avatarRef.current.click();
  const senderName = sender.name || "Pengirim";
  const tokenSisa = sender.sisa ?? 0;
  const tokenTotal = sender.total ?? 0;
  const popularThemes = PICK_THEMES
    .map(t=>({...t, n:capsules.filter(c=>c.theme===t.id).length}))
    .sort((a,b)=>b.n-a.n)
    .slice(0,4);

  const renderHeader = () => (
    <header className="dhdr">
      <input ref={avatarRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={handleAvatarFile}/>
      <button className="d-brand" onClick={()=>setTab("home")} title="CapsuleMe">
        <div className="hdr-logo"><img src="/capsuleme-logo.png" alt=""/></div>
        <span className="d-brand-t">Capsule<em>Me</em></span>
      </button>
      <nav className="d-nav">
        <button className={`d-nb ${tab==="home"?"on":""}`} onClick={()=>setTab("home")}><DIcon name="home" size={18}/>Beranda</button>
        <button className={`d-nb ${tab==="create"?"on":""}`} onClick={()=>setTab("create")}><DIcon name="plus" size={18}/>Buat</button>
        <button className={`d-nb ${tab==="inbox"?"on":""}`} onClick={()=>setTab("inbox")}><DIcon name="folder" size={18}/>Kapsulku</button>
        <button className={`d-nb ${tab==="about"?"on":""}`} onClick={()=>setTab("about")}><DIcon name="info" size={18}/>Info</button>
      </nav>
      <div className="d-right">
        <div className="d-credit" title="Sisa token"><DIcon name="coin" size={18}/><span className="d-credit-l">Token</span><b>{tokenSisa}</b></div>
        <button className="d-ico-btn" onClick={()=>setTab("inbox")} title={readyCount>0?`${readyCount} capsule siap dibuka`:"Tidak ada notifikasi"} aria-label="Notifikasi">
          <DIcon name="bell"/>
          {readyCount>0 && <span className="d-badge">{readyCount}</span>}
        </button>
        <div className="d-prof-wrap">
          <button className="d-prof" onClick={()=>setMenuOpen(v=>!v)} aria-expanded={menuOpen} aria-label="Menu profil">
            <span className="d-av">{avatar ? <img src={avatar} alt=""/> : initials(senderName)}</span>
            <span className="d-prof-txt">
              <span className="d-prof-n">{senderName}</span>
              <span className="d-prof-s">{sender.company || sender.email || "Pengirim"}</span>
            </span>
            <DIcon name="chevDown" size={16}/>
          </button>
          {menuOpen && <>
            <div className="d-menu-ov" onClick={()=>setMenuOpen(false)}/>
            <div className="d-menu">
              <button onClick={()=>{setMenuOpen(false);setTab("inbox");}}><DIcon name="folder" size={18}/>Kapsulku</button>
              <button onClick={pickAvatar}><DIcon name="palette" size={18}/>{avatar ? "Ganti logo / foto" : "Pasang logo / foto"}</button>
              {avatar && <button onClick={removeAvatar}><DIcon name="flag" size={18}/>Hapus logo / foto</button>}
              {avatarErr && <div className="d-menu-err">{avatarErr}</div>}
              <button className="d-menu-out" onClick={()=>{setMenuOpen(false);onLogout();}}><DIcon name="logout" size={18}/>Keluar</button>
            </div>
          </>}
        </div>
      </div>
    </header>
  );

  // localStorage adalah cache/cadangan. Kalau penuh, gambar capsule yang sudah ada di server tidak ikut disimpan.
  useEffect(()=>{
    try { localStorage.setItem("timecapsule_capsules", JSON.stringify(capsules)); }
    catch {
      try { localStorage.setItem("timecapsule_capsules", JSON.stringify(capsules.map(x=>x.slug?{...x,images:[]}:x))); } catch {}
    }
  },[capsules]);
  useEffect(()=>{ localStorage.setItem("timecapsule_sender_credits", String(credits)); },[credits]);

  function spendCredit() {
    if (credits <= 0) return false;
    setCredits(c=>c-1);
    return true;
  }

  if (viewing) return (
    <>
      <style>{css}</style>
      <ReceiverPage capsule={viewing} onBack={()=>setViewing(null)}/>
    </>
  );

  if (tab==="about") return (
    <>
      <style>{css}</style>
      {renderHeader()}
      <AboutPage onStart={()=>setTab("create")}/>
    </>
  );

  return (
    <>
      <style>{css}</style>
      {renderHeader()}

      {tab==="home" && (
        <div className="dash">
          <div className="dash-in">
            <section className="dhero">
              <HeroVideo/>
              <div className="dhero-copy">
                <div className="dhero-eye">Selamat datang kembali,</div>
                <h1 className="dhero-name">{senderName}</h1>
                <p className="dhero-p">Abadikan pesan hari ini<br/>untuk masa depan yang lebih bermakna.</p>
                <div className="dhero-btns">
                  <button className="d-cta d-cta-p" onClick={()=>setTab("create")}>
                    <span className="d-cta-plus"><DIcon name="plus" size={18} sw={2.4}/></span>
                    Buat Capsule Baru <DIcon name="arrow" size={18} sw={2.2}/>
                  </button>
                  <button className="d-cta d-cta-s" onClick={()=>setTab("inbox")}>
                    <DIcon name="folder" size={20}/> Lihat Kapsulku
                  </button>
                </div>
                <div className="dhero-q">“Setiap pesan adalah kenangan<br/>untuk masa depan.”</div>
              </div>
            </section>

            <div className="dstats">
              <button className="dstat" onClick={()=>setTab("inbox")}>
                <span className="d-icirc"><DIcon name="capsule" size={24}/></span>
                <span><span className="dstat-n">{capsules.length}</span><span className="dstat-l">Total Capsule</span></span>
                <span className="d-chev"><DIcon name="chev" size={18}/></span>
              </button>
              <button className="dstat" onClick={()=>setTab("inbox")}>
                <span className="d-icirc"><DIcon name="lock" size={24}/></span>
                <span><span className="dstat-n">{capsules.filter(c=>!isReady(c.openAt)).length}</span><span className="dstat-l">Terkunci</span></span>
                <span className="d-chev"><DIcon name="chev" size={18}/></span>
              </button>
              <button className="dstat" onClick={()=>setTab("inbox")}>
                <span className="d-icirc"><DIcon name="unlock" size={24}/></span>
                <span><span className="dstat-n">{readyCount}</span><span className="dstat-l">Siap Buka</span></span>
                <span className="d-chev"><DIcon name="chev" size={18}/></span>
              </button>
              <button className="dstat" onClick={()=>setTab("create")}>
                <span className="d-icirc"><DIcon name="palette" size={24}/></span>
                <span><span className="dstat-n">{PICK_THEMES.length}</span><span className="dstat-l">Tema Tersedia</span></span>
                <span className="d-chev"><DIcon name="chev" size={18}/></span>
              </button>
            </div>

            <div className="dgrid">
              <div className="dcol">
                <div className="dtoken">
                  <div className="dtoken-top">
                    <span className="dtoken-coin"><DIcon name="coin" size={26} sw={2}/></span>
                    <div>
                      <div className="dtoken-l">Sisa token</div>
                      <div className="dtoken-h">Setiap capsule yang dikirim memakai 1 token.</div>
                    </div>
                    <div className="dtoken-v">{tokenSisa} <span>dari {tokenTotal}</span></div>
                  </div>
                  <div className="dtoken-bar">
                    <div className={`dtoken-fill ${tokenSisa>0?"":"empty"}`} style={{width:`${tokenTotal ? Math.min(100,(tokenSisa/tokenTotal)*100) : 0}%`}}/>
                  </div>
                </div>

                <div className="dcard">
                  <div className="dcard-h">
                    <div>
                      <div className="dcard-t">Capsule Terbaru</div>
                      <div className="dcard-s">Klik pada capsule untuk melihat detail atau mengelola.</div>
                    </div>
                    <button className="d-link" onClick={()=>setTab("inbox")}>Lihat Semua →</button>
                  </div>
                  {capsules.length===0
                    ? <div className="d-empty">Belum ada capsule. Buat yang pertama!</div>
                    : <div className="drows">
                        {capsules.slice(0,4).map(c=>{
                          const th=themeOf(c); const tl=timeLeft(c.openAt); const rt=rtOf(c);
                          return (
                            <div key={c.id} className="drow" role="button" tabIndex={0} onClick={()=>setLinkModal(c)} onKeyDown={e=>e.key==="Enter"&&setLinkModal(c)}>
                              <div className="drow-th" style={{background:th.bg}}>{THEME_PHOTOS[th.id] ? <img src={THEME_PHOTOS[th.id]} alt=""/> : th.emoji}</div>
                              <div className="drow-inf">
                                <div className="drow-cat">{rt.label}</div>
                                <div className="drow-name">{c.to}</div>
                                <div className="drow-prev">{c.message}</div>
                              </div>
                              <div className="drow-meta">
                                {isReady(c.openAt)
                                  ? <span className="d-status ready"><DIcon name="unlock" size={14} sw={2}/>Siap</span>
                                  : <span className="d-status wait"><DIcon name="lock" size={14} sw={2}/>{tl}</span>}
                                <span className="drow-date">{fmtDate(c.openAt)}</span>
                                <button className="d-kelola" onClick={e=>{e.stopPropagation();setLinkModal(c);}}><DIcon name="gear" size={16}/>Kelola</button>
                              </div>
                            </div>
                          );
                        })}
                      </div>}
                </div>
              </div>

              <div className="dcol">
                <div className="dcard">
                  <div className="dcard-h"><div className="dcard-t">Aksi Cepat</div></div>
                  <div className="dqa">
                    <button className="dqa-i" onClick={()=>setTab("create")}>
                      <span className="d-icirc"><DIcon name="plus" size={20}/></span>
                      <span><span className="dqa-t">Buat Capsule Baru</span><span className="dqa-h">Tulis pesan untuk nanti</span></span>
                      <span className="d-chev"><DIcon name="chev" size={16}/></span>
                    </button>
                    <button className="dqa-i" onClick={()=>setTab("inbox")}>
                      <span className="d-icirc"><DIcon name="folder" size={20}/></span>
                      <span><span className="dqa-t">Lihat Kapsulku</span><span className="dqa-h">Kelola semua capsule</span></span>
                      <span className="d-chev"><DIcon name="chev" size={16}/></span>
                    </button>
                    <button className="dqa-i" onClick={()=>setTab("create")}>
                      <span className="d-icirc"><DIcon name="palette" size={20}/></span>
                      <span><span className="dqa-t">Pilih Tema</span><span className="dqa-h">{PICK_THEMES.length} tema di form Buat</span></span>
                      <span className="d-chev"><DIcon name="chev" size={16}/></span>
                    </button>
                    <button className="dqa-i" onClick={()=>setTab("about")}>
                      <span className="d-icirc"><DIcon name="info" size={20}/></span>
                      <span><span className="dqa-t">Info CapsuleMe</span><span className="dqa-h">Cara kerja & fitur</span></span>
                      <span className="d-chev"><DIcon name="chev" size={16}/></span>
                    </button>
                  </div>
                </div>

                <div className="dcard">
                  <div className="dcard-h">
                    <div className="dcard-t">Tema Populer</div>
                    <button className="d-link" onClick={()=>setTab("create")}>Lihat Semua →</button>
                  </div>
                  <div className="dthemes">
                    {popularThemes.map(t=>(
                      <button key={t.id} className="dtheme" onClick={()=>setTab("create")}>
                        <span className="dtheme-img" style={{background:t.bg}}>{THEME_PHOTOS[t.id] ? <img src={THEME_PHOTOS[t.id]} alt={t.label}/> : t.emoji}</span>
                        <span className="dtheme-b">
                          <span className="dtheme-n">{t.label}</span>
                          <span className="dtheme-c">{t.n} capsule</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                <FeedbackCard identity={{ accessCode }} title="Bagaimana pengalamanmu mengirim surat?" question="Apa yang kamu ingin CapsuleMe bisa lakukan untukmu?" doneText="Setiap harapan kami baca untuk menentukan apa yang dibuat berikutnya."/>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab==="create" && <CreateForm setCapsules={setCapsules} onSuccess={()=>{setShowSuccess(true);setTab("inbox");}} credits={credits} spendCredit={spendCredit} onServerCredits={setCredits} avatar={avatar} avatarErr={avatarErr} onPickAvatar={pickAvatar} onRemoveAvatar={removeAvatar}/>}

      {tab==="inbox" && (
        <div className="wrap">
          <div className="pg-title">Kapsulku</div>
          <div className="pg-sub">Semua capsule yang pernah kamu buat</div>
          {capsules.length===0
            ? <div className="empty"><div className="empty-ico">📭</div><div className="empty-txt">Belum ada capsule. Buat yang pertama!</div></div>
            : <div className="clist">
                {capsules.map((c,i)=>{
                  const th=themeOf(c); const tl=timeLeft(c.openAt); const rt=rtOf(c);
                  return (
                    <div key={c.id} className="citem" style={{animationDelay:`${i*.05}s`}}>
                      <div className="cico">{THEME_PHOTOS[th.id] ? <img src={THEME_PHOTOS[th.id]} alt=""/> : th.emoji}</div>
                      <div className="cinf">
                        <div className="c-to">{rt.icon} {rt.label}</div>
                        <div className="c-name">{c.to}</div>
                        <div className="c-prev">{c.message}</div>
                        {isReady(c.openAt) ? <span className="bdg b-ready"><span className="dot d-r"/>✨ Siap</span> : <span className="bdg b-wait"><span className="dot d-w"/>🔒 {tl}</span>}
                      </div>
                      <div className="cmeta">
                        <div className="c-date">{fmtDate(c.openAt)}</div>
                        <div className="c-tl">{c.email||"—"}</div>
                        <button className="btn-sm" style={{background:"#0F0E0C",color:"#C9A84C",marginTop:6,display:"block",width:"100%"}} onClick={()=>setLinkModal(c)}>⚙ Kelola</button>
                      </div>
                    </div>
                  );
                })}
              </div>
          }
        </div>
      )}

      {linkModal && <LinkModal capsule={linkModal} onClose={()=>setLinkModal(null)} onPreview={()=>{setViewing(linkModal);setLinkModal(null);}} onNotif={()=>{setNotifModal(linkModal);setLinkModal(null);}}/>}
      {notifModal && <NotifModal capsule={notifModal} onClose={()=>setNotifModal(null)}/>}
      {showSuccess && capsules[0] && <SentModal capsule={capsules[0]} onClose={()=>setShowSuccess(false)}/>}
    </>
  );
}

/* ═══════════════════ ADMIN ═══════════════════ */
function AdminLogin({ onLogin }) {
  const [pass,setPass]=useState(""); const [err,setErr]=useState(""); const [showPass,setShowPass]=useState(false);
  const [loading,setLoading]=useState(false);
  // Sandi diperiksa di server (Netlify Function), tidak disimpan di kode aplikasi.
  async function tryLogin(){
    if (!pass || loading) return;
    setLoading(true); setErr("");
    try {
      const res = await fetch("/.netlify/functions/admin-login", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ password:pass }) });
      const isJson = (res.headers.get("content-type")||"").includes("application/json");
      const data = isJson ? await res.json().catch(()=>({})) : {};
      if (res.ok && data.ok && data.token) { onLogin(data.token); return; }
      if (res.status===401) setErr("Password salah. Akses ditolak.");
      else if (res.status===501) setErr("Sandi admin belum diatur di server.");
      else setErr("Server admin tidak tersedia. Login admin hanya berjalan di situs online.");
      setPass("");
    } catch {
      setErr("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="axl-lux">
      <style>{css}</style>
      <main className="axl-card">
        <svg className="axl-wave-top" viewBox="0 0 300 190" preserveAspectRatio="xMaxYMin meet" aria-hidden="true">
          <defs>
            <linearGradient id="admGoldTop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFF0BD"/><stop offset=".35" stopColor="#F5D68A"/><stop offset=".7" stopColor="#D4A437"/><stop offset="1" stopColor="#8A6A22"/>
            </linearGradient>
            <linearGradient id="admGoldFade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#D4A437" stopOpacity="0"/><stop offset=".6" stopColor="#F5D68A" stopOpacity=".55"/><stop offset="1" stopColor="#FFF0BD" stopOpacity=".9"/>
            </linearGradient>
          </defs>
          <path d="M60 0 C 130 10, 170 40, 205 85 C 235 125, 262 160, 300 178 L300 0 Z" fill="url(#admGoldTop)" opacity=".92"/>
          <path d="M110 0 C 170 18, 205 52, 236 95 C 258 126, 278 146, 300 156 L300 0 Z" fill="#FFF0BD" opacity=".45"/>
          <path d="M30 0 C 112 14, 158 46, 196 96 C 226 136, 258 170, 300 190" fill="none" stroke="url(#admGoldFade)" strokeWidth="1.6"/>
        </svg>
        <div className="axl-dots" aria-hidden="true"/>
        <svg className="axl-wave-bot" viewBox="0 0 480 130" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="admGoldBot" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#D4A437"/><stop offset=".3" stopColor="#FFF0BD"/><stop offset=".6" stopColor="#F5D68A" stopOpacity=".6"/><stop offset="1" stopColor="#D4A437" stopOpacity="0"/>
            </linearGradient>
          </defs>
          <path d="M0 30 C 110 18, 190 52, 270 92 C 340 124, 410 130, 480 130 L0 130 Z" fill="#E7EBF2" opacity=".9"/>
          <path d="M0 52 C 90 40, 170 70, 250 98 C 320 122, 400 128, 480 130 L0 130 Z" fill="#18284A"/>
          <path d="M0 70 C 80 62, 160 88, 240 110 C 300 125, 380 130, 480 130 L0 130 Z" fill="#0F1C38" opacity=".9"/>
          <path d="M0 52 C 90 40, 170 70, 250 98 C 320 122, 400 128, 480 130" fill="none" stroke="url(#admGoldBot)" strokeWidth="3"/>
        </svg>
        <div className="axl-in">
          <div className="axl-brand"><img src="/capsuleme-logo.png" alt="CapsuleMe"/></div>
          <div className="axl-title-row">
            <span className="axl-line" aria-hidden="true"/>
            <div className="axl-badge">
              <svg width="30" height="24" viewBox="0 0 30 24" aria-hidden="true">
                <defs><linearGradient id="admCrown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF0BD"/><stop offset=".5" stopColor="#F5D68A"/><stop offset="1" stopColor="#D4A437"/></linearGradient></defs>
                <path d="M2 7 L8.5 13 L15 3 L21.5 13 L28 7 L25.5 19 H4.5 Z" fill="url(#admCrown)"/>
                <rect x="4.5" y="20" width="21" height="2.6" rx="1.3" fill="#D4A437"/>
                <circle cx="2" cy="6.5" r="1.8" fill="#F5D68A"/><circle cx="15" cy="2.4" r="1.9" fill="#FFF0BD"/><circle cx="28" cy="6.5" r="1.8" fill="#F5D68A"/>
              </svg>
              <h1>Akses <em>Admin</em></h1>
            </div>
            <span className="axl-line r" aria-hidden="true"/>
          </div>
          <p className="axl-sub">Halaman ini hanya untuk administrator CapsuleMe.</p>
          <div className="axl-field">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1.2" fill="currentColor"/></svg>
            <input className="axl-inp" type={showPass ? "text" : "password"} placeholder="Password admin" aria-label="Password admin" autoComplete="current-password" value={pass} onChange={e=>setPass(e.target.value)} onKeyDown={e=>e.key==="Enter"&&tryLogin()} disabled={loading}/>
          </div>
          <button type="button" className="axl-show" aria-pressed={showPass} onClick={()=>setShowPass(v=>!v)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{showPass ? <><path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.2 3.9"/><path d="M6.6 7.6C4 9.3 2.5 12 2.5 12s3.5 6 9.5 6a9.5 9.5 0 0 0 4-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></> : <><path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></>}</svg>
            {showPass ? "Sembunyikan password" : "Tampilkan password"}
          </button>
          <button className="axl-btn" onClick={tryLogin} disabled={loading}>
            <span>{loading ? "Memeriksa…" : "Masuk"}</span>
            {!loading && <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></svg>}
          </button>
          {err && <div className="axl-err" role="alert">{err}</div>}
          <div className="axl-note">
            <span className="axl-note-ico" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.5 4.5 5.5v6c0 5 3.2 8.7 7.5 10 4.3-1.3 7.5-5 7.5-10v-6z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10.2 11V9.6a1.8 1.8 0 0 1 3.6 0V11"/></svg></span>
            <p>URL halaman ini bersifat rahasia.<br/>Jangan bagikan ke siapapun.</p>
          </div>
        </div>
      </main>
    </div>
  );
}

const TOKEN_CHOICES = [10,25,50,100];
const senderCodeLink = s => `https://api.whatsapp.com/send?${waNumber(s.whatsapp)?`phone=${waNumber(s.whatsapp)}&`:""}text=${encodeURIComponent(`Halo *${s.name}*! 👋\n\nPengajuan akses CapsuleMe kamu sudah disetujui.\n\n🔑 Kode akses: *${s.access_code}*\n🎟️ Token: *${(s.credits||0)-(s.credits_used||0)}* capsule\n\nMasuk di sini:\n${window.location.origin}\n\nKode ini rahasia, jangan dibagikan ke orang lain ya.`)}`;

function OwnerSenders({ token, onExpired, onPending }) {
  const [list,setList]=useState(null);
  const [err,setErr]=useState("");
  const [note,setNote]=useState("");
  const [busy,setBusy]=useState("");
  const [amount,setAmount]=useState({});
  const [query,setQuery]=useState("");

  const call = async body => {
    setErr("");
    const res = await callServer("admin-senders", body, token);
    if (res.status===401) { onExpired(); return null; }
    if (res.status!==200 || !res.data.ok) { setErr(serverError(res)); return null; }
    return res.data;
  };
  const load = async () => { setBusy("list"); const d=await call({ action:"list" }); if(d) setList(d.senders); setBusy(""); };
  useEffect(()=>{ load(); },[]); // eslint-disable-line react-hooks/exhaustive-deps
  const pending = (list||[]).filter(s=>s.status==="pending");
  useEffect(()=>{ onPending(pending.length); },[pending.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (s, body, done) => {
    if (busy) return;
    setBusy(s.id); setNote("");
    const d = await call({ id:s.id, ...body });
    if (d) { setList(l=>l.map(x=>x.id===s.id?d.sender:x)); setNote(done(d.sender)); }
    setBusy("");
  };
  const amountOf = s => amount[s.id] ?? (s.status==="approved" ? 10 : FREE_TOKENS);
  // Jatah gratis hanya untuk pendaftaran pertama: tandai kontak yang sudah pernah disetujui.
  const isRepeat = s => (list||[]).some(o=>o.id!==s.id && o.status==="approved" && ((s.email && String(o.email||"").toLowerCase()===s.email.toLowerCase()) || (waNumber(s.whatsapp) && waNumber(o.whatsapp)===waNumber(s.whatsapp))));
  const repeatNote = s => s.status!=="approved" && isRepeat(s) && <div className="own-warn">Kontak ini sudah punya akun, jadi jatah gratisnya sudah terpakai. Tambah token di akun lamanya saja.</div>;
  const pickAmount = (s, label) => (
    <label className="own-amt">{label}
      <input type="number" min="1" max="1000" list="own-tokens" inputMode="numeric" value={amountOf(s)} onChange={e=>setAmount(a=>({...a,[s.id]:e.target.value===""?"":Math.floor(Number(e.target.value))}))}/>
    </label>
  );
  const validAmount = s => amountOf(s)>=1 && amountOf(s)<=1000;
  const contact = s => [s.email, s.whatsapp].filter(Boolean).join(" · ") || "Tanpa kontak";
  const q = query.trim().toLowerCase();
  const others = (list||[]).filter(s=>s.status!=="pending" && (!q || [s.name,s.company,s.email,s.whatsapp,s.access_code].some(v=>String(v||"").toLowerCase().includes(q))));

  return (
    <div className="wrap own">
      <datalist id="own-tokens">{TOKEN_CHOICES.map(n=><option key={n} value={n}/>)}</datalist>
      <div className="own-head">
        <div><div className="pg-title" style={{color:"#F9FAFB"}}>Pengirim</div><div className="own-sub">Setujui pengajuan dan atur token</div></div>
        <button className="own-b" onClick={load} disabled={!!busy}>{busy==="list"?"Memuat…":"Muat ulang"}</button>
      </div>
      {err && <div className="own-msg bad" role="alert">{err}</div>}
      {note && <div className="own-msg good" role="status">{note}</div>}

      <h2 className="own-h">Menunggu persetujuan{list && ` (${pending.length})`}</h2>
      {list && pending.length===0 && <div className="own-empty">Tidak ada pengajuan baru.</div>}
      {pending.map(s=>(
        <div key={s.id} className="own-card new">
          <div className="own-n">{s.name}</div>
          <div className="own-d">{s.company||"Tanpa perusahaan"} · {contact(s)}</div>
          {s.catatan && <div className="own-q">{s.catatan}</div>}
          <div className="own-d">Diajukan {fmtDate(s.created_at)}</div>
          {repeatNote(s)}
          <div className="own-act">
            {pickAmount(s,"Token")}
            <button className="own-b gold" disabled={!!busy||!validAmount(s)} onClick={()=>act(s,{ action:"approve", tokens:amountOf(s) },x=>`${x.name} disetujui dengan ${x.credits} token. Kode: ${x.access_code}. Kirim kodenya lewat tombol WhatsApp di bawah.`)}>{busy===s.id?"Memproses…":"Setujui"}</button>
            <button className="own-b red" disabled={!!busy} onClick={()=>window.confirm(`Tolak pengajuan dari ${s.name}?`)&&act(s,{ action:"reject" },x=>`Pengajuan ${x.name} ditolak.`)}>Tolak</button>
          </div>
        </div>
      ))}

      <h2 className="own-h">Daftar pengirim</h2>
      <input className="own-search" type="search" placeholder="Cari nama, perusahaan, atau kode" aria-label="Cari pengirim" value={query} onChange={e=>setQuery(e.target.value)}/>
      {list && others.length===0 && <div className="own-empty">{q?"Tidak ada yang cocok.":"Belum ada pengirim."}</div>}
      {others.map(s=>{
        const ok=s.status==="approved", active=ok&&s.is_active!==false;
        return (
          <div key={s.id} className="own-card">
            <div className="own-row"><div className="own-n">{s.name}</div><span className={`own-tag ${active?"on":""}`}>{ok?(active?"Aktif":"Nonaktif"):"Ditolak"}</span></div>
            <div className="own-d">{s.company||"Tanpa perusahaan"} · {contact(s)}</div>
            {ok && <div className="own-tok"><span>Kode <b>{s.access_code}</b></span><span>Sisa <b>{(s.credits||0)-(s.credits_used||0)}</b> dari {s.credits||0} token</span></div>}
            {repeatNote(s)}
            <div className="own-act">
              {pickAmount(s,ok?"Tambah":"Token")}
              {ok && <span className="own-d">Tanpa biaya untuk pengirim</span>}
              {ok ? <>
                <button className="own-b gold" disabled={!!busy||!validAmount(s)} onClick={()=>act(s,{ action:"add_tokens", tokens:amountOf(s) },x=>`Token ${x.name} ditambah ${amountOf(s)}. Sisa sekarang ${x.credits-(x.credits_used||0)}.`)}>{busy===s.id?"Memproses…":"Tambah token"}</button>
                {active && <a className="own-b wa" href={senderCodeLink(s)} target="_blank" rel="noopener noreferrer">Kirim kode via WhatsApp</a>}
                <button className={`own-b ${active?"red":""}`} disabled={!!busy} onClick={()=>(!active||window.confirm(`Nonaktifkan ${s.name}? Kodenya tidak bisa dipakai sampai diaktifkan lagi.`))&&act(s,{ action:"set_active", active:!active },x=>`${x.name} ${x.is_active===false?"dinonaktifkan":"diaktifkan"}.`)}>{active?"Nonaktifkan":"Aktifkan"}</button>
              </> : <button className="own-b gold" disabled={!!busy||!validAmount(s)} onClick={()=>act(s,{ action:"approve", tokens:amountOf(s) },x=>`${x.name} disetujui dengan ${x.credits} token. Kode: ${x.access_code}.`)}>{busy===s.id?"Memproses…":"Setujui sekarang"}</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function OwnerFeedback({ token, onExpired }) {
  const [data,setData]=useState(null);
  const [err,setErr]=useState("");
  const [who,setWho]=useState("semua");
  const load = async () => {
    setErr("");
    const res=await callServer("admin-feedback",{},token);
    if (res.status===401) { onExpired(); return; }
    if (res.status!==200) { setErr(serverError(res)); return; }
    setData(res.data);
  };
  useEffect(()=>{ load(); },[]); // eslint-disable-line react-hooks/exhaustive-deps
  const items=(data?.items||[]).filter(i=>who==="semua"||i.role===who);
  return (
    <div className="wrap own">
      <div className="own-head">
        <div><div className="pg-title" style={{color:"#F9FAFB"}}>Penilaian</div><div className="own-sub">Kepuasan dan harapan dari penerima dan pengirim</div></div>
        <button className="own-b" onClick={load}>Muat ulang</button>
      </div>
      {err && <div className="own-msg bad" role="alert">{err}</div>}
      {data && <>
        <div className="own-sum">
          {["penerima","pengirim"].map(r=>{ const s=data.summary[r]; return (
            <div key={r} className="own-card"><div className="own-d">Menurut {r}</div><div className="own-score">{s.count ? <>{s.average.toFixed(1).replace(".",",")} <span aria-hidden="true">★</span></> : "Belum ada"}</div><div className="own-d">{s.count} penilaian</div></div>
          ); })}
        </div>
        <div className="own-act" role="group" aria-label="Saring penilaian">{["semua","penerima","pengirim"].map(r=><button key={r} className={`own-b ${who===r?"gold":""}`} aria-pressed={who===r} onClick={()=>setWho(r)}>{r[0].toUpperCase()+r.slice(1)}</button>)}</div>
        <h2 className="own-h">Yang mereka sampaikan</h2>
        {items.length===0 && <div className="own-empty">Belum ada penilaian. Penerima bisa menilai setelah membuka surat, pengirim dari Beranda.</div>}
        {items.map(i=>(
          <div key={i.id} className="own-card">
            <div className="own-row"><div className="own-stars" role="img" aria-label={`${i.rating} dari 5 bintang`}>{"★".repeat(i.rating)}<i>{"★".repeat(5-i.rating)}</i></div><span className={`own-tag ${i.allowPublic?"on":""}`}>{i.allowPublic?"Boleh ditampilkan":"Untuk owner saja"}</span></div>
            {i.wish && <div className="own-q">{i.wish}</div>}
            <div className="own-d">{i.role==="pengirim"?"Pengirim":"Penerima"}{i.name?` · ${i.name}`:""} · {fmtDate(i.createdAt)}</div>
          </div>
        ))}
      </>}
    </div>
  );
}
function AdminPanel({ token, onLogout }) {
  const [tab,setTab]=useState("senders");
  const [pendingCount,setPendingCount]=useState(0);
  const [capsules]=useState(DEMO_CAPSULES);
  const [reports,setReports]=useState([{id:1,from:"User Anonymous",to:"Budi",reason:"Konten mencurigakan"},{id:2,from:"User 042",to:"Dewi",reason:"Spam"}]);
  const dismiss = id => setReports(r=>r.filter(x=>x.id!==id));

  return (
    <div className="own-root">
      <style>{css}</style>
      <header className="adm-hdr">
        <div className="adm-logo"><img src="/capsuleme-logo.png" alt="CapsuleMe"/><span>CapsuleMe Admin</span></div>
        <nav className="nav">
          <button className={`nb nb-adm ${tab==="senders"?"on":""}`} onClick={()=>setTab("senders")}>Pengirim{pendingCount>0&&<span className="npill">{pendingCount}</span>}</button>
          <button className={`nb nb-adm ${tab==="feedback"?"on":""}`} onClick={()=>setTab("feedback")}>Penilaian</button>
          <button className={`nb nb-adm ${tab==="dashboard"?"on":""}`} onClick={()=>setTab("dashboard")}>Dashboard</button>
          <button className={`nb nb-adm ${tab==="capsules"?"on":""}`} onClick={()=>setTab("capsules")}>Capsule</button>
          <button className={`nb nb-adm ${tab==="mod"?"on":""}`} onClick={()=>setTab("mod")}>🛡️ Moderasi{reports.length>0&&<span className="npill">{reports.length}</span>}</button>
        </nav>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span className="adm-badge">Owner</span>
          <button className="adm-logout" onClick={onLogout}>Keluar</button>
        </div>
      </header>

      {tab==="senders" && <OwnerSenders token={token} onExpired={onLogout} onPending={setPendingCount}/>}
      {tab==="feedback" && <OwnerFeedback token={token} onExpired={onLogout}/>}
      {tab!=="senders" && tab!=="feedback" && <div className="own-demo">Bagian ini masih menampilkan data contoh, belum data asli.</div>}

      {tab==="dashboard" && (
        <div className="wrap">
          <div className="pg-title" style={{color:"#F9FAFB",fontFamily:"'Cormorant Garamond',serif"}}>Dashboard Admin</div>
          <div className="pg-sub" style={{color:"#6B7280"}}>Kelola seluruh platform CapsuleMe</div>
          <div className="stats">
            {[{n:capsules.length,l:"Total Capsule"},{n:capsules.filter(c=>!isReady(c.openAt)).length,l:"Terkunci"},{n:capsules.filter(c=>isReady(c.openAt)).length,l:"Siap Buka"},{n:reports.length,l:"Laporan",red:true}].map((s,i)=>(
              <div key={i} className="adm-stat"><div className="adm-stat-n" style={{color:s.red?"#EF4444":"#C9A84C"}}>{s.n}</div><div className="adm-stat-l">{s.l}</div></div>
            ))}
          </div>
          <div style={{background:"#1F2937",border:"1px solid #374151",borderRadius:11,padding:"16px 18px",marginBottom:13}}>
            <div style={{color:"#F9FAFB",fontWeight:600,marginBottom:7,fontSize:13}}>📊 Status Platform</div>
            <div style={{fontSize:11,color:"#9CA3AF",lineHeight:1.8}}>
              • Upload video: <strong style={{color:"#6EE7B7"}}>Diblokir penuh ✓</strong><br/>
              • Hanya gambar tervalidasi (JPG/PNG/GIF/WEBP, max 5MB): <strong style={{color:"#6EE7B7"}}>Aktif ✓</strong><br/>
              • Laporan menunggu tinjau: <strong style={{color:"#EF4444"}}>{reports.length}</strong><br/>
              • Akses admin: <strong style={{color:"#6EE7B7"}}>Via URL tersembunyi + password ✓</strong>
            </div>
          </div>
          <div className="policy2">
            <strong>🛡️ Kebijakan Konten:</strong> Upload video diblokir penuh. Hanya gambar tervalidasi. Laporan ditinjau 24 jam. Pelanggaran berat → akun diblokir permanen.
          </div>
        </div>
      )}

      {tab==="capsules" && (
        <div className="wrap">
          <div className="pg-title" style={{color:"#F9FAFB",fontFamily:"'Cormorant Garamond',serif"}}>Semua Capsule</div>
          <div className="pg-sub" style={{color:"#6B7280"}}>Seluruh capsule di platform</div>
          <div className="clist">
            {capsules.map((c,i)=>{
              const th=themeOf(c); const tl=timeLeft(c.openAt); const rt=rtOf(c);
              return (
                <div key={c.id} className="citem" style={{animationDelay:`${i*.05}s`}}>
                  <div className="cico">{th.emoji}</div>
                  <div className="cinf">
                    <div className="c-to">{rt.icon} {rt.label}</div>
                    <div className="c-name">{c.to}</div>
                    <div className="c-prev">{c.message}</div>
                    {isReady(c.openAt) ? <span className="bdg b-ready"><span className="dot d-r"/>Siap</span> : <span className="bdg b-wait"><span className="dot d-w"/>🔒 {tl}</span>}
                  </div>
                  <div className="cmeta"><div className="c-date">{fmtDate(c.openAt)}</div></div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab==="mod" && (
        <div className="wrap">
          <div className="pg-title" style={{color:"#F9FAFB",fontFamily:"'Cormorant Garamond',serif"}}>🛡️ Panel Moderasi</div>
          <div className="pg-sub" style={{color:"#6B7280"}}>Tinjau laporan konten yang masuk</div>
          {reports.length===0
            ? <div style={{background:"#1F2937",border:"1px solid #374151",borderRadius:11,padding:"32px 18px",textAlign:"center"}}><div style={{fontSize:32,marginBottom:10}}>✅</div><div style={{color:"#6EE7B7",fontWeight:600}}>Platform aman.</div><div style={{color:"#6B7280",fontSize:12,marginTop:4}}>Tidak ada laporan aktif.</div></div>
            : <div>{reports.map(r=>(
                <div key={r.id} className="mod-item2">
                  <div style={{fontSize:22}}>🚩</div>
                  <div style={{flex:1}}><div className="mod-ttl2">Laporan dari: {r.from}</div><div className="mod-sub2">Untuk: {r.to} · {r.reason}</div></div>
                  <div style={{display:"flex",gap:6,flexShrink:0}}><button className="btn-ok" onClick={()=>dismiss(r.id)}>✓ Aman</button><button className="btn-del" onClick={()=>dismiss(r.id)}>✗ Hapus</button></div>
                </div>
              ))}</div>
          }
          <div className="policy2" style={{marginTop:16}}>
            <strong>Panduan:</strong> ✓ Aman = konten dilanjutkan · ✗ Hapus = capsule dihapus & akun ditangguhkan
          </div>
        </div>
      )}
    </div>
  );
}

// Sesi owner (berlaku 8 jam) diperiksa server pada setiap tindakan, bukan hanya di halaman login.
const OWNER_SESSION = "capsuleme_owner_session";
function AdminPage() {
  const [token,setToken]=useState(()=>sessionStorage.getItem(OWNER_SESSION)||"");
  const login = t => { sessionStorage.setItem(OWNER_SESSION,t); setToken(t); };
  const logout = () => { sessionStorage.removeItem(OWNER_SESSION); setToken(""); };
  if (!token) return <AdminLogin onLogin={login}/>;
  return <AdminPanel token={token} onLogout={logout}/>;
}

function ReceiverRoute({ slug }) {
  const [capsule,setCapsule]=useState(()=>findCapsuleBySlug(slug));
  const [loading,setLoading]=useState(!capsule);
  const [err,setErr]=useState("");
  // Dipanggil saat hitung mundur habis: server baru memberi isi pesan setelah tanggal buka.
  const refresh = useCallback(async()=>{
    const res = await fetch(`/.netlify/functions/get-capsule?slug=${encodeURIComponent(slug)}`);
    if (!res.ok) return false;
    const data = await res.json();
    setCapsule({ ...data, clockOffset:data.now ? data.now-Date.now() : 0 });
    return true;
  },[slug]);
  const unlock = useCallback(()=>{ refresh().catch(()=>{}); },[refresh]);

  useEffect(()=>{
    let alive = true;
    async function load() {
      try {
        if (!(await refresh()) && alive) setErr("Capsule tidak ditemukan atau backend belum aktif.");
      } catch {
        if (alive) setErr("Gagal mengambil capsule.");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return()=>{ alive=false; };
  },[refresh]);

  if (loading) return <><style>{css}</style><div className="admin-login-pg"><div className="login-card"><div className="login-ico">📦</div><div className="login-ttl">Membuka Capsule</div><div className="login-sub">Sebentar, kami mengambil pesanmu...</div></div></div></>;
  if (!capsule) return <><style>{css}</style><div className="admin-login-pg"><div className="login-card"><div className="login-ico">🔎</div><div className="login-ttl">Capsule Tidak Ditemukan</div><div className="login-sub">{err || "Link ini tidak valid."}</div><button className="login-btn" onClick={()=>{window.location.href="/";}}>Kembali</button></div></div></>;
  return <><style>{css}</style><ReceiverPage capsule={capsule} onUnlock={unlock} onBack={()=>{ window.location.href="/"; }}/></>;
}

function SenderAccessGate({ onLogin }) {
  const [code, setCode]             = useState("");
  const [err, setErr]               = useState("");
  const [showCode, setShowCode]     = useState(false);
  const [loading, setLoading]       = useState(false);
  const [showDaftar, setShowDaftar] = useState(window.location.pathname==="/daftar");

  async function tryLogin() {
    const kode = code.trim().toUpperCase();
    if (!kode) { setErr("Masukkan kode akses terlebih dahulu."); return; }
    setLoading(true);
    setErr("");
    const res = await callServer("sender-login", { code:kode });
    setLoading(false);
    if (res.status!==200 || !res.data.ok) {
      setErr(serverError(res));
      if (res.status===401) setCode("");
      return;
    }
    sessionStorage.setItem("timecapsule_sender_access", kode);
    sessionStorage.setItem("capsuleme_sender", JSON.stringify(res.data));
    onLogin(kode, res.data);
  }

  if (showDaftar) return <FormMintaAkses onBack={()=>{ if (window.location.pathname==="/daftar") window.history.replaceState(null,"","/"); setShowDaftar(false); }}/>;

  return (
    <div className="admin-login-pg sender-gate">
      <style>{css}</style>
      <div className="gate-bg" aria-hidden="true"/>
      <div className="gate-bokeh" aria-hidden="true"/>
      <svg className="gate-clock" viewBox="0 0 400 400" aria-hidden="true" fill="none" stroke="#D9A441">
        <circle cx="200" cy="200" r="186" strokeWidth="6" opacity=".55"/>
        <circle cx="200" cy="200" r="168" strokeWidth="1.5" opacity=".45"/>
        <circle cx="200" cy="200" r="120" strokeWidth="1" opacity=".25"/>
        {["XII","I","II","III","IIII","V","VI","VII","VIII","IX","X","XI"].map((n,i)=>{
          const a=(i*30-90)*Math.PI/180;
          return <text key={n} x={200+142*Math.cos(a)} y={200+142*Math.sin(a)+8} textAnchor="middle" fill="#D9A441" stroke="none" opacity=".6" style={{font:"600 24px 'Cormorant Garamond',serif"}}>{n}</text>;
        })}
        {Array.from({length:60}).map((_,i)=>{
          const a=i*6*Math.PI/180, r1=i%5?162:156;
          return <line key={i} x1={200+r1*Math.cos(a)} y1={200+r1*Math.sin(a)} x2={200+168*Math.cos(a)} y2={200+168*Math.sin(a)} strokeWidth={i%5?1:2.5} opacity=".5"/>;
        })}
        <line x1="200" y1="200" x2="148" y2="120" strokeWidth="6" strokeLinecap="round" opacity=".7"/>
        <line x1="200" y1="200" x2="282" y2="152" strokeWidth="3.5" strokeLinecap="round" opacity=".7"/>
        <circle cx="200" cy="200" r="9" fill="#D9A441" opacity=".7"/>
      </svg>
      <div className="gate-quote" aria-hidden="true">
        “Setiap pesan<br/>adalah kenangan<br/>untuk masa depan”
        <svg width="150" height="46" viewBox="0 0 150 46" fill="none" stroke="#E9B956" strokeWidth="2" strokeLinecap="round">
          <path d="M4 14 C 50 4, 100 2, 146 6"/>
          <path d="M40 40 c-8-6-16-12-12-20 c3-5 10-4 12 2 c2-6 9-7 12-2 c4 8-4 14-12 20z"/>
        </svg>
      </div>
      <div className="login-card">
        <div className="gate-logo"><img src="/capsuleme-logo.png" alt="CapsuleMe"/></div>
        <div className="login-ttl">Akses <em>Pengirim</em></div>
        <div className="login-sub">Masukkan kode akses untuk membuat dan mengirim capsule.</div>
        <div className="gate-inp-wrap">
          <span className="gate-inp-ico" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3 20 3"/><path d="m16 7 3 3"/><path d="m18.5 4.5 2 2"/></svg>
          </span>
          <input className="login-inp" type={showCode ? "text" : "password"}
            placeholder="Kode akses (contoh: CM-XXXXXX)" value={code}
            onChange={e=>setCode(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&tryLogin()} disabled={loading}/>
        </div>
        <button type="button" className="login-show" aria-pressed={showCode}
          onClick={()=>setShowCode(v=>!v)}>
          {showCode ? "🙈 Sembunyikan kode" : "👁 Tampilkan kode"}
        </button>
        <button className="login-btn" onClick={tryLogin} disabled={loading}>
          {loading ? "Memeriksa…" : "Masuk →"}
        </button>
        {err && <div className="login-err">🚫 {err}</div>}
        <div className="login-hint">
          Belum punya kode akses?{" "}
          <span className="link-daftar" onClick={()=>setShowDaftar(true)}>Ajukan di sini</span>
        </div>
      </div>
    </div>
  );
}

function FormMintaAkses({ onBack }) {
  const [form, setForm] = useState({ nama:"", email:"", whatsapp:"", company:"", tujuan:"personal", catatan:"" });
  const [loading, setLoading] = useState(false);
  const [sukses, setSukses]   = useState(false);
  const [err, setErr]         = useState("");
  const fc = e => setForm(f=>({...f,[e.target.name]:e.target.value}));
  const bisaKirim = form.nama && form.email && form.whatsapp;

  async function kirim() {
    if (!bisaKirim) { setErr("Nama, email, dan nomor WhatsApp wajib diisi."); return; }
    setLoading(true); setErr("");
    const res = await callServer("request-access", { ...form, asal:new URLSearchParams(window.location.search).get("dari")||"" });
    setLoading(false);
    if (res.status===200 && res.data.ok) setSukses(true);
    else setErr(serverError(res));
  }

  if (sukses) return (
    <div className="admin-login-pg sender-gate">
      <style>{css}</style>
      <div className="gate-bg" aria-hidden="true"/>
      <div className="gate-bokeh" aria-hidden="true"/>
      <div className="login-card">
        <div style={{fontSize:46,marginBottom:14}}>✅</div>
        <div className="login-ttl">Pengajuan Terkirim</div>
        <div className="login-sub" style={{lineHeight:1.7}}>
          Terima kasih, <strong>{form.nama}</strong>.<br/><br/>
          Pengajuan Anda sedang kami tinjau. Kalau disetujui, kode akses akan dikirim lewat WhatsApp atau email.
        </div>
        <button className="login-btn" onClick={onBack}>← Kembali ke Masuk</button>
      </div>
    </div>
  );

  return (
    <div className="admin-login-pg sender-gate">
      <style>{css}</style>
      <div className="gate-bg" aria-hidden="true"/>
      <div className="gate-bokeh" aria-hidden="true"/>
      <div className="login-card" style={{maxWidth:460}}>
        <img className="login-brand-logo" src="/capsuleme-logo.png" alt="CapsuleMe"/>
        <div className="login-ttl">Ajukan Akses</div>
        <div className="login-sub">Pendaftaran pertama dapat {FREE_TOKENS} token gratis, cukup untuk {FREE_TOKENS} surat. Berikutnya {rupiah(TOKEN_PRICE)} per token. Kode akses dikirim lewat WhatsApp atau email setelah disetujui.</div>
        <input className="login-inp" name="nama" placeholder="Nama lengkap *" value={form.nama} onChange={fc}/>
        <input className="login-inp" name="email" placeholder="Alamat email *" value={form.email} onChange={fc} type="email"/>
        <input className="login-inp" name="whatsapp" placeholder="Nomor WhatsApp *" value={form.whatsapp} onChange={fc} type="tel" inputMode="tel"/>
        <input className="login-inp" name="company" placeholder="Nama perusahaan/instansi" value={form.company} onChange={fc}/>
        <select className="login-inp" name="tujuan" value={form.tujuan} onChange={fc}>
          <option value="personal">Untuk keperluan pribadi</option>
          <option value="perusahaan">Untuk perusahaan / tim</option>
        </select>
        <textarea className="login-inp" name="catatan" placeholder="Ceritakan rencana penggunaan (opsional)"
          value={form.catatan} onChange={fc} rows={3} style={{resize:"vertical",minHeight:70}}/>
        <button className="login-btn" onClick={kirim} disabled={!bisaKirim||loading}>
          {loading ? "Mengirim…" : "Kirim Pengajuan →"}
        </button>
        {err && <div className="login-err">🚫 {err}</div>}
        <div className="login-hint">
          Sudah punya kode? <span className="link-daftar" onClick={onBack}>Masuk di sini</span>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════ ROOT APP ═══════════════════ */
export default function App() {
  // Simulasi routing sederhana via state
  // Di produksi nyata: pakai React Router
  // - "/" → SenderApp
  // - "/untuk/:id" → ReceiverPage (via link)
  // - "/admin-x7k9p2" → AdminPage (URL tersembunyi)

  const receiverSlug = window.location.pathname.startsWith("/untuk/")
    ? window.location.pathname.split("/").pop()
    : null;
  const [page,setPage]=useState(() => (
    window.location.pathname === "/admin-x7k9p2" ? "admin" : "sender"
  )); // "sender" | "admin" | "demo-receiver"
  const [senderAccess,setSenderAccess]=useState(() => sessionStorage.getItem("timecapsule_sender_access") || "");

  function handleSenderLogout() {
    sessionStorage.removeItem("capsuleme_sender");
    sessionStorage.removeItem("timecapsule_sender_access");
    setSenderAccess("");
  }

  // Simulasi: tombol hidden untuk demo admin & receiver
  return (
    <>
      {receiverSlug && <ReceiverRoute slug={receiverSlug}/>}
      {!receiverSlug && (
        <>
      {page==="sender" && (senderAccess ? <SenderApp accessCode={senderAccess} onLogout={handleSenderLogout}/> : <SenderAccessGate onLogin={setSenderAccess}/>)}
      {page==="admin" && <AdminPage/>}
      {page==="demo-receiver" && (
        <>
          <style>{css}</style>
          <ReceiverPage
            capsule={{...DEMO_CAPSULES[1], openAt:new Date(Date.now()-3600000).toISOString()}}
            onBack={()=>setPage("sender")}
          />
        </>
      )}
        </>
      )}

    </>
  );
}
