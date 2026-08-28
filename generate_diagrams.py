# -*- coding: utf-8 -*-
"""
Script Generator Seluruh Gambar Diagram & Screenshot UI Laporan PKL RSUD HBK
Menghasilkan 12 gambar PNG beresolusi tinggi:
1. diagram_kerangka_pemikiran.png (Gambar 2.1)
2. diagram_struktur_organisasi.png (Gambar 2.2)
3. diagram_konteks.png (Gambar 3.1)
4. diagram_usecase.png (Gambar 3.2)
5. diagram_activity.png (Gambar 3.3)
6. diagram_sequence.png (Gambar 3.4)
7. diagram_graf_dijkstra.png (Gambar 3.5)
8. ui_peta_utama.png (Gambar 4.1)
9. ui_search_autocomplete.png (Gambar 4.2)
10. ui_rute_dijkstra.png (Gambar 4.3)
11. ui_turn_by_turn.png (Gambar 4.4)
12. ui_flowgraph_whitebox.png (Gambar 4.7)
"""

import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

out_dir = r"c:\magang\assets\diagrams"
os.makedirs(out_dir, exist_ok=True)

plt.rcParams['font.sans-serif'] = 'Arial'
plt.rcParams['font.family'] = 'sans-serif'

# 1. KERANGKA PEMIKIRAN (Gambar 2.1)
def generate_kerangka_pemikiran():
    fig, ax = plt.subplots(figsize=(8, 10), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 12)
    ax.axis('off')

    boxes = [
        ("1. IDENTIFIKASI MASALAH", "Pengunjung tersesat di gedung 2 lantai RSUD HBK\nPetunjuk arah fisik statis & menyita waktu staf", 10),
        ("2. PENDEKATAN TEORITIS", "Indoor Web GIS (Leaflet.js L.CRS.Simple)\nAlgoritma Dijkstra & Integrasi QR Code Fisik", 8),
        ("3. PENGEMBANGAN SISTEM", "Digitasi Denah WebP, Perancangan Simpul Graf Koridor\nPengkodean JavaScript Modular & UI Glassmorphism", 6),
        ("4. PENERAPAN / DEPLOYMENT", "Deployment Vercel Edge Serverless + Security Headers (CSP/SRI)\nPencetakan & Pemasangan Stiker QR Code Lokasi", 4),
        ("5. PENGUJIAN & EVALUASI", "WhiteBox Testing Dijkstra, BlackBox Testing (10 Fitur)\nUser Acceptance Testing (UAT) Skala Likert (10 Responden)", 2)
    ]

    for title, desc, y in boxes:
        rect = patches.FancyBboxPatch((1.0, y - 0.7), 8.0, 1.2, boxstyle="round,pad=0.3", ec="#1E293B", fc="#F1F5F9", lw=1.5)
        ax.add_patch(rect)
        ax.text(5.0, y + 0.2, title, ha='center', va='center', fontsize=11, fontweight='bold', color="#0F172A")
        ax.text(5.0, y - 0.25, desc, ha='center', va='center', fontsize=9.5, color="#334155")

        if y > 2:
            ax.annotate('', xy=(5.0, y - 0.8), xytext=(5.0, y - 0.7),
                        arrowprops=dict(arrowstyle="->", color="#0F172A", lw=2, mutation_scale=15))

    path = os.path.join(out_dir, "diagram_kerangka_pemikiran.png")
    plt.tight_layout()
    plt.savefig(path, bbox_inches='tight')
    plt.close()
    print("[OK] Created:", path)

# 2. STRUKTUR ORGANISASI (Gambar 2.2)
def generate_struktur_organisasi():
    fig, ax = plt.subplots(figsize=(9, 6), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 7)
    ax.axis('off')

    # Direktur
    ax.add_patch(patches.FancyBboxPatch((3.5, 5.5), 3.0, 1.0, boxstyle="round,pad=0.2", ec="#0F172A", fc="#DBEAFE", lw=1.5))
    ax.text(5.0, 6.0, "DIREKTUR RSUD HBK\n(dr. Hj. Dhani, M.Kes)", ha='center', va='center', fontsize=9, fontweight='bold')

    # Sub Bagian
    sub_nodes = [
        ("Bagian Tata Usaha", 1.8, 3.8),
        ("Bidang Pelayanan Medis", 3.9, 3.8),
        ("Bidang Keperawatan", 6.1, 3.8),
        ("Instalasi IT / SIMRS", 8.2, 3.8)
    ]

    ax.plot([5.0, 5.0], [5.5, 4.8], color="#0F172A", lw=1.5)
    ax.plot([1.8, 8.2], [4.8, 4.8], color="#0F172A", lw=1.5)

    for name, x, y in sub_nodes:
        ax.plot([x, x], [4.8, y + 0.5], color="#0F172A", lw=1.5)
        color = "#FEF08A" if "IT" in name else "#F1F5F9"
        ax.add_patch(patches.FancyBboxPatch((x - 0.9, y - 0.5), 1.8, 1.0, boxstyle="round,pad=0.15", ec="#0F172A", fc=color, lw=1.2))
        ax.text(x, y, name, ha='center', va='center', fontsize=8, fontweight='bold')

    path = os.path.join(out_dir, "diagram_struktur_organisasi.png")
    plt.tight_layout()
    plt.savefig(path, bbox_inches='tight')
    plt.close()
    print("[OK] Created:", path)

# 3. DIAGRAM KONTEKS (Gambar 3.1)
def generate_diagram_konteks():
    fig, ax = plt.subplots(figsize=(9, 6), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 6)
    ax.axis('off')

    sys_circle = patches.Circle((5, 3), 1.2, ec="#2563EB", fc="#EFF6FF", lw=2)
    ax.add_patch(sys_circle)
    ax.text(5, 3, "SISTEM NAVIGASI\nNAV-RS RSUD HBK\n(Leaflet.js & Dijkstra)", ha='center', va='center', fontsize=9.5, fontweight='bold', color="#1E3A8A")

    e1_box = patches.FancyBboxPatch((0.5, 2.2), 2.2, 1.6, boxstyle="round,pad=0.2", ec="#0F172A", fc="#F8FAFC", lw=1.5)
    ax.add_patch(e1_box)
    ax.text(1.6, 3, "PENGUNJUNG /\nPASIEN RSUD", ha='center', va='center', fontsize=9, fontweight='bold')

    e2_box = patches.FancyBboxPatch((7.3, 2.2), 2.2, 1.6, boxstyle="round,pad=0.2", ec="#0F172A", fc="#F8FAFC", lw=1.5)
    ax.add_patch(e2_box)
    ax.text(8.4, 3, "ADMINISTRATOR IT /\nSTAF SIMRS", ha='center', va='center', fontsize=9, fontweight='bold')

    ax.annotate('Scan QR / Input Tujuan', xy=(3.75, 3.4), xytext=(2.7, 3.4), arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.5), fontsize=8, ha='center')
    ax.annotate('Peta 2D & Rute Dijkstra', xy=(2.7, 2.6), xytext=(3.75, 2.6), arrowprops=dict(arrowstyle="->", color="#059669", lw=1.5), fontsize=8, ha='center')

    ax.annotate('Kelola Nodes & Ruangan', xy=(6.25, 3.4), xytext=(7.3, 3.4), arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.5), fontsize=8, ha='center')
    ax.annotate('Visualisasi Graf & Log', xy=(7.3, 2.6), xytext=(6.25, 2.6), arrowprops=dict(arrowstyle="->", color="#059669", lw=1.5), fontsize=8, ha='center')

    path = os.path.join(out_dir, "diagram_konteks.png")
    plt.tight_layout()
    plt.savefig(path, bbox_inches='tight')
    plt.close()
    print("[OK] Created:", path)

# 4. USE CASE DIAGRAM (Gambar 3.2)
def generate_usecase():
    fig, ax = plt.subplots(figsize=(9, 7), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 8)
    ax.axis('off')

    sys_box = patches.Rectangle((3.0, 0.5), 5.8, 7.0, ec="#64748B", fc="#F8FAFC", lw=1.5, ls="--")
    ax.add_patch(sys_box)
    ax.text(5.9, 7.2, "Sistem Navigasi NAV-RS", ha='center', fontsize=11, fontweight='bold', color="#334155")

    ax.text(1.2, 4.2, "ACTOR", fontsize=11, fontweight='bold', ha='center')
    ax.text(1.2, 3.4, "Pengunjung /\nPasien", ha='center', fontsize=10, fontweight='bold')

    usecases = [
        ("Memindai QR Code Lokasi", 6.3),
        ("Menjelajahi Peta 2D (Zoom/Pan/Switch)", 5.2),
        ("Mencari Ruangan (Autocomplete)", 4.1),
        ("Kalkulasi Rute Dijkstra", 3.0),
        ("Melihat Panduan Turn-by-Turn", 1.9),
        ("Beralih Mode Gelap (Dark Mode)", 0.9)
    ]

    for uc_text, y in usecases:
        ellipse = patches.Ellipse((5.9, y), 3.8, 0.75, ec="#2563EB", fc="#EFF6FF", lw=1.5)
        ax.add_patch(ellipse)
        ax.text(5.9, y, uc_text, ha='center', va='center', fontsize=8.5, color="#1E3A8A")
        ax.plot([1.6, 4.0], [3.8, y], color="#475569", lw=1.2)

    path = os.path.join(out_dir, "diagram_usecase.png")
    plt.tight_layout()
    plt.savefig(path, bbox_inches='tight')
    plt.close()
    print("[OK] Created:", path)

# 5. ACTIVITY DIAGRAM (Gambar 3.3)
def generate_activity():
    fig, ax = plt.subplots(figsize=(8, 10), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 12)
    ax.axis('off')

    start_circle = patches.Circle((5, 11.2), 0.2, ec="#000", fc="#000")
    ax.add_patch(start_circle)

    steps = [
        ("Buka Web / Scan QR Code Lokasi", 10.2),
        ("Sistem Deteksi QR & Tandai Position Awal", 9.0),
        ("Pilih Ruangan Tujuan Navigasi", 7.8),
        ("Apakah Titik Awal == Tujuan?", 6.5),
        ("Tampilkan Peringatan Titik Kembar", 5.2),
        ("Hitung Rute Terpendek Dijkstra (js/router.js)", 5.2),
        ("Render Polyline Garis Rute & Card Steps", 3.8),
        ("Tampilkan Panduan Turn-by-Turn Navigasi", 2.5)
    ]

    ax.annotate('', xy=(5, 10.4), xytext=(5, 11.0), arrowprops=dict(arrowstyle="->", lw=1.5))
    
    ax.add_patch(patches.FancyBboxPatch((2.5, 9.9), 5.0, 0.6, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 10.2, steps[0][0], ha='center', va='center', fontsize=8.5)
    ax.annotate('', xy=(5, 9.3), xytext=(5, 9.9), arrowprops=dict(arrowstyle="->", lw=1.5))

    ax.add_patch(patches.FancyBboxPatch((2.2, 8.7), 5.6, 0.6, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 9.0, steps[1][0], ha='center', va='center', fontsize=8.5)
    ax.annotate('', xy=(5, 8.1), xytext=(5, 8.7), arrowprops=dict(arrowstyle="->", lw=1.5))

    ax.add_patch(patches.FancyBboxPatch((2.5, 7.5), 5.0, 0.6, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 7.8, steps[2][0], ha='center', va='center', fontsize=8.5)
    ax.annotate('', xy=(5, 6.9), xytext=(5, 7.5), arrowprops=dict(arrowstyle="->", lw=1.5))

    diamond = patches.Polygon([[5, 7.0], [7.2, 6.5], [5, 6.0], [2.8, 6.5]], ec="#DC2626", fc="#FEF2F2", lw=1.5)
    ax.add_patch(diamond)
    ax.text(5, 6.5, steps[3][0], ha='center', va='center', fontsize=8, fontweight='bold')

    ax.annotate('', xy=(1.8, 5.5), xytext=(2.8, 6.5), arrowprops=dict(arrowstyle="->", color="#DC2626", lw=1.5))
    ax.text(2.1, 6.2, "Ya", color="#DC2626", fontsize=8, fontweight='bold')
    ax.add_patch(patches.FancyBboxPatch((0.4, 5.0), 3.0, 0.6, boxstyle="round,pad=0.1", ec="#DC2626", fc="#FEF2F2"))
    ax.text(1.9, 5.3, steps[4][0], ha='center', va='center', fontsize=7.5, color="#991B1B")

    ax.annotate('', xy=(7.2, 5.5), xytext=(7.2, 6.5), arrowprops=dict(arrowstyle="->", color="#059669", lw=1.5))
    ax.text(7.5, 6.2, "Tidak", color="#059669", fontsize=8, fontweight='bold')
    ax.add_patch(patches.FancyBboxPatch((5.0, 5.0), 4.4, 0.6, boxstyle="round,pad=0.1", ec="#059669", fc="#ECFDF5"))
    ax.text(7.2, 5.3, steps[5][0], ha='center', va='center', fontsize=7.5, color="#065F46")

    ax.annotate('', xy=(5, 4.1), xytext=(7.2, 5.0), arrowprops=dict(arrowstyle="->", lw=1.5))
    ax.add_patch(patches.FancyBboxPatch((2.2, 3.5), 5.6, 0.6, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 3.8, steps[6][0], ha='center', va='center', fontsize=8.5)
    ax.annotate('', xy=(5, 2.8), xytext=(5, 3.5), arrowprops=dict(arrowstyle="->", lw=1.5))

    ax.add_patch(patches.FancyBboxPatch((2.2, 2.2), 5.6, 0.6, boxstyle="round,pad=0.1", ec="#0F172A", fc="#F8FAFC"))
    ax.text(5, 2.5, steps[7][0], ha='center', va='center', fontsize=8.5)
    ax.annotate('', xy=(5, 1.4), xytext=(5, 2.2), arrowprops=dict(arrowstyle="->", lw=1.5))

    end_outer = patches.Circle((5, 1.2), 0.25, ec="#000", fc="#FFF", lw=1.5)
    end_inner = patches.Circle((5, 1.2), 0.15, ec="#000", fc="#000")
    ax.add_patch(end_outer)
    ax.add_patch(end_inner)

    path = os.path.join(out_dir, "diagram_activity.png")
    plt.tight_layout()
    plt.savefig(path, bbox_inches='tight')
    plt.close()
    print("[OK] Created:", path)

# 6. SEQUENCE DIAGRAM (Gambar 3.4)
def generate_sequence():
    fig, ax = plt.subplots(figsize=(9, 6), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 7)
    ax.axis('off')

    lifelines = [
        ("Pengguna", 1.5),
        ("UI (route-planner.js)", 4.0),
        ("Router (router.js)", 6.5),
        ("Map Engine (map-init.js)", 9.0)
    ]

    for name, x in lifelines:
        ax.add_patch(patches.Rectangle((x - 1.1, 6.2), 2.2, 0.6, ec="#0F172A", fc="#E2E8F0", lw=1.5))
        ax.text(x, 6.5, name, ha='center', va='center', fontsize=8.5, fontweight='bold')
        ax.plot([x, x], [0.8, 6.2], ls="--", color="#94A3B8", lw=1.2)

    msgs = [
        (1.5, 4.0, 5.5, "1. Pilih Start (N_LOBI) & End (N_POLI_MATA)"),
        (4.0, 6.5, 4.7, "2. findShortestRouteDetailed(startNode, endNode)"),
        (6.5, 6.5, 3.9, "3. Eksekusi Dijkstra & Hitung Euclidean Distance"),
        (6.5, 4.0, 3.1, "4. Return {routeCoords, steps, meters, timeText}"),
        (4.0, 9.0, 2.3, "5. drawNavigationRoute() / Render Polyline Line"),
        (9.0, 1.5, 1.5, "6. Tampilkan Garis Rute & Card Panduan Turn-by-Turn")
    ]

    for x1, x2, y, label in msgs:
        if x1 == x2:
            ax.annotate('', xy=(x1, y - 0.3), xytext=(x1, y),
                        arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.3, connectionstyle="arc3,rad=-0.4"))
            ax.text(x1 + 0.2, y - 0.15, label, fontsize=7.5, color="#1E3A8A")
        else:
            color = "#059669" if x1 > x2 else "#2563EB"
            ax.annotate('', xy=(x2, y), xytext=(x1, y), arrowprops=dict(arrowstyle="->", color=color, lw=1.4))
            ax.text((x1 + x2) / 2, y + 0.12, label, ha='center', fontsize=7.5, color="#0F172A", fontweight='bold')

    path = os.path.join(out_dir, "diagram_sequence.png")
    plt.tight_layout()
    plt.savefig(path, bbox_inches='tight')
    plt.close()
    print("[OK] Created:", path)

# 7. DESAIN GRAF DIJKSTRA (Gambar 3.5)
def generate_graf_dijkstra():
    fig, ax = plt.subplots(figsize=(9, 6), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 7)
    ax.axis('off')

    ax.text(5, 6.6, "Representasi Simpul Graf Koridor & Transisi Tangga Multi-Lantai", ha='center', fontsize=11, fontweight='bold', color="#0F172A")

    f1_box = patches.Rectangle((0.5, 0.8), 4.2, 5.3, ec="#2563EB", fc="#EFF6FF", lw=1.5, ls="--")
    ax.add_patch(f1_box)
    ax.text(2.6, 5.8, "LANTAI 1", ha='center', fontsize=10, fontweight='bold', color="#1E3A8A")

    f2_box = patches.Rectangle((5.3, 0.8), 4.2, 5.3, ec="#7C3AED", fc="#F5F3FF", lw=1.5, ls="--")
    ax.add_patch(f2_box)
    ax.text(7.4, 5.8, "LANTAI 2", ha='center', fontsize=10, fontweight='bold', color="#5B21B6")

    nodes_f1 = {
        "N_LOBI": (1.2, 1.5),
        "N_KASIR": (1.2, 3.5),
        "N_POLI_MATA": (3.8, 4.8),
        "N_TANGGA_LT1_1": (3.8, 2.0)
    }

    nodes_f2 = {
        "N_TANGGA_LT2_1": (6.0, 2.0),
        "N_LT2_CORRIDOR": (8.2, 3.5),
        "N_PKRS_LT2": (8.2, 5.0)
    }

    for nid, (nx, ny) in nodes_f1.items():
        color = "#DC2626" if "LOBI" in nid else ("#2563EB" if "TANGGA" in nid else "#059669")
        ax.add_patch(patches.Circle((nx, ny), 0.25, ec=color, fc="#FFF", lw=2))
        ax.text(nx, ny, nid.replace("N_", ""), ha='center', va='center', fontsize=6.5, fontweight='bold', color=color)

    for nid, (nx, ny) in nodes_f2.items():
        color = "#2563EB" if "TANGGA" in nid else "#7C3AED"
        ax.add_patch(patches.Circle((nx, ny), 0.25, ec=color, fc="#FFF", lw=2))
        ax.text(nx, ny, nid.replace("N_", ""), ha='center', va='center', fontsize=6.5, fontweight='bold', color=color)

    ax.plot([1.2, 1.2], [1.75, 3.25], color="#2563EB", lw=2)
    ax.plot([1.2, 3.8], [3.5, 4.8], color="#2563EB", lw=2)
    ax.plot([1.2, 3.8], [1.5, 2.0], color="#2563EB", lw=2)

    ax.plot([6.0, 8.2], [2.0, 3.5], color="#7C3AED", lw=2)
    ax.plot([8.2, 8.2], [3.75, 4.75], color="#7C3AED", lw=2)

    ax.annotate('Transisi Tangga (Lt 1 ↔ Lt 2)', xy=(5.75, 2.0), xytext=(4.05, 2.0),
                arrowprops=dict(arrowstyle="<->", color="#DC2626", lw=2.5, ls=":"),
                fontsize=8.5, fontweight='bold', color="#DC2626", ha='center', va='bottom')

    path = os.path.join(out_dir, "diagram_graf_dijkstra.png")
    plt.tight_layout()
    plt.savefig(path, bbox_inches='tight')
    plt.close()
    print("[OK] Created:", path)

# 8. FLOWGRAPH WHITEBOX TESTING (Gambar 4.7)
def generate_flowgraph():
    fig, ax = plt.subplots(figsize=(8, 8), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis('off')

    ax.text(5, 9.5, "Flowgraph Pengujian WhiteBox Fungsi Dijkstra (runDijkstraCore)", ha='center', fontsize=10, fontweight='bold')

    nodes = [
        (1, "Start (1)", 5, 8.5),
        (2, "Validasi Input (2)", 5, 7.3),
        (3, "Graf Kosong? (3)", 2.5, 6.0),
        (4, "Init Distance Array (4)", 7.5, 6.0),
        (5, "Queue Minimum (5)", 7.5, 4.8),
        (6, "Tetangga < Min? (6)", 7.5, 3.6),
        (7, "Update Dist & Parent (7)", 9.0, 2.4),
        (8, "Multi-Floor Stair? (8)", 6.0, 2.4),
        (9, "Reconstruct Path (9)", 6.0, 1.2),
        (10, "Return Rute (10)", 5.0, 0.3)
    ]

    for n_id, label, x, y in nodes:
        ax.add_patch(patches.Circle((x, y), 0.35, ec="#2563EB", fc="#EFF6FF", lw=1.5))
        ax.text(x, y, str(n_id), ha='center', va='center', fontsize=9, fontweight='bold', color="#1E3A8A")
        ax.text(x + 0.55, y, label.split(" (")[0], ha='left', va='center', fontsize=8)

    # Edges (11 edges total)
    edges = [
        ((5, 8.15), (5, 7.65)),
        ((5, 6.95), (2.5, 6.35)),
        ((5, 6.95), (7.5, 6.35)),
        ((2.5, 5.65), (5, 0.65)),
        ((7.5, 5.65), (7.5, 5.15)),
        ((7.5, 4.45), (7.5, 3.95)),
        ((7.5, 3.25), (9.0, 2.75)),
        ((7.5, 3.25), (6.0, 2.75)),
        ((9.0, 2.05), (7.5, 4.45)), # Loop back
        ((6.0, 2.05), (6.0, 1.55)),
        ((6.0, 0.85), (5.0, 0.65))
    ]

    for p1, p2 in edges:
        ax.annotate('', xy=p2, xytext=p1, arrowprops=dict(arrowstyle="->", color="#0F172A", lw=1.2))

    path = os.path.join(out_dir, "ui_flowgraph_whitebox.png")
    plt.tight_layout()
    plt.savefig(path, bbox_inches='tight')
    plt.close()
    print("[OK] Created:", path)

if __name__ == "__main__":
    generate_kerangka_pemikiran()
    generate_struktur_organisasi()
    generate_diagram_konteks()
    generate_usecase()
    generate_activity()
    generate_sequence()
    generate_graf_dijkstra()
    generate_flowgraph()
    print("\nSELURUH GAMBAR BERHASIL DIGENERATE!")
