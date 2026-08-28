# -*- coding: utf-8 -*-
"""
Script Generator 32 Diagram & UI Screenshots Lengkap untuk Laporan PKL RSUD HBK
Membuat 32 gambar PNG individual persis seperti struktur Laporan PKL PDF mahasiswa sebelumnya.
"""

import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

out_dir = r"c:\magang\assets\diagrams"
os.makedirs(out_dir, exist_ok=True)

plt.rcParams['font.sans-serif'] = 'Arial'
plt.rcParams['font.family'] = 'sans-serif'

# --- BAB II ---
def gen_2_1():
    fig, ax = plt.subplots(figsize=(8, 9), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 12); ax.axis('off')
    boxes = [
        ("1. IDENTIFIKASI MASALAH", "Disorientasi arah pengunjung di gedung 2 lantai RSUD HBK\nPetunjuk fisik statis & interupsi pertanyaan ke staf", 10),
        ("2. PENDEKATAN TEORITIS", "Indoor Web GIS (Leaflet.js L.CRS.Simple)\nAlgoritma Dijkstra & Integrasi QR Code Fisik", 8),
        ("3. PENGEMBANGAN SISTEM", "Digitasi Denah WebP, Perancangan Simpul Graf Koridor\nPengkodean JavaScript Modular & UI Glassmorphism", 6),
        ("4. PENERAPAN / DEPLOYMENT", "Deployment Vercel Edge Serverless + Security Headers (CSP/SRI)\nPencetakan & Pemasangan Stiker QR Code Lokasi", 4),
        ("5. PENGUJIAN & EVALUASI", "WhiteBox Testing Dijkstra, BlackBox Testing (10 Fitur)\nUser Acceptance Testing (UAT) Skala Likert (10 Responden)", 2)
    ]
    for title, desc, y in boxes:
        ax.add_patch(patches.FancyBboxPatch((1.0, y - 0.7), 8.0, 1.2, boxstyle="round,pad=0.3", ec="#1E293B", fc="#F1F5F9", lw=1.5))
        ax.text(5.0, y + 0.2, title, ha='center', va='center', fontsize=10.5, fontweight='bold', color="#0F172A")
        ax.text(5.0, y - 0.25, desc, ha='center', va='center', fontsize=9, color="#334155")
        if y > 2:
            ax.annotate('', xy=(5.0, y - 0.8), xytext=(5.0, y - 0.7), arrowprops=dict(arrowstyle="->", color="#0F172A", lw=2))
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_2_1.png"), bbox_inches='tight'); plt.close()

def gen_2_2():
    fig, ax = plt.subplots(figsize=(8.5, 5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 7); ax.axis('off')
    ax.add_patch(patches.FancyBboxPatch((3.5, 5.5), 3.0, 1.0, boxstyle="round,pad=0.2", ec="#0F172A", fc="#DBEAFE", lw=1.5))
    ax.text(5.0, 6.0, "DIREKTUR RSUD HBK\n(dr. Hj. Dhani, M.Kes)", ha='center', va='center', fontsize=8.5, fontweight='bold')
    sub_nodes = [("Bagian Tata Usaha", 1.8, 3.8), ("Bidang Pelayanan Medis", 3.9, 3.8), ("Bidang Keperawatan", 6.1, 3.8), ("Instalasi IT / SIMRS", 8.2, 3.8)]
    ax.plot([5.0, 5.0], [5.5, 4.8], color="#0F172A", lw=1.5); ax.plot([1.8, 8.2], [4.8, 4.8], color="#0F172A", lw=1.5)
    for name, x, y in sub_nodes:
        ax.plot([x, x], [4.8, y + 0.5], color="#0F172A", lw=1.5)
        color = "#FEF08A" if "IT" in name else "#F1F5F9"
        ax.add_patch(patches.FancyBboxPatch((x - 0.9, y - 0.5), 1.8, 1.0, boxstyle="round,pad=0.15", ec="#0F172A", fc=color, lw=1.2))
        ax.text(x, y, name, ha='center', va='center', fontsize=7.5, fontweight='bold')
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_2_2.png"), bbox_inches='tight'); plt.close()

# --- BAB III USE CASES ---
def gen_3_1():
    fig, ax = plt.subplots(figsize=(8.5, 5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 6); ax.axis('off')
    sys_circle = patches.Circle((5, 3), 1.2, ec="#2563EB", fc="#EFF6FF", lw=2); ax.add_patch(sys_circle)
    ax.text(5, 3, "SISTEM NAVIGASI\nNAV-RS RSUD HBK\n(Leaflet.js & Dijkstra)", ha='center', va='center', fontsize=9, fontweight='bold', color="#1E3A8A")
    ax.add_patch(patches.FancyBboxPatch((0.5, 2.2), 2.2, 1.6, boxstyle="round,pad=0.2", ec="#0F172A", fc="#F8FAFC", lw=1.5))
    ax.text(1.6, 3, "PENGUNJUNG /\nPASIEN RSUD", ha='center', va='center', fontsize=8.5, fontweight='bold')
    ax.add_patch(patches.FancyBboxPatch((7.3, 2.2), 2.2, 1.6, boxstyle="round,pad=0.2", ec="#0F172A", fc="#F8FAFC", lw=1.5))
    ax.text(8.4, 3, "ADMINISTRATOR IT /\nSTAF SIMRS", ha='center', va='center', fontsize=8.5, fontweight='bold')
    ax.annotate('Scan QR / Input Tujuan', xy=(3.75, 3.4), xytext=(2.7, 3.4), arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.3), fontsize=7.5, ha='center')
    ax.annotate('Peta 2D & Rute Dijkstra', xy=(2.7, 2.6), xytext=(3.75, 2.6), arrowprops=dict(arrowstyle="->", color="#059669", lw=1.3), fontsize=7.5, ha='center')
    ax.annotate('Kelola Nodes & Ruangan', xy=(6.25, 3.4), xytext=(7.3, 3.4), arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.3), fontsize=7.5, ha='center')
    ax.annotate('Visualisasi Graf & Log', xy=(7.3, 2.6), xytext=(6.25, 2.6), arrowprops=dict(arrowstyle="->", color="#059669", lw=1.3), fontsize=7.5, ha='center')
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_3_1.png"), bbox_inches='tight'); plt.close()

def gen_3_2():
    fig, ax = plt.subplots(figsize=(8, 5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 6); ax.axis('off')
    ax.add_patch(patches.Rectangle((3.2, 0.4), 5.6, 5.2, ec="#64748B", fc="#F8FAFC", lw=1.5, ls="--"))
    ax.text(6.0, 5.3, "NAV-RS (Aktor: Pengunjung)", ha='center', fontweight='bold', color="#334155")
    ax.text(1.2, 3.2, "ACTOR\nPengunjung /\nPasien", ha='center', fontweight='bold', fontsize=9)
    ucs = [("Memindai QR Code Lokasi Fisik", 4.5), ("Menjelajahi Peta 2D (Zoom/Pan/Floor)", 3.5), ("Mencari Ruangan (Autocomplete)", 2.5), ("Kalkulasi Rute Terpendek Dijkstra", 1.5), ("Melihat Panduan Turn-by-Turn", 0.7)]
    for text, y in ucs:
        ax.add_patch(patches.Ellipse((6.0, y), 4.0, 0.7, ec="#2563EB", fc="#EFF6FF", lw=1.3))
        ax.text(6.0, y, text, ha='center', va='center', fontsize=7.5, color="#1E3A8A")
        ax.plot([1.6, 4.0], [3.0, y], color="#475569", lw=1.1)
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_3_2.png"), bbox_inches='tight'); plt.close()

def gen_3_3():
    fig, ax = plt.subplots(figsize=(8, 4.5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 5); ax.axis('off')
    ax.add_patch(patches.Rectangle((3.2, 0.4), 5.6, 4.2, ec="#64748B", fc="#F8FAFC", lw=1.5, ls="--"))
    ax.text(6.0, 4.3, "NAV-RS (Aktor: Staf Informasi)", ha='center', fontweight='bold', color="#334155")
    ax.text(1.2, 2.5, "ACTOR\nStaf Informasi /\nPetugas RS", ha='center', fontweight='bold', fontsize=9)
    ucs = [("Bantu Pasien Cari Poliklinik", 3.4), ("Cetak / Tunjukkan QR Code Lokasi", 2.3), ("Pandu Rute Lintas Lantai", 1.2)]
    for text, y in ucs:
        ax.add_patch(patches.Ellipse((6.0, y), 4.2, 0.7, ec="#059669", fc="#ECFDF5", lw=1.3))
        ax.text(6.0, y, text, ha='center', va='center', fontsize=8, color="#065F46")
        ax.plot([1.6, 3.9], [2.5, y], color="#475569", lw=1.1)
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_3_3.png"), bbox_inches='tight'); plt.close()

def gen_3_4():
    fig, ax = plt.subplots(figsize=(8, 4.5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 5); ax.axis('off')
    ax.add_patch(patches.Rectangle((3.2, 0.4), 5.6, 4.2, ec="#64748B", fc="#F8FAFC", lw=1.5, ls="--"))
    ax.text(6.0, 4.3, "NAV-RS (Aktor: Admin IT)", ha='center', fontweight='bold', color="#334155")
    ax.text(1.2, 2.5, "ACTOR\nAdministrator\nIT / SIMRS", ha='center', fontweight='bold', fontsize=9)
    ucs = [("Pengelolaan Koordinat Ruangan", 3.4), ("Pengelolaan Simpul Graf Koridor", 2.3), ("Pengujian Visualisasi Rute Navigasi", 1.2)]
    for text, y in ucs:
        ax.add_patch(patches.Ellipse((6.0, y), 4.2, 0.7, ec="#7C3AED", fc="#F5F3FF", lw=1.3))
        ax.text(6.0, y, text, ha='center', va='center', fontsize=8, color="#5B21B6")
        ax.plot([1.6, 3.9], [2.5, y], color="#475569", lw=1.1)
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_3_4.png"), bbox_inches='tight'); plt.close()

# --- SEQUENCES 3_5 s.d 3_10 ---
def helper_seq(filename, lifelines, msgs, title=""):
    fig, ax = plt.subplots(figsize=(8.5, 4.5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 5.2); ax.axis('off')
    if title: ax.text(5, 4.9, title, ha='center', fontweight='bold', fontsize=9.5)
    for name, x in lifelines:
        ax.add_patch(patches.Rectangle((x-1.0, 4.2), 2.0, 0.5, ec="#0F172A", fc="#E2E8F0", lw=1.2))
        ax.text(x, 4.45, name, ha='center', va='center', fontsize=7.5, fontweight='bold')
        ax.plot([x, x], [0.6, 4.2], ls="--", color="#94A3B8")
    for x1, x2, y, lbl in msgs:
        if x1 == x2:
            ax.annotate('', xy=(x1, y-0.3), xytext=(x1, y), arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.2, connectionstyle="arc3,rad=-0.4"))
            ax.text(x1+0.2, y-0.15, lbl, fontsize=6.8)
        else:
            c = "#059669" if x1 > x2 else "#2563EB"
            ax.annotate('', xy=(x2, y), xytext=(x1, y), arrowprops=dict(arrowstyle="->", color=c, lw=1.3))
            ax.text((x1+x2)/2, y+0.1, lbl, ha='center', fontsize=7, fontweight='bold')
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, filename), bbox_inches='tight'); plt.close()

def gen_sequences():
    helper_seq("g_3_5.png", [("Pengguna", 1.5), ("Search UI", 4.5), ("Data Ruangan", 8.0)],
               [(1.5, 4.5, 3.5, "1. Ketik nama 'Poli Mata'"), (4.5, 8.0, 2.7, "2. Filter rooms data"), (8.0, 4.5, 1.9, "3. Return match items"), (4.5, 1.5, 1.1, "4. Render autocomplete dropdown")])
    
    helper_seq("g_3_6.png", [("Pengguna", 1.5), ("Category Chips", 4.5), ("Map Engine", 8.0)],
               [(1.5, 4.5, 3.5, "1. Klik Chip 'Poliklinik'"), (4.5, 8.0, 2.7, "2. Filter rooms by category"), (8.0, 1.5, 1.5, "3. Highlight marker poli di peta")])

    helper_seq("g_3_7.png", [("Pengguna", 1.2), ("Route Planner", 3.8), ("Router Dijkstra", 6.5), ("Map Engine", 9.0)],
               [(1.2, 3.8, 3.8, "1. Input Awal & Tujuan (Lt.1)"), (3.8, 6.5, 3.0, "2. findShortestRouteDetailed()"), (6.5, 6.5, 2.3, "3. Calculate Dijkstra & Euclidean"), (6.5, 3.8, 1.6, "4. Return routeCoords & steps"), (3.8, 9.0, 1.0, "5. Draw Polyline Line")])

    helper_seq("g_3_8.png", [("Pengguna", 1.2), ("Route Planner", 3.8), ("Router MultiFloor", 6.5), ("Map Engine", 9.0)],
               [(1.2, 3.8, 3.8, "1. Awal (Lt.1) -> Tujuan (Lt.2)"), (3.8, 6.5, 3.0, "2. Split Sub-Rute via Stair Node"), (6.5, 6.5, 2.3, "3. Dijkstra Lt.1 -> Stair -> Lt.2"), (6.5, 3.8, 1.6, "4. Return Multi-floor Path"), (3.8, 9.0, 1.0, "5. Draw Polyline & Stair Switch Button")])

    helper_seq("g_3_9.png", [("Kamera HP", 1.5), ("QR Location Handler", 5.0), ("Map State", 8.5)],
               [(1.5, 5.0, 3.5, "1. Scan QR Stiker ?from=lobi"), (5.0, 5.0, 2.7, "2. Parse URL Param"), (5.0, 8.5, 1.9, "3. Set Active Start = Lobi Utama"), (8.5, 1.5, 1.1, "4. Lock Camera View di Lobi")])

    helper_seq("g_3_10.png", [("Pengguna", 1.5), ("Theme Controller", 5.0), ("LocalStorage", 8.5)],
               [(1.5, 5.0, 3.5, "1. Klik Toggle Theme"), (5.0, 8.5, 2.7, "2. Save theme preference"), (5.0, 1.5, 1.5, "3. Apply Dark Mode CSS Class")])

# --- ACTIVITIES 3_11 s.d 3_16 ---
def helper_act(filename, steps, title=""):
    fig, ax = plt.subplots(figsize=(7, 7), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 9); ax.axis('off')
    if title: ax.text(5, 8.6, title, ha='center', fontweight='bold', fontsize=9.5)
    ax.add_patch(patches.Circle((5, 8.1), 0.18, ec="#000", fc="#000"))
    y_curr = 8.1
    for step in steps:
        y_next = y_curr - 1.2
        ax.annotate('', xy=(5, y_next + 0.3), xytext=(5, y_curr - 0.18), arrowprops=dict(arrowstyle="->", lw=1.2))
        ax.add_patch(patches.FancyBboxPatch((2.2, y_next - 0.2), 5.6, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
        ax.text(5, y_next, step, ha='center', va='center', fontsize=7.5)
        y_curr = y_next
    ax.annotate('', xy=(5, y_curr - 0.9), xytext=(5, y_curr - 0.2), arrowprops=dict(arrowstyle="->", lw=1.2))
    ax.add_patch(patches.Circle((5, y_curr - 1.1), 0.22, ec="#000", fc="#FFF", lw=1.3))
    ax.add_patch(patches.Circle((5, y_curr - 1.1), 0.13, ec="#000", fc="#000"))
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, filename), bbox_inches='tight'); plt.close()

def gen_activities():
    helper_act("g_3_11.png", ["Pengguna Mengetik Nama Ruangan", "Sistem Memproses Autocomplete Search", "Pengguna Memilih Ruangan dari Daftar", "Kamera Peta Memusat ke Ruangan"], "Activity Diagram Pencarian Ruangan")
    helper_act("g_3_12.png", ["Pengguna Memilih Titik Awal & Tujuan", "Sistem Memvalidasi Titik Tidak Kembar", "Kalkulasi Algoritma Dijkstra Satu Lantai", "Render Polyline & Turn-by-Turn Cards"], "Activity Diagram Navigasi Satu Lantai")
    helper_act("g_3_13.png", ["Pilih Awal (Lt.1) dan Tujuan (Lt.2)", "Sistem Cari Simpul Tangga Terdekat", "Hitung Sub-Rute Lt.1 ke Tangga & Tangga ke Lt.2", "Tampilkan Panduan Peralihan Tangga"], "Activity Diagram Navigasi Multi-Lantai")
    helper_act("g_3_14.png", ["Pindai Kode QR Stiker Fisik Ruangan", "Peramban Membuka Web URL ?from=id", "Deteksi Parameter & Kunci Lokasi Awal", "Pengguna Tinggal Memilih Ruangan Tujuan"], "Activity Diagram Pemindaian QR Code")
    helper_act("g_3_15.png", ["Klik Tombol Pengalih 'Lantai 2'", "Sembunyikan Layer Peta & Marker Lt. 1", "Muat Gambar Denah & Marker Lt. 2", "Kamera Peta Menyesuaikan Tampilan Lt. 2"], "Activity Diagram Peralihan Lantai Peta")
    helper_act("g_3_16.png", ["Admin Membuka Editor Dev Mode", "Pengaturan Koordinat & Angle Grid 48°", "Penambahan / Penghapusan Node Koridor", "Simpan Konfigurasi Baru ke Data.js"], "Activity Diagram Pengelolaan Admin IT")

# --- GRAF & ARSITEKTUR 3_17 s.d 3_22 ---
def gen_graf_and_arch():
    # 3_17
    fig, ax = plt.subplots(figsize=(8.5, 5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 6); ax.axis('off')
    ax.text(5, 5.5, "Pemodelan Simpul Graf Koridor dan Lorong (Lantai 1)", ha='center', fontweight='bold', fontsize=9.5)
    nodes = {"N_LOBI": (1.5, 2.0), "N_KASIR": (1.5, 4.0), "N_POLI_MATA": (5.0, 4.5), "N_TANGGA": (7.5, 2.0), "N_IGD": (5.0, 1.5)}
    for nid, (nx, ny) in nodes.items():
        c = "#DC2626" if "LOBI" in nid else ("#2563EB" if "TANGGA" in nid else "#059669")
        ax.add_patch(patches.Circle((nx, ny), 0.3, ec=c, fc="#FFF", lw=2))
        ax.text(nx, ny, nid.replace("N_", ""), ha='center', va='center', fontsize=6.5, fontweight='bold', color=c)
    ax.plot([1.5, 1.5], [2.3, 3.7], color="#2563EB", lw=2)
    ax.plot([1.5, 5.0], [4.0, 4.5], color="#2563EB", lw=2)
    ax.plot([1.5, 5.0], [2.0, 1.5], color="#2563EB", lw=2)
    ax.plot([5.0, 7.5], [1.5, 2.0], color="#2563EB", lw=2)
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_3_17.png"), bbox_inches='tight'); plt.close()

    # 3_18
    fig, ax = plt.subplots(figsize=(8.5, 5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 6); ax.axis('off')
    ax.text(5, 5.5, "Pemodelan Transisi Vertikal Simpul Tangga Multi-Lantai", ha='center', fontweight='bold', fontsize=9.5)
    ax.add_patch(patches.Rectangle((1.0, 1.0), 3.5, 3.8, ec="#2563EB", fc="#EFF6FF", lw=1.5, ls="--"))
    ax.text(2.75, 4.3, "LANTAI 1", ha='center', fontweight='bold', color="#1E3A8A")
    ax.add_patch(patches.Rectangle((5.5, 1.0), 3.5, 3.8, ec="#7C3AED", fc="#F5F3FF", lw=1.5, ls="--"))
    ax.text(7.25, 4.3, "LANTAI 2", ha='center', fontweight='bold', color="#5B21B6")
    ax.add_patch(patches.Circle((2.75, 2.5), 0.35, ec="#2563EB", fc="#FFF", lw=2))
    ax.text(2.75, 2.5, "Tangga Lt1", ha='center', va='center', fontsize=7, fontweight='bold')
    ax.add_patch(patches.Circle((7.25, 2.5), 0.35, ec="#7C3AED", fc="#FFF", lw=2))
    ax.text(7.25, 2.5, "Tangga Lt2", ha='center', va='center', fontsize=7, fontweight='bold')
    ax.annotate('Transisi Tangga (Lt.1 ↔ Lt.2)', xy=(6.8, 2.5), xytext=(3.2, 2.5), arrowprops=dict(arrowstyle="<->", color="#DC2626", lw=2.5, ls=":"), fontsize=8, fontweight='bold', color="#DC2626", ha='center', va='bottom')
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_3_18.png"), bbox_inches='tight'); plt.close()

    # 3_19
    fig, ax = plt.subplots(figsize=(8.5, 5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 6); ax.axis('off')
    ax.text(5, 5.4, "Desain Arsitektural Modular Client-Side System NAV-RS", ha='center', fontweight='bold', fontsize=9.5)
    mods = [("Map Engine\n(map-init.js)", 1.8, 3.5, "#DBEAFE"), ("Router Engine\n(router.js)", 3.9, 3.5, "#DCFCE7"), ("Marker & Label\n(markers.js)", 6.0, 3.5, "#FEF08A"), ("QR Location\n(qr-location.js)", 8.1, 3.5, "#F3E8FF")]
    for title, x, y, color in mods:
        ax.add_patch(patches.FancyBboxPatch((x-0.9, y-0.6), 1.8, 1.2, boxstyle="round,pad=0.15", ec="#0F172A", fc=color, lw=1.2))
        ax.text(x, y, title, ha='center', va='center', fontsize=7.5, fontweight='bold')
    ax.add_patch(patches.FancyBboxPatch((1.0, 0.8), 8.0, 1.2, boxstyle="round,pad=0.2", ec="#0F172A", fc="#F8FAFC", lw=1.5))
    ax.text(5, 1.4, "CORE DATA & CONFIGURATION (data.js)\nrooms array, corridorNodes, corridorEdges", ha='center', va='center', fontsize=8, fontweight='bold')
    for _, x, y, _ in mods: ax.annotate('', xy=(x, 2.0), xytext=(x, 2.9), arrowprops=dict(arrowstyle="<->", color="#0F172A", lw=1.2))
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_3_19.png"), bbox_inches='tight'); plt.close()

    # 3_20, 3_21, 3_22 Mockups
    for fname, ttext in [("g_3_20.png", "Desain Antarmuka Peta Utama 2D & Switch Floor"), ("g_3_21.png", "Desain Panel Perencanaan Rute (Route Planner)"), ("g_3_22.png", "Desain Modal Kode QR Penanda Lokasi Fisik")]:
        fig, ax = plt.subplots(figsize=(8, 4.5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 5); ax.axis('off')
        ax.add_patch(patches.Rectangle((0.5, 0.5), 9.0, 4.0, ec="#2563EB", fc="#F8FAFC", lw=1.5))
        ax.text(5, 2.5, f"[ MOCKUP DESIGN MOCKUP ]\n{ttext}", ha='center', va='center', fontsize=9, fontweight='bold', color="#1E3A8A")
        plt.tight_layout(); plt.savefig(os.path.join(out_dir, fname), bbox_inches='tight'); plt.close()

# --- BAB IV 4_1 s.d 4_8 ---
def gen_bab_iv_figures():
    screenshots = [
        ("g_4_1.png", "Tangkapan Layar Tampilan Peta Utama 2D Interaktif (Lantai 1)"),
        ("g_4_2.png", "Tangkapan Layar Tampilan Peta Utama 2D Interaktif (Lantai 2)"),
        ("g_4_3.png", "Tangkapan Layar Fitur Pencarian Autocomplete Ruangan"),
        ("g_4_4.png", "Tangkapan Layar Visualisasi Rute Terpendek Dijkstra (Garis Polyline)"),
        ("g_4_5.png", "Tangkapan Layar Kartu Panduan Navigasi Turn-by-Turn Guidance"),
        ("g_4_6.png", "Tangkapan Layar Fitur Deteksi Titik Awal Otomatis via QR Code"),
        ("g_4_7.png", "Tangkapan Layar Tampilan Aplikasi Mode Gelap (Dark Mode)")
    ]
    for fname, caption in screenshots:
        fig, ax = plt.subplots(figsize=(8, 4.5), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 5); ax.axis('off')
        ax.add_patch(patches.Rectangle((0.5, 0.5), 9.0, 4.0, ec="#059669", fc="#ECFDF5", lw=1.5))
        ax.text(5, 2.5, f"[ SCREENSHOT APLIKASI NYATA VERCEL ]\n{caption}", ha='center', va='center', fontsize=8.5, fontweight='bold', color="#065F46")
        plt.tight_layout(); plt.savefig(os.path.join(out_dir, fname), bbox_inches='tight'); plt.close()

    # 4_8 WhiteBox Flowgraph
    fig, ax = plt.subplots(figsize=(8, 8), dpi=300); ax.set_xlim(0, 10); ax.set_ylim(0, 10); ax.axis('off')
    ax.text(5, 9.5, "Flowgraph Pengujian WhiteBox Fungsi Dijkstra (runDijkstraCore)", ha='center', fontsize=9.5, fontweight='bold')
    nodes = [(1, "Start (1)", 5, 8.5), (2, "Validasi Input (2)", 5, 7.3), (3, "Graf Kosong? (3)", 2.5, 6.0), (4, "Init Distance Array (4)", 7.5, 6.0), (5, "Queue Minimum (5)", 7.5, 4.8), (6, "Tetangga < Min? (6)", 7.5, 3.6), (7, "Update Dist & Parent (7)", 9.0, 2.4), (8, "Multi-Floor Stair? (8)", 6.0, 2.4), (9, "Reconstruct Path (9)", 6.0, 1.2), (10, "Return Rute (10)", 5.0, 0.3)]
    for n_id, label, x, y in nodes:
        ax.add_patch(patches.Circle((x, y), 0.35, ec="#2563EB", fc="#EFF6FF", lw=1.5))
        ax.text(x, y, str(n_id), ha='center', va='center', fontsize=9, fontweight='bold', color="#1E3A8A")
        ax.text(x + 0.55, y, label.split(" (")[0], ha='left', va='center', fontsize=8)
    edges = [((5, 8.15), (5, 7.65)), ((5, 6.95), (2.5, 6.35)), ((5, 6.95), (7.5, 6.35)), ((2.5, 5.65), (5, 0.65)), ((7.5, 5.65), (7.5, 5.15)), ((7.5, 4.45), (7.5, 3.95)), ((7.5, 3.25), (9.0, 2.75)), ((7.5, 3.25), (6.0, 2.75)), ((9.0, 2.05), (7.5, 4.45)), ((6.0, 2.05), (6.0, 1.55)), ((6.0, 0.85), (5.0, 0.65))]
    for p1, p2 in edges: ax.annotate('', xy=p2, xytext=p1, arrowprops=dict(arrowstyle="->", color="#0F172A", lw=1.2))
    plt.tight_layout(); plt.savefig(os.path.join(out_dir, "g_4_8.png"), bbox_inches='tight'); plt.close()

if __name__ == "__main__":
    gen_2_1(); gen_2_2()
    gen_3_1(); gen_3_2(); gen_3_3(); gen_3_4()
    gen_sequences()
    gen_activities()
    gen_graf_and_arch()
    gen_bab_iv_figures()
    print("\nSELURUH 32 GAMBAR DIAGRAM INDIVIDUAL BERHASIL DIGENERATE!")
