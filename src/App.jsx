import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import './App.css'
import logoSIPADU from './logo-sipadu.jpeg'

function App() {
  const [halaman, setHalaman] = useState('beranda')
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pesan, setPesan] = useState('')
  const [loading, setLoading] = useState(false)

  const [emailLogin, setEmailLogin] = useState('')
  const [passwordLogin, setPasswordLogin] = useState('')

  const [user, setUser] = useState(null)
  const [role, setRole] = useState('')
  const [menuAktif, setMenuAktif] = useState('Dashboard')
  const [sidebarTerbuka, setSidebarTerbuka] = useState(true)
  const [dropdownProfil, setDropdownProfil] = useState(false)

  // State untuk edit nama profil
  const [namaProfil, setNamaProfil] = useState('')
  const [pesanProfil, setPesanProfil] = useState('')
  const [loadingProfil, setLoadingProfil] = useState(false)

  const [kategori, setKategori] = useState([])
  const [pengaduan, setPengaduan] = useState([])
  const [jumlah, setJumlah] = useState({
    total: 0,
    menunggu: 0,
    diproses: 0,
    selesai: 0
  })

  const [namaPelapor, setNamaPelapor] = useState('')
  const [alamatPelapor, setAlamatPelapor] = useState('')
  const [lokasiKejadian, setLokasiKejadian] = useState('')
  const [kategoriId, setKategoriId] = useState('')
  const [deskripsi, setDeskripsi] = useState('')
  const [foto, setFoto] = useState(null)
  const [pesanPengaduan, setPesanPengaduan] = useState('')
  const [loadingPengaduan, setLoadingPengaduan] = useState(false)
  const [editPengaduanId, setEditPengaduanId] = useState(null)

  const [detailPengaduan, setDetailPengaduan] = useState(null)
  const [tanggapan, setTanggapan] = useState([])
  const [isiTanggapan, setIsiTanggapan] = useState('')
  const [pesanAdmin, setPesanAdmin] = useState('')
  const [loadingAdmin, setLoadingAdmin] = useState(false)
  const [pencarianPengaduan, setPencarianPengaduan] = useState('')

  // Memulihkan sesi login
  useEffect(() => {
    const periksaSesi = async () => {
      const { data } = await supabase.auth.getSession()

      if (data.session?.user) {
        const pengguna = data.session.user

        const { data: profil } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', pengguna.id)
          .single()

        if (profil?.role === 'masyarakat') {
          masukDashboard(pengguna, 'masyarakat')
        } else if (profil?.role === 'admin') {
          masukDashboard(pengguna, 'admin')
        }
      }
    }

    periksaSesi()
  }, [])

  // Mengatur pengguna yang login
  const masukDashboard = (pengguna, jenisRole) => {
    setUser(pengguna)
    setRole(jenisRole)
    setMenuAktif('Dashboard')
    setSidebarTerbuka(true)

    if (jenisRole === 'admin') {
      setHalaman('dashboard-admin')
      ambilSemuaPengaduan()
    } else {
      setHalaman('dashboard-masyarakat')
      setNamaPelapor(pengguna.user_metadata?.nama_lengkap || '')
      setNamaProfil(pengguna.user_metadata?.nama_lengkap || '')
    }
  }

  // Registrasi masyarakat
  const handleRegister = async (e) => {
    e.preventDefault()
    setPesan('')
    setLoading(true)

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          nama_lengkap: nama
        }
      }
    })

    setLoading(false)

    if (error) {
      setPesan(error.message)
      return
    }

    if (data.session) {
      setPesan('Akun berhasil dibuat. Silakan login.')
    } else {
      setPesan('Pendaftaran berhasil. Silakan cek email untuk verifikasi.')
    }
  }

  // Login masyarakat dan admin
  const handleLogin = async (e) => {
    e.preventDefault()
    setPesan('')
    setLoading(true)

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailLogin,
      password: passwordLogin
    })

    if (error) {
      setLoading(false)
      setPesan('Email atau password salah, atau akun belum diverifikasi.')
      return
    }

    const { data: profil, error: profilError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single()

    setLoading(false)

    if (profilError || !profil) {
      await supabase.auth.signOut()
      setPesan('Data profil tidak ditemukan.')
      return
    }

    if (profil.role === 'masyarakat') {
      masukDashboard(data.user, 'masyarakat')
    } else if (profil.role === 'admin') {
      masukDashboard(data.user, 'admin')
    } else {
      await supabase.auth.signOut()
      setPesan('Role akun tidak dikenali.')
    }
  }

  // Logout
  const handleLogout = async () => {
    setLoading(true)

    const { error } = await supabase.auth.signOut()

    setLoading(false)

    if (error) {
      alert('Gagal logout: ' + error.message)
      return
    }

    setUser(null)
    setRole('')
    setNama('')
    setEmailLogin('')
    setPasswordLogin('')
    setPesan('')
    setDropdownProfil(false)
    setDetailPengaduan(null)
    setEditPengaduanId(null)
    setPengaduan([])
    setNamaProfil('')
    setPesanProfil('')
    setHalaman('beranda')
  }

  // Mengubah nama profil masyarakat
  const handleSimpanNamaProfil = async (e) => {
    e.preventDefault()

    if (!namaProfil.trim()) {
      setPesanProfil('Nama tidak boleh kosong.')
      return
    }

    if (!user) {
      setPesanProfil('Silakan login kembali.')
      return
    }

    setLoadingProfil(true)
    setPesanProfil('')

    const { data, error } = await supabase.auth.updateUser({
      data: {
        nama_lengkap: namaProfil.trim()
      }
    })

    setLoadingProfil(false)

    if (error) {
      setPesanProfil('Nama gagal diperbarui: ' + error.message)
      return
    }

    // Memperbarui data pengguna di aplikasi
    setUser(data.user)
    setNamaProfil(data.user.user_metadata?.nama_lengkap || '')
    setPesanProfil('Nama profil berhasil diperbarui!')
  }

  // Mengambil kategori
  const ambilKategori = async () => {
    setPesanPengaduan('')

    const { data, error } = await supabase
      .from('kategori_pengaduan')
      .select('id, nama')
      .order('nama', { ascending: true })

    if (error) {
      console.error(error)
      setKategori([])
      setPesanPengaduan('Kategori gagal dimuat: ' + error.message)
      return
    }

    setKategori(data || [])
  }

  // Menghitung ringkasan pengaduan
  const hitungJumlah = (data) => {
    setJumlah({
      total: data.length,
      menunggu: data.filter((item) => item.status === 'Menunggu').length,
      diproses: data.filter((item) => item.status === 'Diproses').length,
      selesai: data.filter((item) => item.status === 'Selesai').length
    })
  }

  // Mengambil pengaduan milik masyarakat
  const ambilPengaduan = async () => {
    if (!user) return

    const { data, error } = await supabase
      .from('pengaduan')
      .select('*, kategori_pengaduan(nama)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      setPesanPengaduan('Data pengaduan gagal dimuat: ' + error.message)
      return
    }

    setPengaduan(data || [])
    hitungJumlah(data || [])
  }

  // Mengambil seluruh pengaduan untuk admin
  const ambilSemuaPengaduan = async () => {
    setLoadingAdmin(true)
    setPesanAdmin('')

    const { data, error } = await supabase
      .from('pengaduan')
      .select('*, kategori_pengaduan(nama)')
      .order('created_at', { ascending: false })

    setLoadingAdmin(false)

    if (error) {
      setPesanAdmin('Data pengaduan gagal dimuat: ' + error.message)
      return
    }

    setPengaduan(data || [])
    hitungJumlah(data || [])
  }

  // Memuat data dashboard masyarakat
  useEffect(() => {
    if (halaman === 'dashboard-masyarakat' && user) {
      ambilKategori()
      ambilPengaduan()
    }
  }, [halaman, user])

  // Mengirim pengaduan baru atau menyimpan perubahan pengaduan
  const handleBuatPengaduan = async (e) => {
    e.preventDefault()

    if (!user) {
      setPesanPengaduan('Silakan login kembali.')
      return
    }

    setLoadingPengaduan(true)
    setPesanPengaduan('')

    // Mempertahankan foto lama jika sedang mengedit
    let fotoPath = editPengaduanId
      ? pengaduan.find((item) => item.id === editPengaduanId)?.foto_url || null
      : null

    // Upload foto baru jika masyarakat memilih foto
    if (foto) {
      const namaFile = `${user.id}/${Date.now()}-${foto.name.replace(/\s/g, '-')}`

      const { data: uploadData, error: uploadError } = await supabase
        .storage
        .from('bukti-pengaduan')
        .upload(namaFile, foto)

      if (uploadError) {
        setLoadingPengaduan(false)
        setPesanPengaduan('Foto gagal diunggah: ' + uploadError.message)
        return
      }

      fotoPath = uploadData.path
    }

    const dataPengaduan = {
      kategori_id: kategoriId,
      nama_pelapor: namaPelapor,
      alamat_pelapor: alamatPelapor,
      lokasi_kejadian: lokasiKejadian,
      deskripsi,
      foto_url: fotoPath
    }

    let error

    if (editPengaduanId) {
      let query = supabase
        .from('pengaduan')
        .update(dataPengaduan)
        .eq('id', editPengaduanId)

      if (role === 'masyarakat') {
        query = query
          .eq('user_id', user.id)
          .eq('status', 'Menunggu')
      }

      const hasil = await query
      error = hasil.error
    } else {
      const hasil = await supabase
        .from('pengaduan')
        .insert({
          ...dataPengaduan,
          user_id: user.id
        })

      error = hasil.error
    }

    setLoadingPengaduan(false)

    if (error) {
      setPesanPengaduan(
        (editPengaduanId
          ? 'Pengaduan gagal diperbarui: '
          : 'Pengaduan gagal dikirim: ') + error.message
      )
      return
    }

    const sedangEdit = Boolean(editPengaduanId)

    setPesanPengaduan(
      sedangEdit
        ? 'Pengaduan berhasil diperbarui!'
        : 'Pengaduan berhasil dikirim!'
    )

    setEditPengaduanId(null)
    setNamaPelapor(user.user_metadata?.nama_lengkap || namaPelapor)
    setAlamatPelapor('')
    setLokasiKejadian('')
    setKategoriId('')
    setDeskripsi('')
    setFoto(null)

    if (role === 'admin') {
      await ambilSemuaPengaduan()
      setMenuAktif('Data Pengaduan')
    } else {
      await ambilPengaduan()
      setMenuAktif('Riwayat Pengaduan')
    }
  }

  // Memulai proses edit pengaduan
  const mulaiEditPengaduan = (item) => {
    if (item.status !== 'Menunggu') {
      alert('Pengaduan yang sudah diproses tidak dapat diedit.')
      return
    }

    setEditPengaduanId(item.id)
    setNamaPelapor(item.nama_pelapor || '')
    setAlamatPelapor(item.alamat_pelapor || '')
    setLokasiKejadian(item.lokasi_kejadian || '')
    setKategoriId(item.kategori_id || '')
    setDeskripsi(item.deskripsi || '')
    setFoto(null)
    setPesanPengaduan('')

    ambilKategori()
    setDetailPengaduan(null)
    setMenuAktif('Buat Pengaduan')
  }

  // Membatalkan proses edit
  const batalEditPengaduan = () => {
    setEditPengaduanId(null)
    setNamaPelapor(user?.user_metadata?.nama_lengkap || '')
    setAlamatPelapor('')
    setLokasiKejadian('')
    setKategoriId('')
    setDeskripsi('')
    setFoto(null)
    setPesanPengaduan('')
  }

  // Memulai edit pengaduan oleh admin
  const mulaiEditPengaduanAdmin = (item) => {
    setEditPengaduanId(item.id)
    setNamaPelapor(item.nama_pelapor || '')
    setAlamatPelapor(item.alamat_pelapor || '')
    setLokasiKejadian(item.lokasi_kejadian || '')
    setKategoriId(item.kategori_id || '')
    setDeskripsi(item.deskripsi || '')
    setFoto(null)
    setPesanPengaduan('')

    setDetailPengaduan(null)
    setMenuAktif('Form Pengaduan Admin')
    ambilKategori()
  }

  // Menambahkan pengaduan oleh admin
  const tambahPengaduanAdmin = () => {
    setEditPengaduanId(null)
    setNamaPelapor('')
    setAlamatPelapor('')
    setLokasiKejadian('')
    setKategoriId('')
    setDeskripsi('')
    setFoto(null)
    setPesanPengaduan('')
    setDetailPengaduan(null)

    setMenuAktif('Form Pengaduan Admin')
    ambilKategori()
  }

  // Menghapus pengaduan milik masyarakat
  const hapusPengaduanMasyarakat = async (item) => {
    if (item.status !== 'Menunggu') {
      alert('Pengaduan yang sudah diproses tidak dapat dihapus.')
      return
    }

    const yakin = window.confirm('Yakin ingin menghapus pengaduan ini?')

    if (!yakin) return

    setLoadingPengaduan(true)
    setPesanPengaduan('')

    const { error } = await supabase
      .from('pengaduan')
      .delete()
      .eq('id', item.id)
      .eq('user_id', user.id)
      .eq('status', 'Menunggu')

    setLoadingPengaduan(false)

    if (error) {
      setPesanPengaduan('Pengaduan gagal dihapus: ' + error.message)
      return
    }

    setDetailPengaduan(null)
    await ambilPengaduan()
    setPesanPengaduan('Pengaduan berhasil dihapus.')
  }

  // Membuat URL sementara untuk foto privat
  const lihatFoto = async (path) => {
    if (!path) return null

    const { data, error } = await supabase
      .storage
      .from('bukti-pengaduan')
      .createSignedUrl(path, 3600)

    if (error) {
      console.error(error)
      return null
    }

    return data.signedUrl
  }

  // Membuka detail pengaduan untuk admin
  const bukaDetailPengaduan = async (item) => {
    setDetailPengaduan(item)
    setIsiTanggapan('')
    setTanggapan([])
    setPesanAdmin('')

    const { data, error } = await supabase
      .from('tanggapan')
      .select('*')
      .eq('pengaduan_id', item.id)
      .order('created_at', { ascending: false })

    if (error) {
      setPesanAdmin('Tanggapan gagal dimuat: ' + error.message)
      return
    }

    setTanggapan(data || [])
  }

  // Membuka detail pengaduan untuk masyarakat
  const bukaDetailPengaduanMasyarakat = async (item) => {
    setDetailPengaduan(item)
    setTanggapan([])
    setPesanPengaduan('')

    const { data, error } = await supabase
      .from('tanggapan')
      .select('*')
      .eq('pengaduan_id', item.id)
      .order('created_at', { ascending: false })

    if (error) {
      setPesanPengaduan('Tanggapan gagal dimuat: ' + error.message)
      return
    }

    setTanggapan(data || [])
  }

  // Mengubah status pengaduan oleh admin
  const ubahStatus = async (id, statusBaru) => {
    setLoadingAdmin(true)
    setPesanAdmin('')

    const { error } = await supabase
      .from('pengaduan')
      .update({ status: statusBaru })
      .eq('id', id)

    setLoadingAdmin(false)

    if (error) {
      setPesanAdmin('Status gagal diubah: ' + error.message)
      return
    }

    setPesanAdmin('Status pengaduan berhasil diperbarui.')
    await ambilSemuaPengaduan()

    setDetailPengaduan((sebelumnya) =>
      sebelumnya ? { ...sebelumnya, status: statusBaru } : null
    )
  }

  // Menambahkan tanggapan admin
  const kirimTanggapan = async (e) => {
    e.preventDefault()

    if (!isiTanggapan.trim() || !detailPengaduan || !user) return

    setLoadingAdmin(true)
    setPesanAdmin('')

    const { error } = await supabase
      .from('tanggapan')
      .insert({
        pengaduan_id: detailPengaduan.id,
        admin_id: user.id,
        isi_tanggapan: isiTanggapan.trim()
      })

    setLoadingAdmin(false)

    if (error) {
      setPesanAdmin('Tanggapan gagal dikirim: ' + error.message)
      return
    }

    setIsiTanggapan('')
    setPesanAdmin('Tanggapan berhasil dikirim.')

    const { data } = await supabase
      .from('tanggapan')
      .select('*')
      .eq('pengaduan_id', detailPengaduan.id)
      .order('created_at', { ascending: false })

    setTanggapan(data || [])
  }

  // Menghapus pengaduan oleh admin
  const hapusPengaduan = async (id) => {
    const yakin = window.confirm('Yakin ingin menghapus pengaduan ini?')

    if (!yakin) return

    setLoadingAdmin(true)
    setPesanAdmin('')

    const { error } = await supabase
      .from('pengaduan')
      .delete()
      .eq('id', id)

    setLoadingAdmin(false)

    if (error) {
      setPesanAdmin('Pengaduan gagal dihapus: ' + error.message)
      return
    }

    setDetailPengaduan(null)
    setPesanAdmin('Pengaduan berhasil dihapus.')
    await ambilSemuaPengaduan()
  }

  const namaPengguna =
    user?.user_metadata?.nama_lengkap ||
    user?.email?.split('@')[0] ||
    'Pengguna'

  const dashboardAktif =
    halaman === 'dashboard-masyarakat' || halaman === 'dashboard-admin'

  return (
    <div className="app">

      {/* HEADER BERANDA */}
      {!dashboardAktif && (
        <header className="navbar">
          <div className="brand">
            <div className="brand-icon">
              <img src={logoSIPADU} alt="Logo SIPADU" />
            </div>
            <div className="brand-text">
              <span>SIPADU</span>
              <small>Layanan Digital Pengaduan Kelurahan Serua</small>
            </div>
          </div>

          <nav className="nav-links">
            <a href="#beranda" onClick={() => setHalaman('beranda')}>Beranda</a>
            <a href="#tentang" onClick={() => setHalaman('beranda')}>Tentang</a>
            <a href="#kategori" onClick={() => setHalaman('beranda')}>Kategori</a>
          </nav>

          <div className="nav-buttons">
            <button
              className="register-button"
              onClick={() => {
                setPesan('')
                setHalaman('register')
              }}
            >
            Daftar
            </button>

            <button
              className="login-button"
              onClick={() => {
                setPesan('')
                setHalaman('login')
              }}
            >
              Login
            </button>
          </div>
        </header>
      )}

      {/* BERANDA */}
      {halaman === 'beranda' && (
        <main>
          <section className="hero" id="beranda">
            <div className="hero-content">
              <h1>Sampaikan Aduanmu, Untuk Kelurahan yang Lebih Baik</h1>
              <p>
                Laporkan permasalahan di lingkungan sekitar
                melalui SIPADU
              </p>
            </div>

            <div className="hero-illustration">
              <svg viewBox="0 0 520 380" xmlns="http://www.w3.org/2000/svg">
                <circle cx="260" cy="185" r="165" fill="#d8eef3" />
                <circle cx="390" cy="100" r="42" fill="#c2e5ed" />
                <circle cx="110" cy="260" r="35" fill="#c2e5ed" />

                <path d="M65 270 Q35 220 75 195 Q105 230 65 270Z" fill="#176b87"/>
                <path d="M75 275 Q75 220 120 220 Q120 260 75 275Z" fill="#238ba5"/>
                <path d="M70 285 Q30 260 35 235 Q75 240 70 285Z" fill="#15566d"/>
                <path d="M72 285 L85 315" stroke="#15566d" strokeWidth="5" strokeLinecap="round"/>

                <rect x="115" y="92" width="285" height="205" rx="17" fill="#15566d"/>
                <rect x="126" y="103" width="263" height="181" rx="10" fill="#ffffff"/>

                <path d="M126 113 Q126 103 136 103 H379 Q389 103 389 113 V133 H126Z" fill="#e8f4f7"/>
                <circle cx="143" cy="118" r="5" fill="#176b87"/>
                <circle cx="160" cy="118" r="5" fill="#80bdca"/>
                <circle cx="177" cy="118" r="5" fill="#f2c36b"/>

                <circle cx="190" cy="171" r="25" fill="#d8eef3"/>
                <path d="M180 158 L180 184 L202 171Z" fill="#176b87"/>
                <text x="225" y="178" fontSize="25" fontWeight="bold" fill="#15566d">SIPADU</text>

                <rect x="155" y="215" width="205" height="17" rx="8" fill="#e8f4f7"/>
                <circle cx="168" cy="223" r="9" fill="#238ba5"/>
                <path d="M164 223 L167 226 L173 219" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round"/>

                <rect x="155" y="247" width="175" height="17" rx="8" fill="#e8f4f7"/>
                <circle cx="168" cy="255" r="9" fill="#238ba5"/>
                <path d="M164 255 L167 258 L173 251" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round"/>

                <path d="M105 297 H410 L430 315 Q430 327 415 327 H100 Q85 327 85 315Z" fill="#176b87"/>
                <path d="M210 299 H305 L295 309 H220Z" fill="#80bdca"/>

                <g transform="rotate(24 420 220)">
                  <rect x="402" y="135" width="28" height="155" rx="5" fill="#f3bd55" stroke="#15566d" strokeWidth="4"/>
                  <rect x="402" y="135" width="28" height="22" rx="5" fill="#238ba5"/>
                  <path d="M402 290 L416 320 L430 290Z" fill="#f0d4a3" stroke="#15566d" strokeWidth="3"/>
                  <path d="M412 311 L416 320 L420 311Z" fill="#263445"/>
                </g>

                <path d="M390 35 Q390 20 405 20 H465 Q480 20 480 35 V78 Q480 93 465 93 H440 L425 110 L426 93 H405 Q390 93 390 78Z" fill="#ffffff" stroke="#176b87" strokeWidth="4"/>
                <text x="435" y="70" textAnchor="middle" fontSize="34" fontWeight="bold" fill="#176b87">!</text>

                <path d="M105 95 L90 75 M120 75 L120 52 M135 95 L150 77" stroke="#238ba5" strokeWidth="6" strokeLinecap="round"/>
                <path d="M350 330 Q260 350 165 330" stroke="#80bdca" strokeWidth="5" fill="none" strokeLinecap="round"/>
              </svg>
            </div>
          </section>

          <section className="info-section" id="tentang">
            <h2>Apa itu SIPADU?</h2>
            <p>
              SIPADU (Sistem Informasi Pengaduan Terpadu) merupakan
              aplikasi berbasis web yang membantu masyarakat Kelurahan
              Serua dalam menyampaikan pengaduan mengenai permasalahan
              lingkungan dan pelayanan kelurahan secara online.
            </p>
          </section>

          <section className="category-section" id="kategori">
            <h2>Jenis Pengaduan</h2>
            <p className="section-description">
              Berikut beberapa kategori pengaduan masyarakat.
            </p>

            <div className="category-grid">
              <div className="category-card">🛣️<h3>Jalan Rusak</h3></div>
              <div className="category-card">🌊<h3>Banjir</h3></div>
              <div className="category-card">💡<h3>Lampu Jalan</h3></div>
              <div className="category-card">🗑️<h3>Sampah</h3></div>
            </div>
          </section>
        </main>
      )}

      {/* DAFTAR */}
      {halaman === 'register' && (
        <section className="auth-section">
          <div className="auth-card">
            <h2>Daftar</h2>
            <p>Buat akun untuk mulai menyampaikan pengaduan</p>

            <form onSubmit={handleRegister}>
              <label>Nama Lengkap</label>
              <input
                type="text"
                placeholder="Masukkan nama lengkap"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
              />

              <label>Email</label>
              <input
                type="email"
                placeholder="Masukkan email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>Password</label>
              <input
                type="password"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />

              <button type="submit" className="primary-button" disabled={loading}>
                {loading ? 'Memproses...' : 'Daftar'}
              </button>
            </form>

            {pesan && <p className="auth-message">{pesan}</p>}

            <p className="auth-switch">
              Sudah punya akun?
              <button onClick={() => {
                setPesan('')
                setHalaman('login')
              }}>
                Silakan login
              </button>
            </p>

            <button className="back-button detail-back-button" onClick={() => setHalaman('beranda')}>
              Kembali ke Beranda
            </button>
          </div>
        </section>
      )}

      {/* LOGIN */}
      {halaman === 'login' && (
        <section className="auth-section">
          <div className="auth-card">
            <h2>Login</h2>
            <p>Masuk untuk menggunakan layanan SIPADU</p>

            <form onSubmit={handleLogin}>
              <label>Email</label>
              <input
                type="email"
                placeholder="Masukkan email"
                value={emailLogin}
                onChange={(e) => setEmailLogin(e.target.value)}
                required
              />

              <label>Password</label>
              <input
                type="password"
                placeholder="Masukkan password"
                value={passwordLogin}
                onChange={(e) => setPasswordLogin(e.target.value)}
                required
              />

              <button type="submit" className="primary-button" disabled={loading}>
                {loading ? 'Memproses...' : 'Login'}
              </button>
            </form>

            {pesan && <p className="auth-message">{pesan}</p>}

            <p className="auth-switch">
              Belum punya akun?
              <button onClick={() => {
                setPesan('')
                setHalaman('register')
              }}>
                Daftar sekarang
              </button>
            </p>

            <button className="back-button" onClick={() => setHalaman('beranda')}>
              Kembali ke Beranda
            </button>
          </div>
        </section>
      )}

      {/* DASHBOARD MASYARAKAT DAN ADMIN */}
      {dashboardAktif && (
        <div className="dashboard-layout">

          {/* SIDEBAR */}
          <aside className={`dashboard-sidebar ${sidebarTerbuka ? '' : 'sidebar-closed'}`}>
            <div className="dashboard-brand">
              <div className="brand-icon">
                <img src={logoSIPADU} alt="Logo SIPADU" />
              </div>
              <div className="brand-text">
                <span>SIPADU</span>
                <small>Layanan Digital Pengaduan Kelurahan Serua</small>
              </div>
            </div>

            <p className="sidebar-label">MENU UTAMA</p>

            <button
              className="sidebar-menu"
              onClick={() => {
                setHalaman('beranda')
                setMenuAktif('Dashboard')
                setSidebarTerbuka(true)
                setDetailPengaduan(null)
              }}
            >
              <span>⌂</span>
              Beranda
            </button>

            {(role === 'admin'
              ? ['Dashboard', 'Data Pengaduan']
              : ['Dashboard', 'Buat Pengaduan', 'Riwayat Pengaduan']
            ).map((menu) => (
              <button
                key={menu}
                className={`sidebar-menu ${menuAktif === menu ? 'active' : ''}`}
                onClick={() => {
                  setMenuAktif(menu)
                  setSidebarTerbuka(window.innerWidth > 800)
                  setDropdownProfil(false)
                  setPesanPengaduan('')
                  setDetailPengaduan(null)

                  if (role === 'admin') {
                    ambilSemuaPengaduan()
                  } else if (menu === 'Buat Pengaduan') {
                    ambilKategori()
                  } else if (menu === 'Riwayat Pengaduan') {
                    ambilPengaduan()
                  }
                }}
              >
                <span>
                  {menu === 'Dashboard' ? '⌂' :
                    menu === 'Buat Pengaduan' ? '＋' :
                      menu === 'Riwayat Pengaduan' ? '▤' : '▣'}
                </span>
                {menu}
              </button>
            ))}

            <button className="sidebar-logout" onClick={handleLogout}>
              <span>↪</span>
              Logout
            </button>
          </aside>

          {/* AREA KONTEN */}
          <main className="dashboard-main">

            {/* TOPBAR */}
            <header className="dashboard-topbar">
              <div className="topbar-left">
                <button
                  className="hamburger-button"
                  onClick={() => setSidebarTerbuka(!sidebarTerbuka)}
                  aria-label="Buka menu"
                >
                  ☰
                </button>

                <div>
                  <h2>
                    {detailPengaduan ? 'Detail Pengaduan' : menuAktif}
                  </h2>
                  <p>
                    {role === 'admin'
                      ? ''
                      : 'Selamat datang di layanan SIPADU'}
                  </p>
                </div>
              </div>

              {/* PROFIL */}
              <div className="profile-area">
                <button
                  className="profile-trigger"
                  onClick={() => setDropdownProfil(!dropdownProfil)}
                >
                  <span className="profile-icon">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7" />
                    </svg>
                  </span>
                  <span className="profile-name">{namaPengguna}</span>
                  <span className="profile-arrow">⌄</span>
                </button>

                {dropdownProfil && (
                  <div className="profile-dropdown">
                    <button
                      onClick={() => {
                        setMenuAktif('Profil Saya')
                        setNamaProfil(namaPengguna)
                        setPesanProfil('')
                        setDetailPengaduan(null)
                        setDropdownProfil(false)
                      }}
                    >
                      <span>♙</span>
                      Profil Saya
                    </button>

                    <button onClick={handleLogout}>
                      <span>↪</span>
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </header>

            {/* KONTEN */}
            <section className="dashboard-content">

              {/* DASHBOARD MASYARAKAT */}
              {role === 'masyarakat' && menuAktif === 'Dashboard' && (
                <>
                  <div className="welcome-card">
                    <div>
                      <h3>Selamat Datang, {namaPengguna}!</h3>
                      <p>
                        Sampaikan pengaduan mengenai permasalahan di lingkungan
                        Kelurahan Serua dan pantau perkembangannya melalui SIPADU
                      </p>
                      <button
                        className="riwayat-buat-button"
                        onClick={() => {
                          setEditPengaduanId(null)
                          setMenuAktif('Buat Pengaduan')
                          ambilKategori()
                        }}
                      >
                        + Buat Pengaduan
                      </button>
                    </div>
                    <div className="welcome-illustration">📢</div>
                  </div>

                  <h3 className="content-heading">Ringkasan Pengaduan</h3>

                  <div className="summary-grid">
                    <div className="summary-card">
                      <span className="summary-icon">▤</span>
                      <p>Total Pengaduan</p>
                      <h2>{jumlah.total}</h2>
                    </div>
                    <div className="summary-card">
                      <span className="summary-icon">◷</span>
                      <p>Menunggu</p>
                      <h2>{jumlah.menunggu}</h2>
                    </div>
                    <div className="summary-card">
                      <span className="summary-icon">⟳</span>
                      <p>Diproses</p>
                      <h2>{jumlah.diproses}</h2>
                    </div>
                    <div className="summary-card">
                      <span className="summary-icon">✓</span>
                      <p>Selesai</p>
                      <h2>{jumlah.selesai}</h2>
                    </div>
                  </div>

                  <div className="recent-card">
                    <div className="recent-heading">
                      <h3>Pengaduan Terbaru</h3>
                      <button onClick={() => setMenuAktif('Riwayat Pengaduan')}>
                        Lihat Semua
                      </button>
                    </div>

                    {pengaduan.length === 0 ? (
                      <p className="empty-message">
                        Belum ada pengaduan. Yuk, sampaikan pengaduan pertamamu!
                      </p>
                    ) : (
                      pengaduan.slice(0, 3).map((item) => (
                        <div className="recent-item" key={item.id}>
                          <div>
                            <strong>{item.kategori_pengaduan?.nama || 'Pengaduan'}</strong>
                            <p>{item.lokasi_kejadian}</p>
                          </div>
                          <span className={`status-badge ${item.status?.toLowerCase()}`}>
                            {item.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {/* FORM MASYARAKAT DAN ADMIN */}
              {(
                (role === 'masyarakat' && menuAktif === 'Buat Pengaduan') ||
                (role === 'admin' && menuAktif === 'Form Pengaduan Admin')
              ) && (
                <div className="content-card">
                  <h3>
                    {editPengaduanId ? 'Edit Pengaduan' : 'Formulir Pengaduan'}
                  </h3>

                  <p className="form-description">
                    {editPengaduanId
                      ? 'Perbarui informasi pengaduan yang ingin kamu ubah.'
                      : 'Isi informasi berikut dengan lengkap agar pengaduan dapat ditindaklanjuti.'}
                  </p>

                  <form className="complaint-form" onSubmit={handleBuatPengaduan}>
                    <label>Nama Pelapor</label>
                    <input
                      type="text"
                      value={namaPelapor}
                      onChange={(e) => setNamaPelapor(e.target.value)}
                      placeholder="Masukkan nama lengkap"
                      required
                    />

                    <label>Alamat Pelapor</label>
                    <textarea
                      value={alamatPelapor}
                      onChange={(e) => setAlamatPelapor(e.target.value)}
                      placeholder="Masukkan alamat tempat tinggal"
                      required
                    />

                    <label>Kategori Pengaduan</label>
                    <select
                      value={kategoriId}
                      onChange={(e) => setKategoriId(e.target.value)}
                      required
                    >
                      <option value="" disabled>
                        Pilih kategori pengaduan
                      </option>

                      {[...kategori]
                        .sort((a, b) => {
                          if (a.nama.toLowerCase() === 'lainnya') return 1
                          if (b.nama.toLowerCase() === 'lainnya') return -1
                          return a.nama.localeCompare(b.nama, 'id')
                        })
                        .map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.nama}
                          </option>
                        ))}
                    </select>

                    <label>Lokasi Kejadian</label>
                    <input
                      type="text"
                      value={lokasiKejadian}
                      onChange={(e) => setLokasiKejadian(e.target.value)}
                      placeholder="Contoh: Jalan Serua Raya, Kelurahan Serua"
                      required
                    />

                    <label>Deskripsi Pengaduan</label>
                    <textarea
                      value={deskripsi}
                      onChange={(e) => setDeskripsi(e.target.value)}
                      placeholder="Jelaskan permasalahan yang ingin dilaporkan"
                      rows="5"
                      required
                    />

                    <label>Foto Bukti (Opsional)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setFoto(e.target.files?.[0] || null)}
                    />

                    {foto && (
                      <p className="selected-file">Foto dipilih: {foto.name}</p>
                    )}

                    {editPengaduanId && (
                      <p className="form-description">
                        Kosongkan pilihan foto jika ingin tetap menggunakan foto sebelumnya.
                      </p>
                    )}

                    {pesanPengaduan && (
                      <p className="form-message">{pesanPengaduan}</p>
                    )}

                    <button
                      type="submit"
                      className="dashboard-primary-button"
                      disabled={loadingPengaduan}
                    >
                      {loadingPengaduan
                        ? 'Memproses...'
                        : editPengaduanId
                          ? 'Simpan Perubahan'
                          : 'Kirim Pengaduan'}
                    </button>

                    {editPengaduanId && (
                      <button
                        type="button"
                        className="back-button"
                        onClick={batalEditPengaduan}
                      >
                        Batal Edit
                      </button>
                    )}
                  </form>
                </div>
              )}

              {/* RIWAYAT MASYARAKAT */}
              {role === 'masyarakat' &&
                menuAktif === 'Riwayat Pengaduan' &&
                !detailPengaduan && (
                  <div className="content-card">
                    <div className="recent-heading">
                      <div>
                        <h3>Riwayat Pengaduan</h3>
                        <p className="form-description">
                          Daftar pengaduan yang pernah kamu sampaikan.
                        </p>
                      </div>

                      <button
                        className="riwayat-buat-button"
                        onClick={() => {
                          setEditPengaduanId(null)
                          setMenuAktif('Buat Pengaduan')
                          ambilKategori()
                        }}
                      >
                        + Buat Pengaduan
                      </button>
                    </div>

                    {pesanPengaduan && (
                      <p className="form-message">{pesanPengaduan}</p>
                    )}

                    {pengaduan.length === 0 ? (
                      <p className="empty-message">
                        Kamu belum memiliki riwayat pengaduan.
                      </p>
                    ) : (
                      <div className="history-list">
                        {pengaduan.map((item) => (
                          <RiwayatItem
                            key={item.id}
                            item={item}
                            lihatFoto={lihatFoto}
                            bukaDetailPengaduanMasyarakat={bukaDetailPengaduanMasyarakat}
                            mulaiEditPengaduan={mulaiEditPengaduan}
                            hapusPengaduanMasyarakat={hapusPengaduanMasyarakat}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

              {/* DASHBOARD ADMIN */}
              {role === 'admin' && menuAktif === 'Dashboard' && !detailPengaduan && (
                <>
                  <div className="welcome-card">
                    <div>
                      <h3>Selamat Datang, Admin!</h3>
                      <p>
                        Kelola pengaduan masyarakat Kelurahan Serua
                        melalui halaman administrasi SIPADU
                      </p>
                      <button
                        className="dashboard-primary-button"
                        onClick={() => {
                          setMenuAktif('Data Pengaduan')
                          ambilSemuaPengaduan()
                        }}
                      >
                        Lihat Data Pengaduan
                      </button>
                    </div>
                    <div className="welcome-illustration">📋</div>
                  </div>

                  <h3 className="content-heading">Ringkasan Pengaduan</h3>

                  <div className="summary-grid">
                    <div className="summary-card">
                      <span className="summary-icon">▤</span>
                      <p>Total Pengaduan</p>
                      <h2>{jumlah.total}</h2>
                    </div>
                    <div className="summary-card">
                      <span className="summary-icon">◷</span>
                      <p>Menunggu</p>
                      <h2>{jumlah.menunggu}</h2>
                    </div>
                    <div className="summary-card">
                      <span className="summary-icon">⟳</span>
                      <p>Diproses</p>
                      <h2>{jumlah.diproses}</h2>
                    </div>
                    <div className="summary-card">
                      <span className="summary-icon">✓</span>
                      <p>Selesai</p>
                      <h2>{jumlah.selesai}</h2>
                    </div>
                  </div>

                  <div className="recent-card">
                    <div className="recent-heading">
                      <h3>Pengaduan Terbaru</h3>
                      <button onClick={() => setMenuAktif('Data Pengaduan')}>
                        Lihat Semua
                      </button>
                    </div>

                    {pengaduan.slice(0, 5).map((item) => (
                      <div className="recent-item" key={item.id}>
                        <div>
                          <strong>{item.nama_pelapor}</strong>
                          <p>{item.kategori_pengaduan?.nama} - {item.lokasi_kejadian}</p>
                        </div>
                        <span className={`status-badge ${item.status?.toLowerCase()}`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* DATA PENGADUAN ADMIN */}
              {role === 'admin' && menuAktif === 'Data Pengaduan' && !detailPengaduan && (
                <div className="content-card">
                  <div className="recent-heading">
                    <div>
                      <h3>Data Pengaduan Masyarakat</h3>
                      <p className="form-description">
                        Daftar seluruh pengaduan yang masuk ke SIPADU
                      </p>
                    </div>

                    <div className="admin-action-buttons">
                      <button
                        className="add-complaint-button"
                        onClick={tambahPengaduanAdmin}
                      >
                        + Tambah Pengaduan
                      </button>

                      <button
                        className="print-pdf-button"
                        onClick={() => window.print()}
                      >
                        Cetak / PDF
                      </button>
                    </div>
                  </div>

                  <div className="search-complaint">
                    <input
                      type="text"
                      placeholder="Cari nama, kategori, lokasi, deskripsi, atau status..."
                      value={pencarianPengaduan}
                      onChange={(e) => setPencarianPengaduan(e.target.value)}
                    />
                  </div>

                  {pesanAdmin && (
                    <p className="form-message">{pesanAdmin}</p>
                  )}

                  {loadingAdmin ? (
                    <p className="empty-message">Memuat data pengaduan...</p>
                  ) : pengaduan.length === 0 ? (
                    <p className="empty-message">Belum ada pengaduan masuk.</p>
                  ) : (
                    <div className="history-list">
                      {pengaduan
                        .filter((item) => {
                          const kataKunci = pencarianPengaduan.toLowerCase()

                          return (
                            (item.nama_pelapor || '').toLowerCase().includes(kataKunci) ||
                            (item.kategori_pengaduan?.nama || '').toLowerCase().includes(kataKunci) ||
                            (item.lokasi_kejadian || '').toLowerCase().includes(kataKunci) ||
                            (item.deskripsi || '').toLowerCase().includes(kataKunci) ||
                            (item.status || '').toLowerCase().includes(kataKunci)
                          )
                        })
                        .map((item) => (
                          <div className="history-item" key={item.id}>
                            <div className="history-top">
                              <div>
                                <h4>{item.kategori_pengaduan?.nama || 'Pengaduan'}</h4>
                                <small>
                                  {new Date(item.created_at).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric'
                                  })}
                                </small>
                              </div>

                              <span className={`status-badge ${item.status?.toLowerCase()}`}>
                                {item.status}
                              </span>
                            </div>

                            <p><strong>Nama Pelapor:</strong> {item.nama_pelapor}</p>
                            <p><strong>Lokasi:</strong> {item.lokasi_kejadian}</p>
                            <p><strong>Deskripsi:</strong> {item.deskripsi}</p>

                            {item.foto_url && (
                              <FotoBukti
                                path={item.foto_url}
                                lihatFoto={lihatFoto}
                              />
                            )}

                            <div className="history-actions">
                              <button
                                className="dashboard-primary-button"
                                onClick={() => bukaDetailPengaduan(item)}
                              >
                                Lihat Detail
                              </button>

                              <button
                                className="edit-complaint-button"
                                onClick={() => mulaiEditPengaduanAdmin(item)}
                              >
                                Edit
                              </button>

                              <button
                                className="delete-complaint-button"
                                onClick={() => hapusPengaduan(item.id)}
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* DETAIL PENGADUAN MASYARAKAT */}
              {role === 'masyarakat' && detailPengaduan && (
                <div className="content-card detail-card">
                  <button
                    className="back-button detail-back-button"
                    onClick={() => {
                      setDetailPengaduan(null)
                      setPesanPengaduan('')
                    }}
                  >
                    ← Kembali ke Riwayat Pengaduan
                  </button>

                  <h3>Detail Pengaduan</h3>

                  <div className="profile-detail complaint-detail">
                    <label>Nama Pelapor</label>
                    <p>{detailPengaduan.nama_pelapor}</p>

                    <label>Alamat Pelapor</label>
                    <p>{detailPengaduan.alamat_pelapor}</p>

                    <label>Kategori</label>
                    <p>{detailPengaduan.kategori_pengaduan?.nama}</p>

                    <label>Lokasi Kejadian</label>
                    <p>{detailPengaduan.lokasi_kejadian}</p>

                    <label>Deskripsi</label>
                    <p>{detailPengaduan.deskripsi}</p>

                    <label>Foto Bukti</label>
                    <FotoBukti
                      path={detailPengaduan.foto_url}
                      lihatFoto={lihatFoto}
                    />

                    <label>Status Pengaduan</label>
                    <p>
                      <span className={`status-badge ${detailPengaduan.status?.toLowerCase()}`}>
                        {detailPengaduan.status}
                      </span>
                    </p>
                  </div>

                  <h3 className="response-heading">Tanggapan Admin</h3>

                  {tanggapan.length === 0 ? (
                    <p className="empty-message">
                      Belum ada tanggapan dari admin.
                    </p>
                  ) : (
                    tanggapan.map((item) => (
                      <div className="history-item" key={item.id}>
                        <p>{item.isi_tanggapan}</p>
                        <small>
                          {new Date(item.created_at).toLocaleString('id-ID')}
                        </small>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* DETAIL PENGADUAN ADMIN */}
              {role === 'admin' && detailPengaduan && (
                <div className="content-card detail-card">
                  <button
                    className="back-button detail-back-button"
                    onClick={() => {
                      setDetailPengaduan(null)
                      setPesanAdmin('')
                    }}
                  >
                    ← Kembali ke Data Pengaduan
                  </button>

                  <h3>Detail Pengaduan</h3>

                  <div className="profile-detail complaint-detail">
                    <label>Nama Pelapor</label>
                    <p>{detailPengaduan.nama_pelapor}</p>

                    <label>Alamat Pelapor</label>
                    <p>{detailPengaduan.alamat_pelapor}</p>

                    <label>Kategori</label>
                    <p>{detailPengaduan.kategori_pengaduan?.nama}</p>

                    <label>Lokasi Kejadian</label>
                    <p>{detailPengaduan.lokasi_kejadian}</p>

                    <label>Deskripsi</label>
                    <p>{detailPengaduan.deskripsi}</p>

                    <label>Foto Bukti</label>
                    <FotoBukti
                      path={detailPengaduan.foto_url}
                      lihatFoto={lihatFoto}
                    />

                    <label>Status Pengaduan</label>
                    <select
                      className="status-select"
                      value={detailPengaduan.status || 'Menunggu'}
                      onChange={(e) => ubahStatus(detailPengaduan.id, e.target.value)}
                      disabled={loadingAdmin}
                    >
                      <option value="Menunggu">Menunggu</option>
                      <option value="Diproses">Diproses</option>
                      <option value="Selesai">Selesai</option>
                    </select>
                  </div>

                  <h3 className="response-heading">Tanggapan Admin</h3>

                  {tanggapan.length === 0 ? (
                    <p className="empty-message">Belum ada tanggapan.</p>
                  ) : (
                    tanggapan.map((item) => (
                      <div className="history-item" key={item.id}>
                        <p>{item.isi_tanggapan}</p>
                        <small>
                          {new Date(item.created_at).toLocaleString('id-ID')}
                        </small>
                      </div>
                    ))
                  )}

                  <form className="complaint-form" onSubmit={kirimTanggapan}>
                    <label>Tulis Tanggapan</label>
                    <textarea
                      rows="4"
                      value={isiTanggapan}
                      onChange={(e) => setIsiTanggapan(e.target.value)}
                      placeholder="Tulis tanggapan untuk masyarakat..."
                      required
                    />

                    <button
                      type="submit"
                      className="dashboard-primary-button"
                      disabled={loadingAdmin}
                    >
                      {loadingAdmin ? 'Memproses...' : 'Kirim Tanggapan'}
                    </button>
                  </form>

                  {pesanAdmin && (
                    <p className="form-message">{pesanAdmin}</p>
                  )}
                </div>
              )}

                           {/* PROFIL */}
              {menuAktif === 'Profil Saya' && (
                <div className="content-card profile-page">
                  <div className="large-profile-icon">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7" />
                    </svg>
                  </div>

                  <h3>Profil Saya</h3>
                  <p className="form-description">
                    Informasi akun yang sedang digunakan.
                  </p>

                  <form onSubmit={handleSimpanNamaProfil}>
                    <div className="profile-detail">
                      <label>Nama</label>
                      {role === 'masyarakat' ? (
                        <input
                          type="text"
                          value={namaProfil}
                          onChange={(e) => setNamaProfil(e.target.value)}
                          placeholder="Masukkan nama lengkap"
                          required
                        />
                      ) : (
                        <p>{namaPengguna}</p>
                      )}

                      <label>Email</label>
                      <p>{user?.email}</p>

                      <label>Jenis Akun</label>
                      <p>
                        {role === 'admin' ? 'Admin Kelurahan' : 'Masyarakat'}
                      </p>
                    </div>

                    {role === 'masyarakat' && (
                      <>
                        {pesanProfil && (
                          <p className="form-message">{pesanProfil}</p>
                        )}

                        <button
                          type="submit"
                          className="dashboard-primary-button"
                          disabled={loadingProfil}
                        >
                          {loadingProfil
                            ? 'Menyimpan...'
                            : 'Simpan Perubahan'}
                        </button>
                      </>
                    )}
                  </form>
                </div>
              )}

            </section>
          </main>
        </div>
      )}

      {!dashboardAktif && (
        <footer>
          <p>© 2026 SIPADU. Layanan Pengaduan Kelurahan Serua.</p>
        </footer>
      )}
    </div>
  )
}

// Komponen riwayat masyarakat
function RiwayatItem({
  item,
  lihatFoto,
  bukaDetailPengaduanMasyarakat,
  mulaiEditPengaduan,
  hapusPengaduanMasyarakat
}) {
  const [urlFoto, setUrlFoto] = useState('')

  useEffect(() => {
    let aktif = true

    const muatFoto = async () => {
      if (!item.foto_url) return

      const url = await lihatFoto(item.foto_url)

      if (aktif && url) {
        setUrlFoto(url)
      }
    }

    muatFoto()

    return () => {
      aktif = false
    }
  }, [item.foto_url, lihatFoto])

  return (
    <article className="history-item">
      <div className="history-top">
        <div>
          <h4>{item.kategori_pengaduan?.nama || 'Pengaduan'}</h4>
          <small>
            {new Date(item.created_at).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
          </small>
        </div>

        <span className={`status-badge ${item.status?.toLowerCase()}`}>
          {item.status}
        </span>
      </div>

      <p><strong>Lokasi:</strong> {item.lokasi_kejadian}</p>
      <p><strong>Deskripsi:</strong> {item.deskripsi}</p>

      {urlFoto && (
        <img
          className="history-photo"
          src={urlFoto}
          alt="Bukti pengaduan"
        />
      )}

      <div className="history-actions">
        <button
          className="dashboard-primary-button"
          onClick={() => bukaDetailPengaduanMasyarakat(item)}
        >
          Lihat Detail
        </button>

        {item.status === 'Menunggu' && (
          <>
            <button
              className="edit-complaint-button"
              onClick={() => mulaiEditPengaduan(item)}
            >
              Edit
            </button>

            <button
              className="delete-complaint-button"
              onClick={() => hapusPengaduanMasyarakat(item)}
            >
              Hapus
            </button>
          </>
        )}
      </div>
    </article>
  )
}

// Komponen foto bukti
function FotoBukti({ path, lihatFoto }) {
  const [urlFoto, setUrlFoto] = useState('')

  useEffect(() => {
    let aktif = true

    const muatFoto = async () => {
      if (!path) {
        setUrlFoto('')
        return
      }

      const url = await lihatFoto(path)

      if (aktif && url) {
        setUrlFoto(url)
      }
    }

    muatFoto()

    return () => {
      aktif = false
    }
  }, [path, lihatFoto])

  if (!path) return <p>Tidak ada foto bukti.</p>

  if (!urlFoto) return <p>Memuat foto...</p>

  return (
    <img
      className="history-photo"
      src={urlFoto}
      alt="Foto bukti pengaduan"
    />
  )
}

export default App