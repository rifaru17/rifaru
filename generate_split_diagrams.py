# -*- coding: utf-8 -*-
"""
Script Generator Diagram Terpecah (Split Diagrams) Sesuai Standar Laporan PKL PDF
Menghasilkan diagram UML individual per skenario/aktor:
- Use Case: Pengunjung, Admin
- Sequence: Autocomplete Search, Dijkstra Routing, QR Code Scanning, Dark Mode
- Activity: Navigasi Rute, Pemindaian QR Code, Peralihan Lantai, Pengelolaan Admin
- Graf & Arsitektur: Graf Dijkstra, Arsitektur Modular
"""

import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

out_dir = r"c:\magang\assets\diagrams"
os.makedirs(out_dir, exist_ok=True)

plt.rcParams['font.sans-serif'] = 'Arial'
plt.rcParams['font.family'] = 'sans-serif'

# 1. USE CASE PENGUNJUNG (Gambar 3.2)
def gen_usecase_pengunjung():
    fig, ax = plt.subplots(figsize=(8, 5.5), dpi=300)
    ax.set_xlim(0, 10); ax.set_ylim(0, 6); ax.axis('off')
    ax.add_patch(patches.Rectangle((3.2, 0.4), 5.6, 5.2, ec="#64748B", fc="#F8FAFC", lw=1.5, ls="--"))
    ax.text(6.0, 5.3, "System NAV-RS (Pengunjung)", ha='center', fontweight='bold', color="#334155")

    ax.text(1.2, 3.2, "ACTOR\nPengunjung /\nPasien", ha='center', fontweight='bold', fontsize=9.5)

    ucs = [
        ("Memindai QR Code Lokasi Fisik", 4.5),
        ("Menjelajahi Peta 2D (Zoom/Pan/Floor)", 3.5),
        ("Mencari Ruangan (Autocomplete)", 2.5),
        ("Kalkulasi Rute Terpendek Dijkstra", 1.5),
        ("Melihat Panduan Turn-by-Turn", 0.7)
    ]
    for text, y in ucs:
        ax.add_patch(patches.Ellipse((6.0, y), 4.0, 0.7, ec="#2563EB", fc="#EFF6FF", lw=1.5))
        ax.text(6.0, y, text, ha='center', va='center', fontsize=8, color="#1E3A8A")
        ax.plot([1.6, 4.0], [3.0, y], color="#475569", lw=1.2)

    path = os.path.join(out_dir, "diagram_usecase_pengunjung.png")
    plt.tight_layout(); plt.savefig(path, bbox_inches='tight'); plt.close()
    print("[OK] Created:", path)

# 2. USE CASE ADMIN (Gambar 3.3)
def gen_usecase_admin():
    fig, ax = plt.subplots(figsize=(8, 4.5), dpi=300)
    ax.set_xlim(0, 10); ax.set_ylim(0, 5); ax.axis('off')
    ax.add_patch(patches.Rectangle((3.2, 0.4), 5.6, 4.2, ec="#64748B", fc="#F8FAFC", lw=1.5, ls="--"))
    ax.text(6.0, 4.3, "System NAV-RS (Admin IT)", ha='center', fontweight='bold', color="#334155")

    ax.text(1.2, 2.5, "ACTOR\nAdministrator\nIT / SIMRS", ha='center', fontweight='bold', fontsize=9.5)

    ucs = [
        ("Pengelolaan Koordinat Ruangan", 3.4),
        ("Pengelolaan Simpul Graf Koridor", 2.3),
        ("Pengujian Visualisasi Rute Navigasi", 1.2)
    ]
    for text, y in ucs:
        ax.add_patch(patches.Ellipse((6.0, y), 4.2, 0.7, ec="#7C3AED", fc="#F5F3FF", lw=1.5))
        ax.text(6.0, y, text, ha='center', va='center', fontsize=8.5, color="#5B21B6")
        ax.plot([1.6, 3.9], [2.5, y], color="#475569", lw=1.2)

    path = os.path.join(out_dir, "diagram_usecase_admin.png")
    plt.tight_layout(); plt.savefig(path, bbox_inches='tight'); plt.close()
    print("[OK] Created:", path)

# 3. SEQUENCE SEARCH (Gambar 3.4)
def gen_seq_search():
    fig, ax = plt.subplots(figsize=(8.5, 4.5), dpi=300)
    ax.set_xlim(0, 10); ax.set_ylim(0, 5); ax.axis('off')
    lifelines = [("Pengguna", 1.5), ("Search UI", 4.5), ("Data Ruangan (data.js)", 8.0)]
    for name, x in lifelines:
        ax.add_patch(patches.Rectangle((x-1.0, 4.2), 2.0, 0.5, ec="#0F172A", fc="#E2E8F0", lw=1.2))
        ax.text(x, 4.45, name, ha='center', va='center', fontsize=8, fontweight='bold')
        ax.plot([x, x], [0.6, 4.2], ls="--", color="#94A3B8")

    msgs = [
        (1.5, 4.5, 3.5, "1. Ketik kata kunci 'Poli Mata'"),
        (4.5, 8.0, 2.7, "2. Filter rooms.filter(name.includes)"),
        (8.0, 4.5, 1.9, "3. Return daftar saran ruangan"),
        (4.5, 1.5, 1.1, "4. Tampilkan dropdown autocomplete")
    ]
    for x1, x2, y, lbl in msgs:
        c = "#059669" if x1 > x2 else "#2563EB"
        ax.annotate('', xy=(x2, y), xytext=(x1, y), arrowprops=dict(arrowstyle="->", color=c, lw=1.3))
        ax.text((x1+x2)/2, y+0.12, lbl, ha='center', fontsize=7.5, fontweight='bold')

    path = os.path.join(out_dir, "diagram_seq_search.png")
    plt.tight_layout(); plt.savefig(path, bbox_inches='tight'); plt.close()
    print("[OK] Created:", path)

# 4. SEQUENCE DIJKSTRA (Gambar 3.5)
def gen_seq_dijkstra():
    fig, ax = plt.subplots(figsize=(8.5, 5), dpi=300)
    ax.set_xlim(0, 10); ax.set_ylim(0, 5.5); ax.axis('off')
    lifelines = [("Pengguna", 1.2), ("Route Planner", 3.8), ("Router (router.js)", 6.5), ("Map Engine", 9.0)]
    for name, x in lifelines:
        ax.add_patch(patches.Rectangle((x-0.9, 4.7), 1.8, 0.5, ec="#0F172A", fc="#E2E8F0", lw=1.2))
        ax.text(x, 4.95, name, ha='center', va='center', fontsize=7.5, fontweight='bold')
        ax.plot([x, x], [0.6, 4.7], ls="--", color="#94A3B8")

    msgs = [
        (1.2, 3.8, 4.1, "1. Pilih Titik Awal & Tujuan"),
        (3.8, 6.5, 3.3, "2. findShortestRouteDetailed(start, end)"),
        (6.5, 6.5, 2.6, "3. Self Call: Hitung Dijkstra & Distance"),
        (6.5, 3.8, 1.9, "4. Return {routeCoords, steps, meters}"),
        (3.8, 9.0, 1.2, "5. drawNavigationRoute() Polyline"),
    ]
    for x1, x2, y, lbl in msgs:
        if x1 == x2:
            ax.annotate('', xy=(x1, y-0.3), xytext=(x1, y), arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.2, connectionstyle="arc3,rad=-0.4"))
            ax.text(x1+0.2, y-0.15, lbl, fontsize=7)
        else:
            c = "#059669" if x1 > x2 else "#2563EB"
            ax.annotate('', xy=(x2, y), xytext=(x1, y), arrowprops=dict(arrowstyle="->", color=c, lw=1.3))
            ax.text((x1+x2)/2, y+0.1, lbl, ha='center', fontsize=7, fontweight='bold')

    path = os.path.join(out_dir, "diagram_seq_dijkstra.png")
    plt.tight_layout(); plt.savefig(path, bbox_inches='tight'); plt.close()
    print("[OK] Created:", path)

# 5. SEQUENCE QR CODE (Gambar 3.6)
def gen_seq_qrcode():
    fig, ax = plt.subplots(figsize=(8.5, 4.5), dpi=300)
    ax.set_xlim(0, 10); ax.set_ylim(0, 5); ax.axis('off')
    lifelines = [("Kamera HP", 1.5), ("QR Handler (qr-location.js)", 5.0), ("State & Map Engine", 8.5)]
    for name, x in lifelines:
        ax.add_patch(patches.Rectangle((x-1.1, 4.2), 2.2, 0.5, ec="#0F172A", fc="#E2E8F0", lw=1.2))
        ax.text(x, 4.45, name, ha='center', va='center', fontsize=7.5, fontweight='bold')
        ax.plot([x, x], [0.6, 4.2], ls="--", color="#94A3B8")

    msgs = [
        (1.5, 5.0, 3.4, "1. Scan Kode QR Stiker Fisik (?from=lobi)"),
        (5.0, 5.0, 2.6, "2. Parse Parameter URL ?from=lobi"),
        (5.0, 8.5, 1.8, "3. Set Active Start Location = Lobi Utama"),
        (8.5, 1.5, 1.0, "4. Kunci Kamera Peta di Lobi & Siap Pilih Tujuan")
    ]
    for x1, x2, y, lbl in msgs:
        if x1 == x2:
            ax.annotate('', xy=(x1, y-0.3), xytext=(x1, y), arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.2, connectionstyle="arc3,rad=-0.4"))
            ax.text(x1+0.2, y-0.15, lbl, fontsize=7)
        else:
            c = "#059669" if x1 > x2 else "#2563EB"
            ax.annotate('', xy=(x2, y), xytext=(x1, y), arrowprops=dict(arrowstyle="->", color=c, lw=1.3))
            ax.text((x1+x2)/2, y+0.1, lbl, ha='center', fontsize=7.5, fontweight='bold')

    path = os.path.join(out_dir, "diagram_seq_qrcode.png")
    plt.tight_layout(); plt.savefig(path, bbox_inches='tight'); plt.close()
    print("[OK] Created:", path)

# 6. ACTIVITY NAVIGASI (Gambar 3.8)
def gen_act_navigasi():
    fig, ax = plt.subplots(figsize=(7, 8), dpi=300)
    ax.set_xlim(0, 10); ax.set_ylim(0, 10); ax.axis('off')
    ax.add_patch(patches.Circle((5, 9.4), 0.18, ec="#000", fc="#000"))

    nodes = [
        ("Pilih Ruangan Awal & Tujuan", 8.4),
        ("Apakah Awal == Tujuan?", 7.0),
        ("Proses Rute Dijkstra", 5.6),
        ("Gambar Polyline pada Denah", 4.2),
        ("Tampilkan Kartu Panduan Turn-by-Turn", 2.8)
    ]
    ax.annotate('', xy=(5, 8.7), xytext=(5, 9.2), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.FancyBboxPatch((2.5, 8.2), 5.0, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 8.45, nodes[0][0], ha='center', fontsize=8)

    ax.annotate('', xy=(5, 7.3), xytext=(5, 8.2), arrowprops=dict(arrowstyle="->", lw=1.3))
    diamond = patches.Polygon([[5, 7.3], [7.2, 6.8], [5, 6.3], [2.8, 6.8]], ec="#DC2626", fc="#FEF2F2", lw=1.3)
    ax.add_patch(diamond)
    ax.text(5, 6.8, nodes[1][0], ha='center', fontsize=7.5, fontweight='bold')

    ax.annotate('', xy=(5, 5.9), xytext=(5, 6.3), arrowprops=dict(arrowstyle="->", color="#059669", lw=1.3))
    ax.text(5.3, 6.1, "Tidak", color="#059669", fontsize=8, fontweight='bold')

    ax.add_patch(patches.FancyBboxPatch((2.5, 5.4), 5.0, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 5.65, nodes[2][0], ha='center', fontsize=8)

    ax.annotate('', xy=(5, 4.5), xytext=(5, 5.4), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.FancyBboxPatch((2.2, 4.0), 5.6, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 4.25, nodes[3][0], ha='center', fontsize=8)

    ax.annotate('', xy=(5, 3.1), xytext=(5, 4.0), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.FancyBboxPatch((2.0, 2.6), 6.0, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 2.85, nodes[4][0], ha='center', fontsize=8)

    ax.annotate('', xy=(5, 1.7), xytext=(5, 2.6), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.Circle((5, 1.4), 0.22, ec="#000", fc="#FFF", lw=1.3))
    ax.add_patch(patches.Circle((5, 1.4), 0.13, ec="#000", fc="#000"))

    path = os.path.join(out_dir, "diagram_act_navigasi.png")
    plt.tight_layout(); plt.savefig(path, bbox_inches='tight'); plt.close()
    print("[OK] Created:", path)

# 7. ACTIVITY QR CODE (Gambar 3.9)
def gen_act_qrcode():
    fig, ax = plt.subplots(figsize=(7, 6.5), dpi=300)
    ax.set_xlim(0, 10); ax.set_ylim(0, 8); ax.axis('off')
    ax.add_patch(patches.Circle((5, 7.5), 0.18, ec="#000", fc="#000"))

    ax.annotate('', xy=(5, 6.8), xytext=(5, 7.3), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.FancyBboxPatch((2.2, 6.3), 5.6, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 6.55, "Scan QR Stiker di Lobi / Pengaduan", ha='center', fontsize=8)

    ax.annotate('', xy=(5, 5.4), xytext=(5, 6.3), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.FancyBboxPatch((2.2, 4.9), 5.6, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 5.15, "Peramban Membuka Web URL ?from=id", ha='center', fontsize=8)

    ax.annotate('', xy=(5, 4.0), xytext=(5, 4.9), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.FancyBboxPatch((2.0, 3.5), 6.0, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 3.75, "Kunci Titik Awal Otomatis & Focus Camera", ha='center', fontsize=8)

    ax.annotate('', xy=(5, 2.6), xytext=(5, 3.5), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.Circle((5, 2.3), 0.22, ec="#000", fc="#FFF", lw=1.3))
    ax.add_patch(patches.Circle((5, 2.3), 0.13, ec="#000", fc="#000"))

    path = os.path.join(out_dir, "diagram_act_qrcode.png")
    plt.tight_layout(); plt.savefig(path, bbox_inches='tight'); plt.close()
    print("[OK] Created:", path)

# 8. ACTIVITY LANTAI (Gambar 3.10)
def gen_act_lantai():
    fig, ax = plt.subplots(figsize=(7, 6.5), dpi=300)
    ax.set_xlim(0, 10); ax.set_ylim(0, 8); ax.axis('off')
    ax.add_patch(patches.Circle((5, 7.5), 0.18, ec="#000", fc="#000"))

    ax.annotate('', xy=(5, 6.8), xytext=(5, 7.3), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.FancyBboxPatch((2.5, 6.3), 5.0, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 6.55, "Klik Tombol Pengalih 'Lt. 2'", ha='center', fontsize=8)

    ax.annotate('', xy=(5, 5.4), xytext=(5, 6.3), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.FancyBboxPatch((2.0, 4.9), 6.0, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 5.15, "Sembunyikan Layer Lt.1 & Muat Denah Lt.2", ha='center', fontsize=8)

    ax.annotate('', xy=(5, 4.0), xytext=(5, 4.9), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.FancyBboxPatch((2.2, 3.5), 5.6, 0.5, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 3.75, "Render Marker Ruangan & Simpul Tangga Lt.2", ha='center', fontsize=8)

    ax.annotate('', xy=(5, 2.6), xytext=(5, 3.5), arrowprops=dict(arrowstyle="->", lw=1.3))
    ax.add_patch(patches.Circle((5, 2.3), 0.22, ec="#000", fc="#FFF", lw=1.3))
    ax.add_patch(patches.Circle((5, 2.3), 0.13, ec="#000", fc="#000"))

    path = os.path.join(out_dir, "diagram_act_lantai.png")
    plt.tight_layout(); plt.savefig(path, bbox_inches='tight'); plt.close()
    print("[OK] Created:", path)

# 9. ARSITEKTUR MODULAR (Gambar 3.13)
def gen_arsitektur():
    fig, ax = plt.subplots(figsize=(8.5, 5.5), dpi=300)
    ax.set_xlim(0, 10); ax.set_ylim(0, 6); ax.axis('off')

    ax.text(5, 5.4, "Arsitektur Client-Side Modular NAV-RS", ha='center', fontweight='bold', fontsize=10.5)

    mods = [
        ("Map Engine\n(map-init.js)", 1.8, 3.5, "#DBEAFE"),
        ("Router Engine\n(router.js)", 3.9, 3.5, "#DCFCE7"),
        ("Marker & Label\n(markers.js)", 6.0, 3.5, "#FEF08A"),
        ("QR Location\n(qr-location.js)", 8.1, 3.5, "#F3E8FF")
    ]
    for title, x, y, color in mods:
        ax.add_patch(patches.FancyBboxPatch((x-0.9, y-0.6), 1.8, 1.2, boxstyle="round,pad=0.15", ec="#0F172A", fc=color, lw=1.2))
        ax.text(x, y, title, ha='center', va='center', fontsize=8, fontweight='bold')

    ax.add_patch(patches.FancyBboxPatch((1.0, 0.8), 8.0, 1.2, boxstyle="round,pad=0.2", ec="#0F172A", fc="#F8FAFC", lw=1.5))
    ax.text(5, 1.4, "CORE DATA & CONFIGURATION (data.js)\nrooms array, corridorNodes, corridorEdges", ha='center', va='center', fontsize=8.5, fontweight='bold', color="#1E293B")

    for _, x, y, _ in mods:
        ax.annotate('', xy=(x, 2.0), xytext=(x, 2.9), arrowprops=dict(arrowstyle="<->", color="#0F172A", lw=1.2))

    path = os.path.join(out_dir, "diagram_arsitektur.png")
    plt.tight_layout(); plt.savefig(path, bbox_inches='tight'); plt.close()
    print("[OK] Created:", path)

if __name__ == "__main__":
    gen_usecase_pengunjung()
    gen_usecase_admin()
    gen_seq_search()
    gen_seq_dijkstra()
    gen_seq_qrcode()
    gen_act_navigasi()
    gen_act_qrcode()
    gen_act_lantai()
    gen_arsitektur()
    print("\nSELURUH DIAGRAM INDIVIDUAL TERPECAH BERHASIL DIGENERATE!")
