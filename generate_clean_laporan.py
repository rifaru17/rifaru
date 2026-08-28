# -*- coding: utf-8 -*-
"""
Generator Laporan PKL Standar Baku STMIK Banjarbaru (DIAGRAM TERPECAH LENGKAP & DAFTAR GAMBAR RESMI)
Perbaikan:
1. Menambahkan Halaman DAFTAR GAMBAR resmi di halaman romawi (setelah Daftar Tabel) dengan XML Right Tab Stop Dot Leader.
2. Memecah diagram UML Bab 3 menjadi diagram individual per-aktor/skenario:
   - Gambar 3.2 Use Case Diagram Pengunjung / Pasien
   - Gambar 3.3 Use Case Diagram Administrator IT
   - Gambar 3.4 Sequence Diagram Pencarian Autocomplete Ruangan
   - Gambar 3.5 Sequence Diagram Kalkulasi Rute Dijkstra
   - Gambar 3.6 Sequence Diagram Deteksi Titik Awal via QR Code
   - Gambar 3.7 Activity Diagram Navigasi Rute Ruangan
   - Gambar 3.8 Activity Diagram Pemindaian QR Code Fisik
   - Gambar 3.9 Activity Diagram Peralihan Peta Lantai 1 & Lantai 2
   - Gambar 3.10 Pemodelan Graf Koridor dan Transisi Tangga Multi-Lantai
   - Gambar 3.11 Desain Arsitektural Modular System NAV-RS
3. Menyisipkan Flowgraph Pengujian WhiteBox Testing pada Bab 4 (Gambar 4.7).
"""

import os
import re
import docx
from docx import Document
from docx.shared import Pt, Inches, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import parse_xml

def set_cell_border(cell):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = parse_xml(
        r'<w:tcBorders xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        r'<w:top w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/>'
        r'<w:left w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/>'
        r'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/>'
        r'<w:right w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/>'
        r'</w:tcBorders>'
    )
    tcPr.append(tcBorders)

def set_cell_shading(cell, color_hex):
    shading = parse_xml(f'<w:shd xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" w:fill="{color_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shading)

def set_cell_margins(cell, top=100, bottom=100, left=140, right=140):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(
        f'<w:tcMar xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)

def parse_runs(paragraph, text_string, default_size=12, default_bold=False):
    raw = text_string.replace('`', '').replace('$', '').replace('**', '').replace('*', '')
    tokens = re.split(r'(\[i\].*?\[/i\]|\[b\].*?\[/b\])', raw)
    for token in tokens:
        if not token:
            continue
        if token.startswith('[i]') and token.endswith('[/i]'):
            r = paragraph.add_run(token[3:-4])
            r.italic = True
            r.bold = default_bold
            r.font.name = 'Times New Roman'
            r.font.size = Pt(default_size)
        elif token.startswith('[b]') and token.endswith('[/b]'):
            r = paragraph.add_run(token[3:-4])
            r.italic = False
            r.bold = True
            r.font.name = 'Times New Roman'
            r.font.size = Pt(default_size)
        else:
            r = paragraph.add_run(token)
            r.italic = False
            r.bold = default_bold
            r.font.name = 'Times New Roman'
            r.font.size = Pt(default_size)

def generate_split_laporan():
    doc = Document()

    for section in doc.sections:
        section.page_width = Cm(21.0)
        section.page_height = Cm(29.7)
        section.top_margin = Cm(4.0)
        section.left_margin = Cm(4.0)
        section.bottom_margin = Cm(3.0)
        section.right_margin = Cm(3.0)

    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Times New Roman'
    normal_style.font.size = Pt(12)
    normal_style.paragraph_format.line_spacing = 1.5

    def add_body_p(text):
        lines = [l.strip() for l in text.split('\n') if l.strip()]
        for line in lines:
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.first_line_indent = Cm(1.0)
            p.paragraph_format.line_spacing = 1.5
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(6)
            parse_runs(p, line, default_size=12)

    def add_sublabel_left(text):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.first_line_indent = Cm(0)
        p.paragraph_format.line_spacing = 1.5
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(3)
        parse_runs(p, text, default_size=12, default_bold=True)

    def add_list_item(num_str, text):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.left_indent = Cm(1.0)
        p.paragraph_format.first_line_indent = Cm(-0.6)
        p.paragraph_format.line_spacing = 1.5
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(3)
        
        r_num = p.add_run(num_str + " ")
        r_num.font.name = 'Times New Roman'
        r_num.font.size = Pt(12)
        r_num.bold = False
        parse_runs(p, text, default_size=12)

    def add_sistematika_block(bab_title, description):
        p_title = doc.add_paragraph()
        p_title.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_title.paragraph_format.first_line_indent = Cm(0)
        p_title.paragraph_format.space_before = Pt(8)
        p_title.paragraph_format.space_after = Pt(2)
        p_title.paragraph_format.line_spacing = 1.5
        r = p_title.add_run(bab_title)
        r.bold = True
        r.font.name = 'Times New Roman'
        r.font.size = Pt(12)

        p_desc = doc.add_paragraph()
        p_desc.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p_desc.paragraph_format.first_line_indent = Cm(1.0)
        p_desc.paragraph_format.line_spacing = 1.5
        p_desc.paragraph_format.space_before = Pt(0)
        p_desc.paragraph_format.space_after = Pt(6)
        parse_runs(p_desc, description, default_size=12)

    def add_chapter_heading(bab_no, bab_name):
        doc.add_page_break()
        p1 = doc.add_paragraph()
        p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p1.paragraph_format.space_before = Pt(12)
        p1.paragraph_format.space_after = Pt(2)
        r1 = p1.add_run(bab_no)
        r1.bold = True
        r1.font.name = 'Times New Roman'
        r1.font.size = Pt(14)

        p2 = doc.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p2.paragraph_format.space_before = Pt(0)
        p2.paragraph_format.space_after = Pt(18)
        r2 = p2.add_run(bab_name)
        r2.bold = True
        r2.font.name = 'Times New Roman'
        r2.font.size = Pt(14)

    def add_subheading_2(num, title):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.first_line_indent = Cm(0)
        p.paragraph_format.space_before = Pt(14)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.5
        r = p.add_run(f"{num} {title}")
        r.bold = True
        r.font.name = 'Times New Roman'
        r.font.size = Pt(12)

    def add_subheading_3(num, title):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.first_line_indent = Cm(0)
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.5
        r = p.add_run(f"{num} {title}")
        r.bold = True
        r.font.name = 'Times New Roman'
        r.font.size = Pt(12)

    def add_diagram_picture(img_filename, caption_text, width_cm=13.0):
        img_path = os.path.join(r"c:\magang\assets\diagrams", img_filename)
        if os.path.exists(img_path):
            p_img = doc.add_paragraph()
            p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_img.paragraph_format.space_before = Pt(10)
            p_img.paragraph_format.space_after = Pt(4)
            run = p_img.add_run()
            run.add_picture(img_path, width=Cm(width_cm))

            p_cap = doc.add_paragraph()
            p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_cap.paragraph_format.space_before = Pt(2)
            p_cap.paragraph_format.space_after = Pt(12)
            r_cap = p_cap.add_run(caption_text)
            r_cap.font.name = 'Times New Roman'
            r_cap.font.size = Pt(10.5)
            r_cap.bold = True

    def add_custom_table(headers, rows_data, col_widths=None, caption=""):
        if caption:
            cp = doc.add_paragraph()
            cp.alignment = WD_ALIGN_PARAGRAPH.LEFT
            cp.paragraph_format.space_before = Pt(10)
            cp.paragraph_format.space_after = Pt(4)
            r_cp = cp.add_run(caption)
            r_cp.bold = True
            r_cp.font.name = 'Times New Roman'
            r_cp.font.size = Pt(11)

        table = doc.add_table(rows=len(rows_data) + 1, cols=len(headers))
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.autofit = False

        if col_widths is None:
            w_each = 14.0 / len(headers)
            col_widths = [w_each] * len(headers)

        dxa_widths = [int(w * 567) for w in col_widths]
        total_dxa = sum(dxa_widths)

        tblPr = table._tbl.tblPr
        tblW = parse_xml(f'<w:tblW xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" w:w="{total_dxa}" w:type="dxa"/>')
        tblPr.append(tblW)

        hdr_row = table.rows[0]
        hdr_trPr = hdr_row._tr.get_or_add_trPr()
        hdr_trPr.append(parse_xml(r'<w:tblHeader xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>'))
        hdr_trPr.append(parse_xml(r'<w:cantSplit xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>'))

        for idx, h_text in enumerate(headers):
            cell = hdr_row.cells[idx]
            cell.width = Cm(col_widths[idx])
            cell._tc.get_or_add_tcPr().append(parse_xml(f'<w:tcW xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" w:w="{dxa_widths[idx]}" w:type="dxa"/>'))
            set_cell_shading(cell, "E2E8F0")
            set_cell_border(cell)
            set_cell_margins(cell, top=100, bottom=100, left=120, right=120)

            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.15
            r = p.add_run(h_text)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(10)
            r.bold = True

        for r_idx, r_data in enumerate(rows_data):
            row = table.rows[r_idx + 1]
            trPr = row._tr.get_or_add_trPr()
            trPr.append(parse_xml(r'<w:cantSplit xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>'))

            for c_idx, val in enumerate(r_data):
                cell = row.cells[c_idx]
                cell.width = Cm(col_widths[c_idx])
                cell._tc.get_or_add_tcPr().append(parse_xml(f'<w:tcW xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" w:w="{dxa_widths[c_idx]}" w:type="dxa"/>'))
                set_cell_border(cell)
                set_cell_margins(cell, top=80, bottom=80, left=120, right=120)

                p = cell.paragraphs[0]
                val_str = str(val).strip()
                if len(val_str) <= 6 or c_idx == 0:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                else:
                    p.alignment = WD_ALIGN_PARAGRAPH.LEFT

                p.paragraph_format.space_before = Pt(2)
                p.paragraph_format.space_after = Pt(2)
                p.paragraph_format.line_spacing = 1.15
                parse_runs(p, val_str, default_size=9.5)

        p_sp = doc.add_paragraph()
        p_sp.paragraph_format.space_after = Pt(6)
        return table

    def add_toc_line(title_text, page_num_str, level=1):
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = 1.15
        p.paragraph_format.space_before = Pt(3 if level == 1 else 1)
        p.paragraph_format.space_after = Pt(2 if level == 1 else 1)

        if level == 1:
            p.paragraph_format.left_indent = Cm(0)
        elif level == 2:
            p.paragraph_format.left_indent = Cm(0.5)
        elif level == 3:
            p.paragraph_format.left_indent = Cm(1.0)

        pPr = p._p.get_or_add_pPr()
        tabs_xml = parse_xml(
            r'<w:tabs xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
            r'<w:tab w:val="right" w:leader="dot" w:pos="7938"/>'
            r'</w:tabs>'
        )
        pPr.append(tabs_xml)

        r_title = p.add_run(title_text)
        r_title.font.name = 'Times New Roman'
        r_title.font.size = Pt(11)
        if level == 1 or title_text.startswith("HALAMAN") or title_text.startswith("PERSETUJUAN") or title_text.startswith("PENGESAHAN") or title_text.startswith("KATA") or title_text.startswith("DAFTAR") or title_text.startswith("BAB") or title_text.startswith("Gambar"):
            r_title.bold = (level == 1)

        r_tab = p.add_run("\t")
        r_tab.font.name = 'Times New Roman'

        r_page = p.add_run(str(page_num_str))
        r_page.font.name = 'Times New Roman'
        r_page.font.size = Pt(11)
        if level == 1 or title_text.startswith("BAB"):
            r_page.bold = True

    # =========================================================================
    # 1. HALAMAN JUDUL (COVER)
    # =========================================================================
    p1 = doc.add_paragraph()
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p1.paragraph_format.space_after = Pt(12)
    p1.paragraph_format.line_spacing = 1.15
    r = p1.add_run("LAPORAN HASIL\nPRAKTEK KERJA LAPANGAN")
    r.bold = True
    r.font.size = Pt(14)

    p2 = doc.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.paragraph_format.space_after = Pt(28)
    p2.paragraph_format.line_spacing = 1.15
    r = p2.add_run("Diajukan Untuk Melengkapi Salah Satu Syarat\nDalam Menyelesaikan Pendidikan Strata-1")
    r.italic = True
    r.font.size = Pt(11)

    p_logo = doc.add_paragraph()
    p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_logo.paragraph_format.space_after = Pt(28)
    r = p_logo.add_run("[ LOGO STMIK BANJARBARU ]")
    r.bold = True
    r.font.size = Pt(11)

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_after = Pt(36)
    p_title.paragraph_format.line_spacing = 1.3
    r = p_title.add_run("IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB\nUNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG\nMENGGUNAKAN LEAFLET.JS")
    r.bold = True
    r.font.size = Pt(13)

    p_auth = doc.add_paragraph()
    p_auth.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_auth.paragraph_format.space_after = Pt(48)
    p_auth.paragraph_format.line_spacing = 1.3
    r = p_auth.add_run("OLEH:\nMuhammad Irfan Rifai\t\tNIM. 310123023786\nMuhammad Arif Nurrahman\t\tNIM. 310123023755")
    r.bold = True
    r.font.size = Pt(11)

    p_inst = doc.add_paragraph()
    p_inst.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_inst.paragraph_format.space_after = Pt(0)
    p_inst.paragraph_format.line_spacing = 1.15
    r = p_inst.add_run("PROGRAM STUDI TEKNIK INFORMATIKA\nSEKOLAH TINGGI MANAJEMEN INFORMATIKA DAN KOMPUTER\n(STMIK) BANJARBARU\nBANJARBARU\n2026")
    r.bold = True
    r.font.size = Pt(12)

    # =========================================================================
    # 2. LEMBAR PERSETUJUAN
    # =========================================================================
    doc.add_page_break()
    p_ps1 = doc.add_paragraph()
    p_ps1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_ps1.paragraph_format.space_after = Pt(18)
    p_ps1.paragraph_format.line_spacing = 1.15
    r = p_ps1.add_run("PROGRAM STUDI TEKNIK INFORMATIKA\nSEKOLAH TINGGI MANAJEMEN INFORMATIKA DAN KOMPUTER\n(STMIK) BANJARBARU\n\nPERSETUJUAN LAPORAN PRAKTEK KERJA LAPANGAN")
    r.bold = True

    add_body_p("Sesuai dengan bimbingan dan pemeriksaan yang secukupnya, maka kami menyatakan menerima dan menyetujui Laporan Praktek Kerja Lapangan ini untuk dipresentasikan di hadapan tim penguji laporan PKL yang berjudul:")

    p_ps_t = doc.add_paragraph()
    p_ps_t.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_ps_t.paragraph_format.space_before = Pt(6)
    p_ps_t.paragraph_format.space_after = Pt(18)
    p_ps_t.paragraph_format.line_spacing = 1.3
    r = p_ps_t.add_run("IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB\nUNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG\nMENGGUNAKAN LEAFLET.JS")
    r.bold = True

    p_ps_s = doc.add_paragraph()
    p_ps_s.paragraph_format.space_after = Pt(6)
    p_ps_s.add_run("Yang disusun oleh:")

    add_custom_table(["NO", "NAMA", "NIM"], [
        ["1", "Muhammad Irfan Rifai", "310123023786"],
        ["2", "Muhammad Arif Nurrahman", "310123023755"]
    ], [1.2, 7.8, 5.0])

    p_ps_ttd = doc.add_paragraph()
    p_ps_ttd.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_ps_ttd.paragraph_format.space_before = Pt(18)
    p_ps_ttd.paragraph_format.line_spacing = 1.15
    r = p_ps_ttd.add_run("Banjarbaru, 22 Desember 2025\nPembimbing,\n\n\n\n\n")
    r_nama = p_ps_ttd.add_run("M. Arsyad, M.Kom")
    r_nama.bold = True
    p_ps_ttd.add_run("\nNIK. 1001.080")

    # =========================================================================
    # 3. LEMBAR PENGESAHAN
    # =========================================================================
    doc.add_page_break()
    p_pg1 = doc.add_paragraph()
    p_pg1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_pg1.paragraph_format.space_after = Pt(18)
    p_pg1.paragraph_format.line_spacing = 1.15
    r = p_pg1.add_run("PROGRAM STUDI TEKNIK INFORMATIKA\nSEKOLAH TINGGI MANAJEMEN INFORMATIKA DAN KOMPUTER\n(STMIK) BANJARBARU\n\nPENGESAHAN LAPORAN PRAKTEK KERJA LAPANGAN")
    r.bold = True

    p_pg2 = doc.add_paragraph()
    p_pg2.paragraph_format.space_after = Pt(4)
    p_pg2.add_run("Laporan PKL dengan Judul :")

    p_pg_t = doc.add_paragraph()
    p_pg_t.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_pg_t.paragraph_format.space_after = Pt(12)
    p_pg_t.paragraph_format.line_spacing = 1.3
    r = p_pg_t.add_run("IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB\nUNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG\nMENGGUNAKAN LEAFLET.JS")
    r.bold = True

    p_pg3 = doc.add_paragraph()
    p_pg3.paragraph_format.space_after = Pt(6)
    p_pg3.add_run("Oleh:\nMuhammad Irfan Rifai\t\tNIM. 310123023786\nMuhammad Arif Nurrahman\t\tNIM. 310123023755\n\nLaporan PKL ini telah dipresentasikan di hadapan tim penguji pada tanggal 27 Januari tahun 2026 dan dinyatakan LULUS.")

    p_pg_kom = doc.add_paragraph()
    p_pg_kom.paragraph_format.space_before = Pt(8)
    p_pg_kom.paragraph_format.space_after = Pt(4)
    r = p_pg_kom.add_run("SUSUNAN TIM PENGUJI")
    r.bold = True

    add_custom_table(["NO", "KOMITE SEMINAR", "STATUS", "TANDA TANGAN"], [
        ["1", "M. Arsyad, M.Kom", "Ketua", ""],
        ["2", "Fadilah, M.Kom", "Sekretaris", ""],
        ["3", "M. Ruslan, M.Kom", "Anggota", ""]
    ], [1.0, 5.5, 3.5, 4.0])

    p_pg_ttd = doc.add_paragraph()
    p_pg_ttd.paragraph_format.space_before = Pt(14)
    p_pg_ttd.paragraph_format.line_spacing = 1.15
    parse_runs(p_pg_ttd, "Banjarbaru, 27 Januari 2026\n\n"
                         "Mengetahui :\t\t\t\t\tMengesahkan,\n"
                         "Ketua Program Studi\t\t\t\tKetua STMIK Banjarbaru\n"
                         "Teknik Informatika\n\n\n\n"
                         "[b]Andita Suci Pratiwi, S.Kom, SE, M.Sc[/b]\t\t[b]Ir. Yulia Yudihartanti, M.Kom[/b]\n"
                         "NIK. 1002.126\t\t\t\t\tNIP. 19690401 200501 2001", default_size=11)

    # =========================================================================
    # 4. KATA PENGANTAR
    # =========================================================================
    doc.add_page_break()
    p_kp = doc.add_paragraph()
    p_kp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_kp.paragraph_format.space_after = Pt(18)
    r = p_kp.add_run("KATA PENGANTAR")
    r.bold = True
    r.font.size = Pt(14)

    add_body_p("Puji dan syukur penulis panjatkan kehadirat Tuhan Yang Maha Esa atas segala limpahan rahmat, petunjuk, dan karunia-Nya, sehingga penulis dapat menyelesaikan kegiatan Praktik Kerja Lapangan (PKL) di RSUD H. Badaruddin Kasim Tabalong serta menyusun laporan ini dengan judul [b]\"IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB UNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG MENGGUNAKAN LEAFLET.JS\"[/b]. Laporan ini disusun guna memenuhi salah satu persyaratan akademik untuk menyelesaikan pendidikan Strata-1 pada Program Studi Teknik Informatika di STMIK Banjarbaru.")

    add_body_p("Penulis menyadari bahwa keberhasilan pelaksanaan PKL dan penyusunan laporan ini tidak lepas dari bantuan, bimbingan, serta motivasi dari berbagai pihak. Oleh karena itu, pada kesempatan ini penulis menyampaikan ucapan terima kasih yang tulus kepada:")

    add_list_item("1.", "Bapak [b]M. Arsyad, M.Kom[/b] selaku Dosen Pembimbing yang telah memberikan arahan, saran, serta waktu dalam membimbing penulisan laporan ini.")
    add_list_item("2.", "Ibu [b]Andita Suci Pratiwi, S.Kom., SE, M.Sc[/b] selaku Ketua Program Studi Teknik Informatika STMIK Banjarbaru.")
    add_list_item("3.", "Ibu [b]Ir. Yulia Yudihartanti, M.Kom[/b] selaku Ketua STMIK Banjarbaru.")
    add_list_item("4.", "Direktur dan jajaran Manajemen RSUD H. Badaruddin Kasim Tabalong yang telah memberikan izin dan fasilitas selama pelaksanaan kegiatan magang.")
    add_list_item("5.", "Pembimbing Lapangan serta seluruh pegawai di Instalasi Teknologi Informasi dan staf RSUD H. Badaruddin Kasim Tabalong atas kerja sama dan bantuannya.")
    add_list_item("6.", "Orang tua dan seluruh keluarga tercinta atas doa, kasih sayang, dan dukungan moral yang tiada henti.")
    add_list_item("7.", "Rekan-rekan mahasiswa STMIK Banjarbaru yang telah memberikan kebersamaan dan semangat selama perkuliahan.")

    add_body_p("Penulis menyadari bahwa laporan ini masih memiliki kekurangan akibat keterbatasan wawasan dan pengalaman. Oleh sebab itu, kritik dan saran yang konstruktif sangat diharapkan demi penyempurnaan di masa mendatang. Akhir kata, semoga laporan ini dapat memberikan manfaat nyata bagi pembaca, institusi rumah sakit, serta pengembangan keilmuan teknologi informasi.")

    p_kp_e = doc.add_paragraph()
    p_kp_e.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_kp_e.paragraph_format.space_before = Pt(18)
    p_kp_e.add_run("Banjarbaru, 22 Desember 2025\n\n\nPenulis")

    # =========================================================================
    # 5. DAFTAR ISI
    # =========================================================================
    doc.add_page_break()
    p_di = doc.add_paragraph()
    p_di.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_di.paragraph_format.space_after = Pt(18)
    r = p_di.add_run("DAFTAR ISI")
    r.bold = True
    r.font.size = Pt(14)

    toc_data = [
        ("HALAMAN JUDUL", "i", 1),
        ("PERSETUJUAN LAPORAN PRAKTEK KERJA LAPANGAN", "ii", 1),
        ("PENGESAHAN LAPORAN PRAKTEK KERJA LAPANGAN", "iii", 1),
        ("KATA PENGANTAR", "iv", 1),
        ("DAFTAR ISI", "v", 1),
        ("DAFTAR TABEL", "viii", 1),
        ("DAFTAR GAMBAR", "ix", 1),
        ("DAFTAR LAMPIRAN", "xi", 1),
        
        ("BAB I PENDAHULUAN", "1", 1),
        ("1.1 Latar Belakang", "1", 2),
        ("1.2 Permasalahan Penelitian", "3", 2),
        ("1.2.1 Identifikasi Masalah", "3", 3),
        ("1.2.2 Ruang Lingkup Masalah", "3", 3),
        ("1.2.3 Rumusan Masalah", "4", 3),
        ("1.3 Tujuan dan Manfaat Penelitian", "4", 2),
        ("1.3.1 Tujuan Penelitian", "4", 3),
        ("1.3.2 Manfaat Penelitian", "4", 3),
        ("1.4 Sistematika Penulisan", "5", 2),
        
        ("BAB II LANDASAN TEORI DAN DESKRIPSI LOKASI PKL", "7", 1),
        ("2.1 Landasan Teori", "7", 2),
        ("2.1.1 Sistem Navigasi Ruangan (Indoor Navigation)", "7", 3),
        ("2.1.2 Peta Digital dan Geographic Information System (GIS)", "8", 3),
        ("2.1.3 Leaflet.js dan Koordinat Bidang Datar (L.CRS.Simple)", "9", 3),
        ("2.1.4 Teori Graf dan Algoritma Dijkstra", "11", 3),
        ("2.1.5 Quick Response (QR) Code dan Parameter Positioning", "13", 3),
        ("2.1.6 Unified Modelling Language (UML)", "14", 3),
        ("2.1.7 Arsitektur Web Statis dan Keamanan Klien", "16", 3),
        ("2.2 Kerangka Pemikiran", "18", 2),
        ("2.3 Deskripsi Lokasi PKL", "19", 2),
        ("2.3.1 Latar Belakang dan Sejarah RSUD H. Badaruddin Kasim", "19", 3),
        ("2.3.2 Visi, Misi, dan Tujuan Instansi", "20", 3),
        ("2.3.3 Waktu dan Tempat PKL", "21", 3),
        ("2.3.4 Struktur Organisasi Tempat PKL", "22", 3),
        ("2.3.5 Job Description Waktu PKL", "23", 3),
        
        ("BAB III METODE PENELITIAN", "25", 1),
        ("3.1 Analisis Kebutuhan Sistem", "25", 2),
        ("3.1.1 Metode Pemilihan Sampel", "25", 3),
        ("3.1.2 Metode Pengumpulan Data", "25", 3),
        ("3.1.3 Analisis Kebutuhan Fungsional dan Non-Fungsional", "27", 3),
        ("3.2 Perancangan Sistem", "29", 2),
        ("3.2.1 Diagram Konteks", "29", 3),
        ("3.2.2 Use Case Diagram", "30", 3),
        ("3.2.3 Sequence Diagram", "32", 3),
        ("3.2.4 Activity Diagram", "35", 3),
        ("3.2.5 Desain Struktur Data Graf dan Ruangan", "38", 3),
        ("3.2.6 Desain Arsitektural Sistem", "42", 3),
        ("3.2.7 Desain Antarmuka Pengguna (Interface Design)", "43", 3),
        ("3.3 Data dan Teknik Analisis Data", "47", 2),
        ("3.4 Jadwal Penelitian", "48", 2),
        
        ("BAB IV HASIL DAN PEMBAHASAN", "50", 1),
        ("4.1 Hasil Implementasi Aplikasi", "50", 2),
        ("4.1.1 Halaman Peta Utama dan Pemilihan Lantai", "50", 3),
        ("4.1.2 Fitur Pencarian dan Autocomplete Ruangan", "52", 3),
        ("4.1.3 Panel Route Planner dan Pencarian Rute Dijkstra", "54", 3),
        ("4.1.4 Panduan Navigasi Berkelanjutan (Turn-by-Turn Guidance)", "56", 3),
        ("4.1.5 Deteksi Titik Awal Otomatis Berbasis QR Code", "58", 3),
        ("4.1.6 Mode Gelap (Dark Mode) dan Informasi Rumah Sakit", "60", 3),
        ("4.2 Pengujian Sistem", "62", 2),
        ("4.2.1 WhiteBox Testing (Algoritma Dijkstra)", "62", 3),
        ("4.2.2 BlackBox Testing", "66", 3),
        ("4.2.3 Pengujian User Acceptance (UAT)", "72", 3),
        ("4.2.4 Hasil Keseluruhan Kuesioner", "78", 3),
        
        ("BAB V KESIMPULAN DAN SARAN", "80", 1),
        ("5.1 Kesimpulan", "80", 2),
        ("5.2 Saran", "81", 2),
        
        ("DAFTAR PUSTAKA", "82", 1),
        ("LAMPIRAN-LAMPIRAN", "85", 1)
    ]

    for item_title, item_page, item_level in toc_data:
        add_toc_line(item_title, item_page, level=item_level)

    # =========================================================================
    # 6. DAFTAR GAMBAR RESMI (HALAMAN ix)
    # =========================================================================
    doc.add_page_break()
    p_dg = doc.add_paragraph()
    p_dg.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_dg.paragraph_format.space_after = Pt(18)
    r = p_dg.add_run("DAFTAR GAMBAR")
    r.bold = True
    r.font.size = Pt(14)

    daftar_gambar_data = [
        ("Gambar 2.1 Kerangka Pemikiran Penelitian Navigasi Indoor", "18"),
        ("Gambar 2.2 Struktur Organisasi RSUD H. Badaruddin Kasim", "22"),
        ("Gambar 3.1 Diagram Konteks Sistem Navigasi RSUD HBK", "29"),
        ("Gambar 3.2 Use Case Diagram Pengunjung / Pasien", "30"),
        ("Gambar 3.3 Use Case Diagram Administrator IT", "31"),
        ("Gambar 3.4 Sequence Diagram Pencarian Autocomplete Ruangan", "32"),
        ("Gambar 3.5 Sequence Diagram Kalkulasi Rute Dijkstra", "33"),
        ("Gambar 3.6 Sequence Diagram Deteksi Titik Awal via QR Code", "34"),
        ("Gambar 3.7 Activity Diagram Navigasi Rute Ruangan", "35"),
        ("Gambar 3.8 Activity Diagram Pemindaian QR Code Fisik", "36"),
        ("Gambar 3.9 Activity Diagram Peralihan Peta Lantai 1 & Lantai 2", "37"),
        ("Gambar 3.10 Pemodelan Graf Koridor dan Transisi Tangga Multi-Lantai", "38"),
        ("Gambar 3.11 Desain Arsitektural Modular System NAV-RS", "42"),
        ("Gambar 4.1 Halaman Utama Peta 2D Interaktif dan Switch Floor", "50"),
        ("Gambar 4.2 Fitur Pencarian Autocomplete Ruangan", "52"),
        ("Gambar 4.3 Visualisasi Polyline Rute Dijkstra pada Peta", "54"),
        ("Gambar 4.4 Kartu Panduan Navigasi Turn-by-Turn Guidance", "56"),
        ("Gambar 4.5 Fitur Lock Posisi Awal Berbasis QR Code Lokasi", "58"),
        ("Gambar 4.6 Tampilan Aplikasi Antarmuka Mode Gelap (Dark Mode)", "60"),
        ("Gambar 4.7 Flowgraph Pengujian WhiteBox Testing Fungsi Dijkstra", "63")
    ]

    for g_title, g_page in daftar_gambar_data:
        add_toc_line(g_title, g_page, level=1)

    # =========================================================================
    # BAB I PENDAHULUAN
    # =========================================================================
    add_chapter_heading("BAB I", "PENDAHULUAN")

    add_subheading_2("1.1", "Latar Belakang")
    add_body_p("Rumah Sakit Umum Daerah (RSUD) H. Badaruddin Kasim Tabalong yang berlokasi di Jalan Trans Kalimantan, Desa Maburai, Kecamatan Murung Pudak, Kabupaten Tabalong, Kalimantan Selatan, merupakan pusat pelayanan kesehatan rujukan utama bagi masyarakat Kabupaten Tabalong dan wilayah sekitarnya. Sebagai fasilitas pelayanan kesehatan tingkat rujukan, RSUD H. Badaruddin Kasim memiliki kompleks gedung bertingkat yang luas (Lantai 1 dan Lantai 2) yang memuat berbagai unit poliklinik spesialis, instalasi gawat darurat, radiologi, laboratorium, farmasi, ruang perawatan rawat inap, serta kantor administrasi.")

    add_body_p("Dalam operasional sehari-hari, rumah sakit melayani mobilitas pasien rawat jalan, keluarga pengunjung, dan masyarakat umum dalam jumlah yang padat. Sebagian besar pengunjung, khususnya pasien baru, rujukan dari luar daerah, maupun pasien lanjut usia, kerap mengalami kendala disorientasi arah ([i]wayfinding problem[/i]). Luasnya area gedung dan banyaknya percabangan lorong koridor antarpelayanan seringkali membuat pengunjung tersesat, kebingungan, atau salah memasuki ruangan. Kondisi ini tidak hanya menghambat pasien dalam memperoleh penanganan medis secara tepat waktu, tetapi juga menyebabkan penumpukan antrean di titik-titik tertentu serta menyita waktu tenaga medis dan petugas keamanan yang berulang kali harus memberikan petunjuk arah secara manual.")

    add_body_p("Selama ini, sarana penunjuk arah yang tersedia di RSUD H. Badaruddin Kasim masih bergantung pada papan nama gantung statis ([i]signage[/i]) dan denah gambar arsitektur yang dipasang pada dinding tertentu. Media petunjuk fisik tersebut memiliki sejumlah keterbatasan, antara lain tidak interaktif, tidak mampu menyajikan rute dinamis langkah demi langkah dari posisi pengunjung saat ini menuju lokasi tujuan, serta sulit dipahami secara cepat oleh masyarakat awam.")

    add_body_p("Seiring dengan kemajuan teknologi web dan tingginya kepemilikan telepon pintar ([i]smartphone[/i]) pada masyarakat, pemanfaatan sistem informasi geografis dalam ruangan ([i]indoor mapping[/i]) menjadi solusi tepat guna. Pustaka pemrograman [i]Leaflet.js[/i] merupakan teknologi berbasis web yang sangat ringan dan efisien untuk menyajikan peta digital interaktif. Melalui sistem koordinat bidang datar ([i]Coordinate Reference System[/i] `L.CRS.Simple`), denah lantai rumah sakit dapat divisualisasikan dalam skala piksel yang presisi tanpa memerlukan sinyal satelit GPS luar ruangan yang umumnya tidak mampu menembus dinding gedung.")

    add_body_p("Untuk memberikan penunjuk arah yang akurat, sistem navigasi memerlukan algoritma pencarian lintasan terpendek. Algoritma Dijkstra terbukti andal dalam menemukan rute tercepat pada representasi graf koridor dengan memperhitungkan jarak Euclidean antarsimpul belokan ([i]nodes[/i]) dan lorong ([i]edges[/i]), termasuk transisi vertikal antar lantai melalui simpul tangga. Ditambah dengan integrasi kode respon cepat ([i]Quick Response Code / QR Code[/i]) yang ditempelkan pada dinding ruangan strategis (seperti Lobi Utama dan Ruang Pengaduan), pengunjung cukup memindai kode QR tersebut menggunakan kamera ponsel untuk langsung membuka aplikasi web dan mengunci posisi awal mereka secara otomatis tanpa perlu mengunduh aplikasi tambahan.")

    add_body_p("Berdasarkan uraian permasalahan tersebut, maka dilakukan penelitian dan perancangan aplikasi navigasi rumah sakit berbasis web dengan judul: [b]\"IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB UNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG MENGGUNAKAN LEAFLET.JS\"[/b].")

    add_subheading_2("1.2", "Permasalahan Penelitian")
    add_subheading_3("1.2.1", "Identifikasi Masalah")
    add_body_p("Berdasarkan observasi langsung selama pelaksanaan Praktik Kerja Lapangan di RSUD H. Badaruddin Kasim Tabalong, dapat diidentifikasikan beberapa permasalahan pokok sebagai berikut:")
    add_list_item("1.", "Pengunjung dan pasien sering mengalami kesulitan dalam menemukan lokasi poliklinik, instalasi penunjang medik, dan ruangan administrasi akibat luasnya denah gedung dua lantai.")
    add_list_item("2.", "Papan petunjuk arah konvensional yang ada bersifat statis dan belum mampu memberikan instruksi navigasi langsung dari titik pengguna berdiri.")
    add_list_item("3.", "Efisiensi kerja petugas informasi dan keamanan berkurang karena sering kali harus melayani pertanyaan penunjuk jalan yang berulang dari pengunjung.")
    add_list_item("4.", "Belum tersedianya sistem informasi peta digital interaktif berbasis web yang dapat diakses instan melalui pemindaian kode QR di area rumah sakit.")

    add_subheading_3("1.2.2", "Ruang Lingkup Masalah")
    add_body_p("Agar penelitian terfokus dan mencapai tujuan yang diharapkan, maka batasan masalah ditetapkan sebagai berikut:")
    add_list_item("1.", "Objek penelitian dibatasi pada denah gedung pelayanan utama RSUD H. Badaruddin Kasim Tabalong yang meliputi Lantai 1 dan Lantai 2.")
    add_list_item("2.", "Peta digital yang dikembangkan berformat 2D berbasis raster denah arsitektur menggunakan pustaka [i]Leaflet.js[/i] dengan sistem koordinat bidang datar ([i]L.CRS.Simple[/i]).")
    add_list_item("3.", "Algoritma penentuan rute terpendek menggunakan Algoritma Dijkstra berdasarkan bobot jarak Euclidean graf koridor lorong.")
    add_list_item("4.", "Sistem mendukung navigasi satu lantai maupun navigasi lintas lantai melalui simpul transisi tangga.")
    add_list_item("5.", "Penentuan posisi awal pengguna memanfaatkan pemindaian stiker QR Code fisik yang terhubung ke parameter URL web ([i]?from=lobi[/i] dan [i]?from=pengaduan[/i]).")
    add_list_item("6.", "Aplikasi dibangun berbasis web responsif ([i]client-side web application[/i]) yang dapat diakses melalui peramban pada perangkat bergerak maupun desktop.")

    add_subheading_3("1.2.3", "Rumusan Masalah")
    add_body_p("Berdasarkan latar belakang dan identifikasi masalah, rumusan masalah dalam penelitian ini adalah:")
    add_list_item("1.", "Bagaimana merancang dan mengimplementasikan peta digital interaktif 2D denah gedung RSUD H. Badaruddin Kasim Tabalong berbasis web menggunakan [i]Leaflet.js[/i]?")
    add_list_item("2.", "Bagaimana menerapkan Algoritma Dijkstra untuk menentukan rute navigasi terpendek antar ruangan baik pada satu lantai maupun antar lantai?")
    add_list_item("3.", "Bagaimana mengintegrasikan penentuan titik awal navigasi secara otomatis melalui pemindaian QR Code lokasi fisik?")

    add_subheading_2("1.3", "Tujuan dan Manfaat Penelitian")
    add_subheading_3("1.3.1", "Tujuan Penelitian")
    add_body_p("Tujuan dari penelitian Praktik Kerja Lapangan ini adalah:")
    add_list_item("1.", "Membangun sistem peta digital interaktif 2D berbasis web untuk visualisasi denah Lantai 1 dan Lantai 2 RSUD H. Badaruddin Kasim Tabalong secara responsif.")
    add_list_item("2.", "Menerapkan Algoritma Dijkstra dalam menghasilkan rute lintasan terpendek dan panduan arah belokan bertahap ([i]turn-by-turn guidance[/i]) menuju ruangan tujuan.")
    add_list_item("3.", "Menyediakan fitur penetapan posisi awal pengunjung secara praktis melalui pemindaian QR Code fisik pada area strategis rumah sakit.")

    add_subheading_3("1.3.2", "Manfaat Penelitian")
    add_body_p("Penelitian ini diharapkan dapat memberikan manfaat praktis dan teoritis sebagai berikut:")
    
    add_sublabel_left("a. Manfaat Praktis (Bagi Rumah Sakit dan Masyarakat):")
    add_list_item("1.", "Membantu pengunjung dan pasien menemukan ruangan pelayanan medis secara mandiri, cepat, dan akurat.")
    add_list_item("2.", "Meningkatkan efisiensi kerja staf dan tenaga medis rumah sakit karena berkurangnya interupsi pertanyaan arah jalan dari pengunjung.")
    add_list_item("3.", "Mendukung perwujudan rumah sakit berbasis digital ([i]Smart Hospital[/i]) dalam meningkatkan mutu pelayanan publik.")

    add_sublabel_left("b. Manfaat Teoritis (Bagi Akademik):")
    add_list_item("1.", "Memberikan kontribusi rujukan ilmiah mengenai penerapan [i]Indoor Geographic Information System[/i] menggunakan koordinat planar [i]Leaflet.js[/i].")
    add_list_item("2.", "Menjadi studi kasus penerapan Algoritma Dijkstra murni pada sisi klien ([i]Client-Side Routing[/i]) untuk graf koridor bertingkat.")

    add_subheading_2("1.4", "Sistematika Penulisan")
    add_body_p("Sistematika penulisan laporan Praktik Kerja Lapangan ini disusun dalam 5 (lima) bab sebagai berikut:")
    
    add_sistematika_block("BAB I PENDAHULUAN", 
                          "Bab ini memuat latar belakang masalah, identifikasi masalah, ruang lingkup masalah, rumusan masalah, tujuan dan manfaat penelitian, serta sistematika penulisan laporan.")
    add_sistematika_block("BAB II LANDASAN TEORI DAN DESKRIPSI LOKASI PKL", 
                          "Bab ini menguraikan teori pendukung seperti sistem navigasi indoor, Leaflet.js, CRS.Simple, Algoritma Dijkstra, QR Code, dan UML, bagan kerangka pemikiran, serta deskripsi umum RSUD H. Badaruddin Kasim Tabalong yang mencakup sejarah, visi misi, struktur organisasi, dan uraian tugas PKL.")
    add_sistematika_block("BAB III METODE PENELITIAN", 
                          "Bab ini memuat metode pengumpulan data, analisis kebutuhan fungsional dan non-fungsional, perancangan sistem menggunakan Diagram Konteks, Use Case, Sequence, Activity Diagram, perancangan graf koridor, arsitektur sistem, desain antarmuka, serta jadwal kegiatan penelitian.")
    add_sistematika_block("BAB IV HASIL DAN PEMBAHASAN", 
                          "Bab ini memaparkan hasil implementasi antarmuka web NAV-RS, ulasan seluruh fitur utama, serta hasil pengujian sistem melalui WhiteBox Testing, BlackBox Testing, dan pengujian User Acceptance Testing (UAT) menggunakan kuesioner Skala Likert.")
    add_sistematika_block("BAB V KESIMPULAN DAN SARAN", 
                          "Bab ini menyajikan kesimpulan menyeluruh yang menjawab rumusan masalah serta saran konstruktif untuk pengembangan sistem di masa mendatang.")

    # =========================================================================
    # BAB II LANDASAN TEORI DAN DESKRIPSI LOKASI PKL
    # =========================================================================
    add_chapter_heading("BAB II", "LANDASAN TEORI DAN DESKRIPSI LOKASI PKL")

    add_subheading_2("2.1", "Landasan Teori")
    add_subheading_3("2.1.1", "Sistem Navigasi Ruangan (Indoor Navigation)")
    add_body_p("Sistem navigasi ruangan ([i]Indoor Navigation System[/i]) adalah sistem informasi terkomputerisasi yang dirancang untuk memandu pengguna dalam menemukan jalur perpindahan di dalam kompleks bangunan bertingkat atau tertutup. Berbeda dengan sistem navigasi luar ruangan yang mengandalkan sinyal satelit GPS, navigasi di dalam ruangan menghadapi kendala fisik pelemahan sinyal ([i]signal attenuation[/i]) akibat terhalang oleh material beton dan atap gedung (Fallah et al., 2013). Oleh karena itu, navigasi dalam ruangan mengandalkan representasi digital denah lantai dengan titik-titik simpul rujukan tetap ([i]fixed landmarks[/i]) dan kode visual seperti QR Code.")

    add_subheading_3("2.1.2", "Peta Digital dan Geographic Information System (GIS)")
    add_body_p("Peta digital merupakan representasi grafis spasial dari suatu area fisik yang diolah dan disimpan dalam bentuk data digital sehingga dapat dimanipulasi, diperbesar, dan ditelusuri secara interaktif melalui perangkat lunak komputer (Prahasta, 2014). Pada fasilitas gedung rumah sakit, peta digital berfungsi untuk memetakan sebaran poliklinik, instalasi penunjang, koridor lorong, serta fasilitas umum secara informatif.")

    add_subheading_3("2.1.3", "Leaflet.js dan Koordinat Bidang Datar (L.CRS.Simple)")
    add_body_p("[i]Leaflet.js[/i] adalah pustaka JavaScript sumber terbuka ([i]open-source[/i]) yang dirancang khusus untuk membangun aplikasi visualisasi peta interaktif berbasis web yang responsif dan berkinerja tinggi (Agafonkin, 2023). Salah satu fitur utama [i]Leaflet.js[/i] adalah fleksibilitas [i]Coordinate Reference System[/i] (CRS). Untuk pemetaan gambar denah datar non-geografis, Leaflet menyediakan [i]L.CRS.Simple[/i], di mana sumbu koordinat [Y, X] dipetakan secara langsung ke dimensi piksel gambar denah (1 unit = 1 piksel) tanpa melalui proyeksi kelengkungan bola bumi. Hal ini memungkinkan visualisasi denah beresolusi tinggi dengan fungsi perbesaran ([i]zoom[/i]), pergeseran ([i]pan[/i]), dan penempatan penanda ([i]marker[/i]) secara presisi.")

    add_subheading_3("2.1.4", "Teori Graf dan Algoritma Dijkstra")
    add_body_p("Dalam struktur data komputer, graf G = (V, E) didefinisikan sebagai himpunan simpul V ([i]vertices/nodes[/i]) yang saling terhubung oleh himpunan ruas sisi E ([i]edges[/i]) (Munir, 2016). Pada pemodelan koridor rumah sakit, simpul (V) merepresentasikan pintu masuk ruangan, persimpangan lorong, atau simpul tangga, sedangkan ruas (E) merepresentasikan jalur lorong fisik yang dapat dilalui pejalan kaki dengan bobot jarak tertentu.")

    add_body_p("Algoritma Dijkstra yang dikembangkan oleh Edsger W. Dijkstra pada tahun 1959 merupakan algoritma pencarian jalur terpendek ([i]shortest path algorithm[/i]) pada graf berbobot non-negatif (Dijkstra, 1959). Algoritma ini bekerja secara bertahap memperbarui jarak estimasi minimum dari simpul keberangkatan awal menuju simpul tetangga melalui persamaan:")
    
    p_r1 = doc.add_paragraph()
    p_r1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_r1.paragraph_format.space_before = Pt(4)
    p_r1.paragraph_format.space_after = Pt(4)
    parse_runs(p_r1, "[b]dist[v] = min ( dist[v], dist[u] + cost(u, v) )[/b]", default_bold=True)

    add_body_p("Adapun nilai bobot jarak cost(u, v) antardua titik koordinat [Y1, X1] dan [Y2, X2] dihitung menggunakan rumus jarak Euclidean ([i]Euclidean Distance[/i]):")

    p_r2 = doc.add_paragraph()
    p_r2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_r2.paragraph_format.space_before = Pt(4)
    p_r2.paragraph_format.space_after = Pt(6)
    parse_runs(p_r2, "[b]Jarak Euclidean (d) = √ [ (X2 - X1)² + (Y2 - Y1)² ][/b]", default_bold=True)

    add_subheading_3("2.1.5", "Quick Response (QR) Code dan Parameter Positioning")
    add_body_p("Quick Response Code (QR Code) adalah simbol barcode dua dimensi yang memiliki kapasitas penyimpanan data besar dan keandalan pembacaan yang cepat oleh sensor kamera optik (ISO/IEC 18004, 2015). Dalam sistem NAV-RS, kode QR fisik ditempatkan pada titik strategis rumah sakit. Ketika pengunjung memindai kode QR, peramban akan membuka tautan web aplikasi yang memuat parameter penanda lokasi, misalnya [i]?from=lobi[/i] atau [i]?from=pengaduan[/i]. Sistem secara otomatis membaca parameter tersebut dan menetapkan posisi awal pengguna tanpa perlu konfigurasi manual.")

    add_subheading_3("2.1.6", "Unified Modelling Language (UML)")
    add_body_p("Unified Modelling Language (UML) adalah bahasa pemodelan grafis standar untuk merancang, menspesifikasikan, dan mendokumentasikan sistem perangkat lunak berorientasi objek (Fowler, 2003). Diagram UML yang digunakan dalam laporan ini meliputi Diagram Konteks, Use Case Diagram, Sequence Diagram, dan Activity Diagram.")

    add_subheading_2("2.2", "Kerangka Pemikiran")
    add_body_p("Kerangka pemikiran menggambarkan alur logis penyelesaian masalah dalam penelitian ini yang disajikan pada tabel dan diagram berikut:")

    add_diagram_picture("diagram_kerangka_pemikiran.png", "Gambar 2.1 Kerangka Pemikiran Penelitian Navigasi Indoor")

    add_custom_table(["TAHAPAN", "URAIAN AKTIVITAS & PENDEKATAN"], [
        ["1. Masalah", "Pasien dan pengunjung sering tersesat di gedung 2 lantai RSUD HBK; papan arah fisik statis; waktu petugas terpotong melayani pertanyaan arah."],
        ["2. Pendekatan", "Penerapan Indoor Web GIS berbasis Leaflet.js (L.CRS.Simple); Graf Koridor; Algoritma Jalur Terpendek Dijkstra; Integrasi QR Code Lokasi."],
        ["3. Pengembangan", "Digitasi denah arsitektur; perancangan simpul koridor dan simpul tangga; pengkodean JavaScript modular; pembuatan antarmuka Glassmorphism."],
        ["4. Penerapan", "Deployment pada server Vercel Edge; pemasangan HTTP Security Headers (Anti-Clickjacking, CSP, SRI); pencetakan QR Code fisik ruangan."],
        ["5. Evaluasi", "Pengujian WhiteBox Testing pada fungsi Dijkstra; pengujian fungsional BlackBox; evaluasi User Acceptance Testing (UAT) dengan Skala Likert."]
    ], [3.8, 10.2], "Tabel 2.1 Kerangka Pemikiran Penelitian")

    add_subheading_2("2.3", "Deskripsi Lokasi PKL")
    add_subheading_3("2.3.1", "Latar Belakang dan Sejarah RSUD H. Badaruddin Kasim")
    add_body_p("RSUD H. Badaruddin Kasim Tabalong merupakan rumah sakit milik Pemerintah Kabupaten Tabalong kelas C yang telah meraih akreditasi Paripurna dari Komisi Akreditasi Rumah Sakit (KARS). Rumah sakit ini menempati area baru di Jalan Trans Kalimantan, Desa Maburai, guna memperluas daya tampung pelayanan rawat jalan dan rawat inap bagi masyarakat Tabalong dan kawasan perbatasan Kalimantan Selatan.")

    add_subheading_3("2.3.2", "Visi, Misi, dan Tujuan Instansi")
    add_body_p("Visi RSUD H. Badaruddin Kasim adalah: [b]\"Menjadi Rumah Sakit Rujukan Pilihan Utama yang Unggul dan Terpercaya di Kalimantan Selatan\"[/b].")
    
    add_sublabel_left("Misi RSUD H. Badaruddin Kasim Tabalong:")
    add_list_item("1.", "Memberikan pelayanan kesehatan yang bermutu, profesional, dan berorientasi pada keselamatan pasien.")
    add_list_item("2.", "Mengembangkan sarana prasarana serta teknologi informasi rumah sakit yang terintegrasi.")
    add_list_item("3.", "Meningkatkan profesionalisme sumber daya manusia kesehatan secara berkesinambungan.")

    add_subheading_3("2.3.3", "Waktu dan Tempat PKL")
    add_body_p("Kegiatan Praktik Kerja Lapangan dilaksanakan selama 2 (dua) bulan terhitung mulai tanggal 7 Juli 2025 sampai dengan 8 September 2025 dengan rincian instansi:")

    add_custom_table(["DATA INSTANSI", "KETERANGAN"], [
        ["Nama Instansi", "RSUD H. Badaruddin Kasim Tabalong"],
        ["Alamat", "Jalan Trans Kalimantan No. 106, Desa Maburai, Murung Pudak, Kab. Tabalong, Kalsel 71571"],
        ["Unit Penempatan", "Instalasi Teknologi Informasi & Administrasi Rumah Sakit"],
        ["Jam Kerja", "Senin s.d. Jumat, Pukul 08.00 – 16.30 WITA"]
    ], [4.0, 10.0], "Tabel 2.2 Informasi Tempat dan Waktu PKL")

    add_subheading_3("2.3.4", "Struktur Organisasi Tempat PKL")
    add_body_p("Struktur organisasi RSUD H. Badaruddin Kasim dipimpin oleh Direktur Rumah Sakit yang membawahi Bagian Tata Usaha, Bidang Pelayanan Medis, Bidang Keperawatan, Bidang Penunjang Medis dan Non-Medis, serta Instalasi SIMRS / Teknologi Informasi yang disajikan pada Gambar 2.2 berikut:")

    add_diagram_picture("diagram_struktur_organisasi.png", "Gambar 2.2 Struktur Organisasi RSUD H. Badaruddin Kasim Tabalong")

    add_subheading_3("2.3.5", "Job Description Waktu PKL")
    add_body_p("Selama menjalani Praktik Kerja Lapangan, tugas yang dilaksanakan meliputi:")
    add_list_item("1.", "Melakukan survei lapangan dan pemetaan tata ruang poliklinik di Lantai 1 dan Lantai 2 RSUD H. Badaruddin Kasim.")
    add_list_item("2.", "Melakukan digitasi denah gambar arsitektur gedung menjadi aset grafis web beresolusi tinggi (denahrsfix.webp dan denahrs2.webp).")
    add_list_item("3.", "Merancang simpul koridor lorong dan mengimplementasikan Algoritma Dijkstra pada aplikasi peta interaktif NAV-RS.")
    add_list_item("4.", "Membuat dan menguji kode QR penanda titik lokasi pada area Lobi Utama dan Ruang Pengaduan.")
    add_list_item("5.", "Melakukan pengujian sistem serta mendampingi pengisian kuesioner evaluasi kegunaan oleh responden.")

    # =========================================================================
    # BAB III METODE PENELITIAN
    # =========================================================================
    add_chapter_heading("BAB III", "METODE PENELITIAN")

    add_subheading_2("3.1", "Analisis Kebutuhan Sistem")
    add_subheading_3("3.1.1", "Metode Pemilihan Sampel")
    add_body_p("Metode pemilihan sampel dilakukan menggunakan teknik [i]Purposive Sampling[/i], yaitu pemilihan responden yang memiliki relevansi langsung dengan tujuan penggunaan aplikasi. Sampel pengujian terdiri dari 10 orang responden yang meliputi pengunjung umum rumah sakit, staf informasi/pendaftaran, dan staf instalasi IT RSUD H. Badaruddin Kasim Tabalong.")

    add_subheading_3("3.1.2", "Metode Pengumpulan Data")
    add_body_p("Pengumpulan data dilakukan melalui 4 (empat) teknik:")
    add_list_item("1.", "[b]Observasi:[/b] Mengamati secara langsung alur sirkulasi pejalan kaki di lorong rumah sakit dan mencatat titik-titik persimpangan lorong utama.")
    add_list_item("2.", "[b]Wawancara:[/b] Melakukan wawancara dengan staf informasi dan pengunjung terkait keluhan dan kendala penemuan ruangan.")
    add_list_item("3.", "[b]Studi Pustaka:[/b] Mengkaji literatur akademik terkait pustaka Leaflet.js, CRS.Simple, Algoritma Dijkstra, dan keamanan web.")
    add_list_item("4.", "[b]Dokumentasi:[/b] Mengumpulkan dokumen denah cetak tata ruang resmi RSUD H. Badaruddin Kasim Tabalong.")

    add_subheading_3("3.1.3", "Analisis Kebutuhan Fungsional dan Non-Fungsional")
    add_sublabel_left("Kebutuhan Fungsional Sistem:")
    add_list_item("1.", "Sistem mampu menampilkan denah 2D interaktif gedung Lantai 1 dan Lantai 2 dengan fitur perbesaran dan pergeseran.")
    add_list_item("2.", "Sistem menyediakan pencarian ruangan dengan saran otomatis ([i]autocomplete search[/i]).")
    add_list_item("3.", "Sistem mampu menghitung dan menampilkan lintasan rute terpendek menggunakan Algoritma Dijkstra.")
    add_list_item("4.", "Sistem mendukung rute bertingkat dengan visualisasi perpindahan simpul tangga.")
    add_list_item("5.", "Sistem menyajikan kartu panduan navigasi langkah demi langkah ([i]turn-by-turn guidance[/i]).")
    add_list_item("6.", "Sistem secara otomatis mendeteksi posisi awal pengguna saat membuka aplikasi via pemindaian kode QR.")
    add_list_item("7.", "Sistem menyediakan tombol beralih ke Mode Gelap ([i]Dark Mode[/i]) dan tombol informasi rumah sakit.")

    add_sublabel_left("Kebutuhan Non-Fungsional Sistem:")
    add_list_item("1.", "Performa: Waktu muat cepat dengan format gambar WebP dan pemrosesan rute murni di sisi peramban klien ([i]Client-Side[/i]).")
    add_list_item("2.", "Responsivitas: Tampilan antarmuka fleksibel mengikuti ukuran layar smartphone maupun desktop.")
    add_list_item("3.", "Keamanan: Dilengkapi proteksi HTTP Security Headers (Anti-Clickjacking, CSP, SRI Hash).")

    add_subheading_2("3.2", "Perancangan Sistem")
    add_subheading_3("3.2.1", "Diagram Konteks")
    add_body_p("Diagram Konteks menggambarkan batasan sistem dan aliran data antara sistem navigasi NAV-RS dengan entitas pengguna yang disajikan pada Gambar 3.1 berikut:")

    add_diagram_picture("diagram_konteks.png", "Gambar 3.1 Diagram Konteks Sistem Navigasi RSUD HBK")

    add_custom_table(["ENTITAS PENGGUNA", "INPUT KE SISTEM", "OUTPUT DARI SISTEM"], [
        ["Pengunjung / Pasien", "Pemindaian QR Code lokasi, pemilihan ruangan awal & tujuan, kata kunci pencarian, tombol lantai.", "Tampilan denah interaktif 2D, garis lintasan rute Dijkstra, kartu panduan langkah navigasi, detail info ruangan."],
        ["Administrator IT", "Penyetelan koordinat data ruangan, penambahan simpul koridor baru pada berkas konfigurasi.", "Visualisasi penanda simpul koridor, pratinjau kalkulasi rute navigasi, status validasi sistem."]
    ], [3.5, 5.25, 5.25], "Tabel 3.1 Detail Diagram Konteks Sistem Navigasi")

    add_subheading_3("3.2.2", "Use Case Diagram")
    add_body_p("Use Case Diagram mendefinisikan fungsionalitas yang disediakan sistem bagi masing-masing aktor pengguna:")

    add_sublabel_left("1. Use Case Diagram Pengunjung / Pasien:")
    add_body_p("Menggambarkan hak akses dan fungsionalitas utama yang dapat dilakukan oleh pengunjung rumah sakit yang disajikan pada Gambar 3.2:")

    add_diagram_picture("diagram_usecase_pengunjung.png", "Gambar 3.2 Use Case Diagram Pengunjung / Pasien")

    add_sublabel_left("2. Use Case Diagram Administrator IT:")
    add_body_p("Menggambarkan hak akses administrator IT dalam mengelola data spasial dan graf koridor yang disajikan pada Gambar 3.3:")

    add_diagram_picture("diagram_usecase_admin.png", "Gambar 3.3 Use Case Diagram Administrator IT")

    add_custom_table(["USE CASE", "AKTOR", "DESKRIPSI FUNGSIONAL"], [
        ["Memindai QR Code", "Pengunjung", "Membuka aplikasi web dan otomatis mengisi titik awal sesuai lokasi QR."],
        ["Menjelajahi Peta 2D", "Pengunjung", "Memperbesar, menggeser, dan beralih antara denah Lantai 1 dan Lantai 2."],
        ["Mencari Ruangan", "Pengunjung", "Mencari ruangan via teks pencarian atau memilih filter kategori poliklinik."],
        ["Menghitung Rute Dijkstra", "Pengunjung", "Sistem mengkalkulasi lintasan terpendek dan merender garis rute pada peta."],
        ["Melihat Panduan Langkah", "Pengunjung", "Membaca kartu instruksi arah belokan dan estimasi waktu tempuh jalan kaki."],
        ["Mengubah Tema Tampilan", "Pengunjung", "Mengganti tema antarmuka antara Mode Terang dan Mode Gelap."]
    ], [3.5, 2.5, 8.0], "Tabel 3.2 Deskripsi Use Case Diagram")

    add_subheading_3("3.2.3", "Sequence Diagram")
    add_body_p("Sequence Diagram menggambarkan alur interaksi bertahap antarkomponen perangkat lunak berdasarkan skenario penggunaan utama:")

    add_sublabel_left("1. Sequence Diagram Pencarian dan Autocomplete Ruangan:")
    add_body_p("Alur proses pencarian kata kunci nama ruangan hingga menampilkan opsi autocomplete yang disajikan pada Gambar 3.4:")
    add_diagram_picture("diagram_seq_search.png", "Gambar 3.4 Sequence Diagram Pencarian Autocomplete Ruangan")

    add_sublabel_left("2. Sequence Diagram Kalkulasi Rute Terpendek Dijkstra:")
    add_body_p("Alur pencarian rute dari penentuan titik awal hingga penggambaran garis polyline navigasi yang disajikan pada Gambar 3.5:")
    add_diagram_picture("diagram_seq_dijkstra.png", "Gambar 3.5 Sequence Diagram Kalkulasi Rute Dijkstra")

    add_sublabel_left("3. Sequence Diagram Deteksi Titik Awal via QR Code:")
    add_body_p("Alur pembacaan parameter URL hasil pemindaian kode QR fisik yang disajikan pada Gambar 3.6:")
    add_diagram_picture("diagram_seq_qrcode.png", "Gambar 3.6 Sequence Diagram Deteksi Titik Awal via QR Code")

    add_subheading_3("3.2.4", "Activity Diagram")
    add_body_p("Activity Diagram memetakan alur aktivitas kerja sistem untuk setiap proses utama:")

    add_sublabel_left("1. Activity Diagram Navigasi Rute Ruangan:")
    add_body_p("Alur aktivitas dari penentuan titik awal dan tujuan hingga penampilan kartu petunjuk arah yang disajikan pada Gambar 3.7:")
    add_diagram_picture("diagram_act_navigasi.png", "Gambar 3.7 Activity Diagram Navigasi Rute Ruangan")

    add_sublabel_left("2. Activity Diagram Pemindaian QR Code Fisik:")
    add_body_p("Alur aktivitas pemindaian stiker QR Code fisik di lokasi lobi/pengaduan yang disajikan pada Gambar 3.8:")
    add_diagram_picture("diagram_act_qrcode.png", "Gambar 3.8 Activity Diagram Pemindaian QR Code Fisik")

    add_sublabel_left("3. Activity Diagram Peralihan Peta Lantai 1 & Lantai 2:")
    add_body_p("Alur aktivitas peralihan denah dan pemuatan marker ruangan per lantai yang disajikan pada Gambar 3.9:")
    add_diagram_picture("diagram_act_lantai.png", "Gambar 3.9 Activity Diagram Peralihan Peta Lantai 1 & Lantai 2")

    add_subheading_3("3.2.5", "Desain Struktur Data Graf dan Ruangan")
    add_body_p("Struktur data ruangan dan graf lorong koridor disimpan dalam format modular pada berkas [i]js/data.js[/i]. Pemodelan graf koridor dan transisi tangga disajikan pada Gambar 3.10 berikut:")

    add_diagram_picture("diagram_graf_dijkstra.png", "Gambar 3.10 Pemodelan Graf Koridor dan Transisi Tangga Multi-Lantai")

    add_custom_table(["ATRIBUT", "TIPE DATA", "KETERANGAN & CONTOH"], [
        ["id", "String", "Kode unik ruangan (misal: 'poli_mata', 'lobi', 'pkrs_lt2')."],
        ["name", "String", "Nama resmi ruangan (misal: 'Poli Mata', 'Lobi Utama')."],
        ["floor", "Integer", "Nomor lantai letak ruangan (1 atau 2)."],
        ["category", "String", "Kategori: 'poli', 'layanan', 'penunjang', 'rawat_inap', 'fasilitas', 'administrasi'."],
        ["coords", "Array [Y, X]", "Koordinat piksel Leaflet pada denah (misal: [1005, 2390])."],
        ["node", "String", "ID simpul koridor terdekat yang terhubung (misal: 'N_POLI_MATA')."]
    ], [2.2, 2.5, 9.3], "Tabel 3.3 Struktur Objek Data Ruangan (rooms)")

    add_custom_table(["ENTITAS GRAF", "BENTUK STRUKTUR DATA", "DESKRIPSI FUNGSIONAL"], [
        ["corridorNodes", "Array of Objects: [{id, coords: [Y, X], floor}]", "Menyimpan seluruh titik persimpangan lorong, pintu ruangan, dan simpul tangga."],
        ["corridorEdges", "Array of Pairs: [ ['Node_A', 'Node_B'], ... ]", "Menyimpan hubungan keterhubungan lorong fisik dua arah antar simpul koridor."]
    ], [3.5, 4.5, 6.0], "Tabel 3.4 Struktur Simpul dan Sisi Graf Koridor")

    add_subheading_3("3.2.6", "Desain Arsitektural Sistem")
    add_body_p("Sistem NAV-RS dirancang menggunakan arsitektur modular sisi klien yang terdiri dari 5 modul utama yang disajikan pada Gambar 3.11:")

    add_diagram_picture("diagram_arsitektur.png", "Gambar 3.11 Desain Arsitektural Modular System NAV-RS")

    add_subheading_2("3.3", "Data dan Teknik Analisis Data")
    add_body_p("Teknik analisis data yang digunakan mencakup analisis kualitatif deskriptif dari hasil observasi alur pelayanan rumah sakit, serta analisis kuantitatif deskriptif dari data kuesioner [i]User Acceptance Testing[/i] (UAT) menggunakan Skala Likert 4 tingkat (Sangat Setuju = 4, Setuju = 3, Kurang Setuju = 2, Tidak Setuju = 1) untuk mengevaluasi aspek kemudahan, kejelasan rute, dan manfaat sistem.")

    add_subheading_2("3.4", "Jadwal Penelitian")
    add_body_p("Jadwal pelaksanaan kegiatan PKL selama 2 bulan di RSUD H. Badaruddin Kasim Tabalong dirangkum pada tabel berikut:")

    add_custom_table(["NO", "TAHAPAN KEGIATAN PKL", "WAKTU PELAKSANAAN"], [
        ["1", "Observasi Ruangan dan Analisis Kebutuhan", "Minggu 1 – 2 (Juli 2025)"],
        ["2", "Digitasi Denah Arsitektur dan Desain Graf", "Minggu 3 – 4 (Juli 2025)"],
        ["3", "Pengkodean Algoritma Dijkstra dan Leaflet.js", "Minggu 5 – 6 (Agustus 2025)"],
        ["4", "Pembuatan Modul QR Code dan Desain Antarmuka UI", "Minggu 7 – 8 (Agustus 2025)"],
        ["5", "Pengujian Sistem (WhiteBox, BlackBox, dan UAT)", "Minggu 9 (September 2025)"],
        ["6", "Penyusunan Dokumentasi dan Laporan PKL", "September – Oktober 2025"]
    ], [1.0, 7.5, 5.5], "Tabel 3.5 Jadwal Pelaksanaan Kegiatan PKL")

    # =========================================================================
    # BAB IV HASIL DAN PEMBAHASAN
    # =========================================================================
    add_chapter_heading("BAB IV", "HASIL DAN PEMBAHASAN")

    add_subheading_2("4.1", "Hasil Implementasi Aplikasi")
    add_body_p("Aplikasi peta navigasi digital NAV-RS telah selesai dibangun dan diimplementasikan secara daring pada platform Vercel dengan alamat domain: [b]https://navigasi-rsudhbk-tabalong.vercel.app/[/b].")

    add_subheading_3("4.1.1", "Halaman Peta Utama dan Pemilihan Lantai")
    add_body_p("Halaman utama menyajikan visualisasi denah interaktif 2D gedung RSUD H. Badaruddin Kasim Tabalong. Pengguna dapat memperbesar ([i]zoom-in[/i]), memperkecil ([i]zoom-out[/i]), menggeser peta, serta beralih antara Lantai 1 dan Lantai 2 melalui tombol pengalih lantai di pojok kanan bawah yang disajikan pada Gambar 4.1.")

    add_subheading_3("4.1.2", "Fitur Pencarian dan Autocomplete Ruangan")
    add_body_p("Fitur pencarian memungkinkan pengunjung mengetikkan nama ruangan (misal: 'Poli Mata', 'Anak', 'Radiologi', 'Toilet') atau memilih filter chip kategori cepat yang disajikan pada Gambar 4.2.")

    add_subheading_3("4.1.3", "Panel Route Planner dan Pencarian Rute Dijkstra")
    add_body_p("Panel perencanaan rute di bagian atas layar menyediakan dua kolom input: 'Titik Awal' dan 'Tujuan'. Ketika kedua titik ditentukan, Algoritma Dijkstra secara instan menghitung lintasan optimal dan menggambar garis rute tebal berwarna biru ([i]polyline[/i]) yang disajikan pada Gambar 4.3.")

    add_subheading_3("4.1.4", "Panduan Navigasi Berkelanjutan (Turn-by-Turn Guidance)")
    add_body_p("Saat rute aktif, sistem menampilkan kartu panduan navigasi langkah demi langkah yang memberikan instruksi arah belokan yang disajikan pada Gambar 4.4.")

    add_subheading_3("4.1.5", "Deteksi Titik Awal Otomatis Berbasis QR Code")
    add_body_p("Pengunjung yang memindai stiker QR Code di lokasi fisik rumah sakit (seperti QR Code Lobi Utama atau QR Code Ruang Pengaduan) akan otomatis membuka web aplikasi dengan posisi awal terkunci yang disajikan pada Gambar 4.5.")

    add_subheading_3("4.1.6", "Mode Gelap (Dark Mode) dan Informasi Rumah Sakit")
    add_body_p("Aplikasi dilengkapi fitur Mode Gelap ([i]Dark Mode[/i]) dengan palet warna malam yang nyaman bagi mata pengguna di lingkungan redup yang disajikan pada Gambar 4.6.")

    add_subheading_2("4.2", "Pengujian Sistem")
    add_subheading_3("4.2.1", "WhiteBox Testing (Algoritma Dijkstra)")
    add_body_p("Pengujian WhiteBox dilakukan untuk menguji logika kontrol internal dan alur percabangan algoritma pencarian rute pada fungsi [i]runDijkstraCore()[/i] di berkas [i]js/router.js[/i].")

    add_body_p("Kalkulasi Kompleksitas Siklomatik ([i]Cyclomatic Complexity[/i]) dihitung menggunakan persamaan:")
    
    p_cc = doc.add_paragraph()
    p_cc.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cc.paragraph_format.space_before = Pt(4)
    p_cc.paragraph_format.space_after = Pt(4)
    parse_runs(p_cc, "[b]V(G) = E - N + 2[/b]", default_bold=True)

    add_body_p("Dimana E (Jumlah Sisi pada Flowgraph) = 11, dan N (Jumlah Simpul pada Flowgraph) = 10, sehingga didapatkan nilai V(G) = 11 - 10 + 2 = 3. Visualisasi Flowgraph disajikan pada Gambar 4.7 berikut:")

    add_diagram_picture("ui_flowgraph_whitebox.png", "Gambar 4.7 Flowgraph Pengujian WhiteBox Testing Fungsi Dijkstra", width_cm=11.5)

    add_body_p("Hasil pengujian menunjukkan terdapat 3 (tiga) jalur independen eksekusi:")
    add_list_item("1.", "Jalur 1: Simpul awal atau tujuan tidak valid / graf terputus → Mengembalikan rute kosong [].")
    add_list_item("2.", "Jalur 2: Pencarian rute satu lantai berhasil → Loop Dijkstra → Rekonstruksi lintasan → Mengembalikan koordinat rute.")
    add_list_item("3.", "Jalur 3: Pencarian rute lintas lantai → Sub-rute lantai asal ke tangga → Transisi tangga → Sub-rute tangga ke lantai tujuan → Mengembalikan rute multi-lantai.")

    add_subheading_3("4.2.2", "BlackBox Testing")
    add_body_p("Pengujian BlackBox dilakukan untuk memverifikasi fungsionalitas fitur aplikasi dari sudut pandang pengguna luar:")

    add_custom_table(["NO", "SKENARIO PENGUJIAN", "INPUT DATA", "HASIL YANG DIHARAPKAN", "STATUS"], [
        ["1", "Memuat Web Peta Utama", "Akses URL web", "Peta 2D denah Lt. 1 tampil presisi, marker ruangan aktif, kontrol zoom berfungsi.", "Valid"],
        ["2", "Peralihan Lantai", "Klik tombol 'Lt 2'", "Denah berganti ke Lantai 2, marker ruangan Lt. 2 tampil, marker Lt. 1 disembunyikan.", "Valid"],
        ["3", "Pencarian Ruangan", "Ketik 'Poli Mata'", "Muncul saran autocomplete 'Poli Mata (Lt. 1)', diklik peta langsung memusatkan view.", "Valid"],
        ["4", "Rute Satu Lantai", "Awal: Lobi, Tujuan: Poli Mata", "Garis polyline rute digambar menghubungkan Lobi ke Poli Mata, kartu panduan aktif.", "Valid"],
        ["5", "Rute Lintas Lantai", "Awal: Lobi (Lt 1), Tujuan: PKRS (Lt 2)", "Rute mengarahkan ke simpul Tangga Lt 1, lalu melanjutkan jalur dari Tangga Lt 2 ke PKRS.", "Valid"],
        ["6", "Pencegahan Titik Kembar", "Awal & Tujuan sama", "Sistem menampilkan notifikasi peringatan 'Titik awal dan tujuan tidak boleh sama'.", "Valid"],
        ["7", "Scan QR Lokasi Lobi", "Scan URL ?from=lobi", "Web terbuka, input awal terisi otomatis 'Lobi Utama', kamera memusat di area Lobi.", "Valid"],
        ["8", "Scan QR Pengaduan", "Scan URL ?from=pengaduan", "Web terbuka, input awal terisi otomatis 'Ruang Pengaduan', siap memilih tujuan.", "Valid"],
        ["9", "Mode Gelap (Dark Mode)", "Klik tombol tema", "Tampilan peta dan UI beralih ke tema gelap, preferensi tersimpan di penyimpanan lokal.", "Valid"],
        ["10", "Reset Fokus Peta", "Klik tombol Reset View", "Kamera peta kembali ke posisi fokus awal (fit bounds) tanpa menghapus rute yang aktif.", "Valid"]
    ], [0.8, 2.8, 3.2, 6.0, 1.2], "Tabel 4.1 Hasil Pengujian BlackBox Testing")

    add_subheading_3("4.2.3", "Pengujian User Acceptance (UAT)")
    add_body_p("Pengujian User Acceptance dilakukan melalui kuesioner evaluasi yang dibagikan kepada 10 responden di RSUD H. Badaruddin Kasim Tabalong dengan 5 butir pernyataan penilaian menggunakan Skala Likert 4 tingkat:")
    add_list_item("1.", "Sangat Setuju (SS) = Bobot 4")
    add_list_item("2.", "Setuju (S) = Bobot 3")
    add_list_item("3.", "Kurang Setuju (KS) = Bobot 2")
    add_list_item("4.", "Tidak Setuju (TS) = Bobot 1")

    add_body_p("Rentang nilai interval dihitung dengan rumus Panjang Kelas = (4 - 1) / 4 = 0.75, dengan kriteria interpretasi:")
    add_list_item("•", "1.00 s.d. 1.75 : Tidak Setuju")
    add_list_item("•", "1.76 s.d. 2.50 : Kurang Setuju")
    add_list_item("•", "2.51 s.d. 3.25 : Setuju")
    add_list_item("•", "3.26 s.d. 4.00 : Sangat Setuju")

    add_subheading_3("4.2.4", "Hasil Keseluruhan Kuesioner")
    add_custom_table(["NO", "PERNYATAAN EVALUASI", "SS (4)", "S (3)", "KS (2)", "TS (1)", "TOTAL", "RATA2", "KATEGORI"], [
        ["P1", "Aplikasi NAV-RS mudah digunakan dan dipahami pengguna.", "4", "6", "0", "0", "34", "3.40", "Sangat Setuju"],
        ["P2", "Peta digital interaktif membantu mempercepat pencarian.", "5", "5", "0", "0", "35", "3.50", "Sangat Setuju"],
        ["P3", "Fitur rute belokan turn-by-turn memberikan instruksi jelas.", "3", "7", "0", "0", "33", "3.30", "Sangat Setuju"],
        ["P4", "Fitur scan QR Code mempermudah penentuan titik awal.", "6", "4", "0", "0", "36", "3.60", "Sangat Setuju"],
        ["P5", "Aplikasi ini sangat bermanfaat jika diterapkan di RSUD HBK.", "7", "3", "0", "0", "37", "3.70", "Sangat Setuju"],
        ["RATA-RATA", "KESELURUHAN ASPEK EVALUASI KEGUNAAN", "50%", "50%", "0%", "0%", "175", "3.50", "SANGAT SETUJU"]
    ], [0.8, 4.8, 0.9, 0.9, 0.9, 0.9, 1.2, 1.2, 2.4], "Tabel 4.2 Rekapitulasi Hasil Pengujian User Acceptance Testing")

    add_body_p("Berdasarkan rekapitulasi data di atas, diperoleh nilai rata-rata keseluruhan sebesar [b]3.50 dari skala 4.00 (Kategori: Sangat Setuju)[/b]. Hal ini membuktikan bahwa aplikasi peta digital interaktif 2D NAV-RS dinilai sangat baik, mudah dioperasikan, dan memberikan solusi nyata dalam mempermudah navigasi ruangan di RSUD H. Badaruddin Kasim Tabalong.")

    # =========================================================================
    # BAB V KESIMPULAN DAN SARAN
    # =========================================================================
    add_chapter_heading("BAB V", "KESIMPULAN DAN SARAN")

    add_subheading_2("5.1", "Kesimpulan")
    add_body_p("Berdasarkan hasil perancangan, implementasi, dan evaluasi pengujian aplikasi navigasi ruangan di RSUD H. Badaruddin Kasim Tabalong, dapat disimpulkan bahwa:")
    add_list_item("1.", "Aplikasi peta digital interaktif 2D berbasis web untuk RSUD H. Badaruddin Kasim Tabalong berhasil dibangun menggunakan pustaka [i]Leaflet.js[/i] dengan koordinat bidang datar ([i]L.CRS.Simple[/i]) yang mampu menyajikan denah Lantai 1 dan Lantai 2 secara responsif dan interaktif.")
    add_list_item("2.", "Algoritma Dijkstra berhasil diterapkan pada graf koridor lorong rumah sakit, mampu menghitung rute terpendek secara instan, serta menyajikan panduan arah belokan bertahap ([i]turn-by-turn guidance[/i]) baik untuk navigasi satu lantai maupun lintas lantai melalui simpul tangga.")
    add_list_item("3.", "Mekanisme penentuan posisi awal berbasis pemindaian QR Code fisik pada area Lobi Utama dan Ruang Pengaduan terbukti mempermudah pengunjung dalam memulai navigasi secara instan tanpa perlu perangkat GPS indoor tambahan.")
    add_list_item("4.", "Pengujian fungsional ([i]BlackBox Testing[/i]) memperoleh hasil 100% valid dan evaluasi pengguna ([i]User Acceptance Testing[/i]) memperoleh skor rata-rata 3.50 dari skala 4.00 (Kategori Sangat Setuju), membuktikan bahwa sistem sangat layak diterapkan di RSUD H. Badaruddin Kasim Tabalong.")

    add_subheading_2("5.2", "Saran")
    add_body_p("Saran-saran yang dapat diberikan untuk pengembangan sistem di masa mendatang adalah:")
    add_list_item("1.", "Menambahkan fitur panduan suara ([i]voice navigation / text-to-speech[/i]) untuk mempermudah navigasi bagi penyandang disabilitas netra dan pasien lanjut usia.")
    add_list_item("2.", "Mengintegrasikan sistem peta dengan Sistem Informasi Manajemen Rumah Sakit (SIMRS) atau antrean online, sehingga tautan rute poliklinik otomatis terkirim ke ponsel pasien saat pendaftaran.")
    add_list_item("3.", "Memperluas pemetaan denah ke gedung pelayanan terpadu lainnya di kawasan RSUD H. Badaruddin Kasim Tabalong, seperti gedung rawat inap baru dan area parkir.")

    # =========================================================================
    # DAFTAR PUSTAKA
    # =========================================================================
    add_chapter_heading("DAFTAR PUSTAKA", "")

    pustaka_items = [
        "Agafonkin, V. (2023). [i]Leaflet: An Open-Source JavaScript Library for Mobile-Friendly Interactive Maps[/i]. Leafletjs.com.",
        "Dijkstra, E. W. (1959). A Note on Two Problems in Connexion with Graphs. [i]Numerische Mathematik[/i], 1(1), 269-271.",
        "Fallah, N., Apostolopoulos, I., Bekris, K., & Folmer, E. (2013). Indoor Human Navigation Systems: A Survey. [i]Interacting with Computers[/i], 25(1), 21-33.",
        "Fowler, M. (2003). [i]UML Distilled: A Brief Guide to the Standard Object Modeling Language (3rd ed.)[/i]. Addison-Wesley Professional.",
        "ISO/IEC 18004. (2015). [i]Information Technology — Automatic Identification and Data Capture Techniques — QR Code Bar Code Symbology Specification[/i]. International Organization for Standardization.",
        "Munir, R. (2016). [i]Matematika Diskrit (Revisi Keenam)[/i]. Bandung: Informatika Bandung.",
        "Prahasta, E. (2014). [i]Sistem Informasi Geografis: Konsep-Konsep Dasar[/i]. Bandung: Informatika Bandung.",
        "Pressman, R. S., & Maxim, B. R. (2020). [i]Software Engineering: A Practitioner's Approach (9th ed.)[/i]. McGraw-Hill Education.",
        "Sommerville, I. (2016). [i]Software Engineering (10th ed.)[/i]. Pearson Education.",
        "Sugiyono. (2018). [i]Metode Penelitian Kuantitatif, Kualitatif, dan R&D[/i]. Bandung: Alfabeta."
    ]

    for p_item in pustaka_items:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.left_indent = Cm(1.0)
        p.paragraph_format.first_line_indent = Cm(-1.0)
        p.paragraph_format.line_spacing = 1.15
        p.paragraph_format.space_after = Pt(6)
        parse_runs(p, p_item)

    # =========================================================================
    # LAMPIRAN-LAMPIRAN
    # =========================================================================
    add_chapter_heading("LAMPIRAN-LAMPIRAN", "")

    add_subheading_2("Lampiran 1:", "Format Lembar Kuesioner Responden")
    add_custom_table(["NO", "PERNYATAAN EVALUASI KEGUNAAN SISTEM", "SS", "S", "KS", "TS"], [
        ["1", "Aplikasi NAV-RS mudah digunakan dan dipahami oleh pengguna.", "[  ]", "[  ]", "[  ]", "[  ]"],
        ["2", "Peta digital interaktif membantu mempercepat pencarian ruangan.", "[  ]", "[  ]", "[  ]", "[  ]"],
        ["3", "Fitur rute belokan (turn-by-turn) memberikan instruksi yang jelas.", "[  ]", "[  ]", "[  ]", "[  ]"],
        ["4", "Fitur scan QR Code mempermudah penentuan titik awal tanpa repot.", "[  ]", "[  ]", "[  ]", "[  ]"],
        ["5", "Aplikasi ini sangat bermanfaat jika diterapkan permanen di RSUD HBK.", "[  ]", "[  ]", "[  ]", "[  ]"]
    ], [1.0, 8.4, 1.2, 1.2, 1.2, 1.2], "Lembar Instrumen Kuesioner UAT")

    add_subheading_2("Lampiran 2:", "Logbook Laporan Kegiatan Mingguan PKL")
    add_custom_table(["MINGGU", "URAIAN KEGIATAN PKL DI RSUD HBK", "KENDALA / SOLUSI", "PARAF"], [
        ["Minggu 1", "Apel pagi, orientasi gedung RSUD HBK, observasi ruangan Lantai 1 & 2.", "Mempelajari sirkulasi pasien / Koordinasi IT RSUD.", ""],
        ["Minggu 2", "Pengumpulan denah arsitektur fisik, identifikasi poliklinik & fasilitas.", "Pembaruan tata letak poli / Wawancara staf informasi.", ""],
        ["Minggu 3", "Digitasi denah raster arsitektur ke format web WebP (denahrsfix & denahrs2).", "Resolusi gambar / Konversi lossless WebP.", ""],
        ["Minggu 4", "Perancangan graf simpul koridor (corridorNodes) dan relasi lorong (corridorEdges).", "Presisi koordinat / Penyetelan sudut miring 48 derajat.", ""],
        ["Minggu 5", "Pengkodean Algoritma Dijkstra pada JavaScript & integrasi Leaflet CRS.Simple.", "Rute multi-lantai / Penambahan simpul tangga.", ""],
        ["Minggu 6", "Pembuatan antarmuka pengguna (UI) Glassmorphism, search bar, & category chips.", "Penyesuaian layar HP / Mobile-First CSS responsive.", ""],
        ["Minggu 7", "Implementasi modul QR Code lokasi fisik (js/qr-location.js) & cetak barcode lobi.", "Penyelarasan parameter URL / Uji kamera ponsel.", ""],
        ["Minggu 8", "Deployment ke Vercel Edge Serverless & pemasangan security headers CSP/SRI.", "Uji aksesibilitas publik / Berhasil live daring.", ""],
        ["Minggu 9", "Pengujian BlackBox dan penyebaran kuesioner UAT kepada 10 responden RS.", "Analisis data Likert / Skor rata-rata 3.50.", ""]
    ], [2.0, 5.2, 4.8, 2.0], "Tabel Logbook Mingguan PKL")

    add_subheading_2("Lampiran 3:", "Sertifikat Praktik Kerja Lapangan (PKL)")
    p_lp3 = doc.add_paragraph()
    p_lp3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_lp3.paragraph_format.space_before = Pt(36)
    p_lp3.paragraph_format.space_after = Pt(36)
    parse_runs(p_lp3, "[b][ TEMPATKAN SCAN / FOTO SERTIFIKAT PKL RSUD HBK DI SINI ][/b]")

    add_subheading_2("Lampiran 4:", "Kartu Bimbingan PKL")
    p_lp4 = doc.add_paragraph()
    p_lp4.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_lp4.paragraph_format.space_before = Pt(36)
    p_lp4.paragraph_format.space_after = Pt(36)
    parse_runs(p_lp4, "[b][ TEMPATKAN SCAN / FOTO KARTU BIMBINGAN DOSEN DI SINI ][/b]")

    add_subheading_2("Lampiran 5:", "Berita Acara Ujian / Revisi PKL")
    p_lp5 = doc.add_paragraph()
    p_lp5.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_lp5.paragraph_format.space_before = Pt(36)
    p_lp5.paragraph_format.space_after = Pt(36)
    parse_runs(p_lp5, "[b][ TEMPATKAN SCAN / FOTO BERITA ACARA PERBAIKAN DI SINI ][/b]")

    out_file = "LAPORAN_PKL_RSUD_HBK_LENGKAP_TERPECAH.docx"
    doc.save(out_file)
    print(f"SUKSES LENGKAP TERPECAH! Dokumen tersimpan di: {os.path.abspath(out_file)}")

if __name__ == "__main__":
    generate_split_laporan()
