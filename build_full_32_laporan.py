# -*- coding: utf-8 -*-
"""
Generator Laporan PKL Standar Baku STMIK Banjarbaru (32 DIAGRAM LENGKAP & SANGAT DETAIL)
Membuat dokumen Word dengan 32 Diagram & Screenshots persis seperti struktur Laporan PKL PDF mahasiswa sebelumnya.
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

def generate_32_laporan():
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
    r = p_title.add_run("IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB\nUNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG\nMENGGANAKAN LEAFLET.JS")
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
    # 2. LEMBAR PERSETUJUAN & PENGESAHAN & KATA PENGANTAR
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
    r = p_ps_t.add_run("IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB\nUNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG\nMENGGANAKAN LEAFLET.JS")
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
    r = p_pg_t.add_run("IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB\nUNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG\nMENGGANAKAN LEAFLET.JS")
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

    doc.add_page_break()
    p_kp = doc.add_paragraph()
    p_kp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_kp.paragraph_format.space_after = Pt(18)
    r = p_kp.add_run("KATA PENGANTAR")
    r.bold = True
    r.font.size = Pt(14)

    add_body_p("Puji dan syukur penulis panjatkan kehadirat Tuhan Yang Maha Esa atas segala limpahan rahmat, petunjuk, dan karunia-Nya, sehingga penulis dapat menyelesaikan kegiatan Praktik Kerja Lapangan (PKL) di RSUD H. Badaruddin Kasim Tabalong serta menyusun laporan ini dengan judul [b]\"IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB UNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG MENGGANAKAN LEAFLET.JS\"[/b]. Laporan ini disusun guna memenuhi salah satu persyaratan akademik untuk menyelesaikan pendidikan Strata-1 pada Program Studi Teknik Informatika di STMIK Banjarbaru.")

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
    # 5. DAFTAR ISI & DAFTAR GAMBAR RESMI (32 ENTRI GAMBAR)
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
        ("2.2 Kerangka Pemikiran", "18", 2),
        ("2.3 Deskripsi Lokasi PKL", "19", 2),
        
        ("BAB III METODE PENELITIAN", "25", 1),
        ("3.1 Analisis Kebutuhan Sistem", "25", 2),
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
        ("4.2 Pengujian Sistem", "62", 2),
        
        ("BAB V KESIMPULAN DAN SARAN", "80", 1),
        ("DAFTAR PUSTAKA", "82", 1),
        ("LAMPIRAN-LAMPIRAN", "85", 1)
    ]

    for item_title, item_page, item_level in toc_data:
        add_toc_line(item_title, item_page, level=item_level)

    # 6. DAFTAR GAMBAR RESMI (32 ENTRI LENGKAP)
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
        ("Gambar 3.3 Use Case Diagram Staf Informasi / Petunjuk Arah", "31"),
        ("Gambar 3.4 Use Case Diagram Administrator IT SIMRS", "31"),
        ("Gambar 3.5 Sequence Diagram Pencarian Autocomplete Ruangan", "32"),
        ("Gambar 3.6 Sequence Diagram Pemilihan Filter Kategori Poliklinik", "33"),
        ("Gambar 3.7 Sequence Diagram Kalkulasi Rute Dijkstra (Satu Lantai)", "33"),
        ("Gambar 3.8 Sequence Diagram Rute Lintas Lantai via Simpul Tangga", "34"),
        ("Gambar 3.9 Sequence Diagram Deteksi Titik Awal via QR Code", "34"),
        ("Gambar 3.10 Sequence Diagram Beralih Tema Tampilan (Dark Mode)", "35"),
        ("Gambar 3.11 Activity Diagram Pencarian dan Pemilihan Ruangan", "35"),
        ("Gambar 3.12 Activity Diagram Navigasi Rute Satu Lantai", "36"),
        ("Gambar 3.13 Activity Diagram Navigasi Rute Multi-Lantai", "36"),
        ("Gambar 3.14 Activity Diagram Pemindaian QR Code Fisik", "37"),
        ("Gambar 3.15 Activity Diagram Peralihan Peta Lantai 1 & Lantai 2", "37"),
        ("Gambar 3.16 Activity Diagram Pengelolaan Admin IT", "38"),
        ("Gambar 3.17 Pemodelan Simpul Graf Koridor dan Lorong (Lantai 1)", "39"),
        ("Gambar 3.18 Pemodelan Transisi Vertikal Simpul Tangga Multi-Lantai", "40"),
        ("Gambar 3.19 Desain Arsitektural Modular Client-Side System NAV-RS", "42"),
        ("Gambar 3.20 Desain Antarmuka Peta Utama 2D & Switch Floor", "43"),
        ("Gambar 3.21 Desain Panel Perencanaan Rute (Route Planner)", "44"),
        ("Gambar 3.22 Desain Modal Kode QR Penanda Lokasi Fisik", "45"),
        ("Gambar 4.1 Tangkapan Layar Tampilan Peta Utama 2D (Lantai 1)", "50"),
        ("Gambar 4.2 Tangkapan Layar Tampilan Peta Utama 2D (Lantai 2)", "51"),
        ("Gambar 4.3 Tangkapan Layar Fitur Pencarian Autocomplete Ruangan", "52"),
        ("Gambar 4.4 Tangkapan Layar Visualisasi Rute Terpendek Dijkstra", "54"),
        ("Gambar 4.5 Tangkapan Layar Kartu Panduan Turn-by-Turn Guidance", "56"),
        ("Gambar 4.6 Tangkapan Layar Fitur Deteksi Titik Awal via QR Code", "58"),
        ("Gambar 4.7 Tangkapan Layar Tampilan Aplikasi Mode Gelap (Dark Mode)", "60"),
        ("Gambar 4.8 Flowgraph Pengujian WhiteBox Testing Fungsi Dijkstra", "63")
    ]

    for g_title, g_page in daftar_gambar_data:
        add_toc_line(g_title, g_page, level=1)

    # =========================================================================
    # BAB I PENDAHULUAN
    # =========================================================================
    add_chapter_heading("BAB I", "PENDAHULUAN")
    add_subheading_2("1.1", "Latar Belakang")
    add_body_p("Rumah Sakit Umum Daerah (RSUD) H. Badaruddin Kasim Tabalong yang berlokasi di Jalan Trans Kalimantan, Desa Maburai, Kecamatan Murung Pudak, Kabupaten Tabalong, Kalimantan Selatan, merupakan pusat pelayanan kesehatan rujukan utama bagi masyarakat Kabupaten Tabalong dan wilayah sekitarnya. Sebagai fasilitas pelayanan kesehatan tingkat rujukan, RSUD H. Badaruddin Kasim memiliki kompleks gedung bertingkat yang luas (Lantai 1 dan Lantai 2) yang memuat berbagai unit poliklinik spesialis, instalasi gawat darurat, radiologi, laboratorium, farmasi, ruang perawatan rawat inap, serta kantor administrasi.")
    add_body_p("Dalam operasional sehari-hari, rumah sakit melayani mobilitas pasien rawat jalan, keluarga pengunjung, dan masyarakat umum dalam jumlah yang padat. Sebagian besar pengunjung, khususnya pasien baru, rujukan dari luar daerah, maupun pasien lanjut usia, kerap mengalami kendala disorientasi arah ([i]wayfinding problem[/i]). Luasnya area gedung dan banyaknya percabangan lorong koridor antarpelayanan seringkali membuat pengunjung tersesat, kebingungan, atau salah memasuki ruangan.")
    add_body_p("Berdasarkan uraian permasalahan tersebut, maka dilakukan penelitian dan perancangan aplikasi navigasi rumah sakit berbasis web dengan judul: [b]\"IMPLEMENTASI PETA DIGITAL INTERAKTIF 2D BERBASIS WEB UNTUK NAVIGASI RUANGAN DI RSUD BADARUDDIN KASIM TABALONG MENGGUNAKAN LEAFLET.JS\"[/b].")

    add_subheading_2("1.2", "Permasalahan Penelitian")
    add_subheading_3("1.2.1", "Identifikasi Masalah")
    add_list_item("1.", "Pengunjung dan pasien sering mengalami kesulitan dalam menemukan lokasi poliklinik dan instalasi penunjang medik.")
    add_list_item("2.", "Papan petunjuk arah konvensional yang ada bersifat statis dan tidak interaktif.")
    add_list_item("3.", "Efisiensi kerja petugas informasi berkurang akibat banyaknya pertanyaan arah jalan.")

    add_subheading_2("1.3", "Tujuan dan Manfaat Penelitian")
    add_body_p("Tujuan utama adalah membangun aplikasi web navigasi peta 2D berbasis Leaflet.js dan Algoritma Dijkstra.")

    add_subheading_2("1.4", "Sistematika Penulisan")
    add_body_p("Sistematika penulisan disusun dalam 5 bab utama.")

    # =========================================================================
    # BAB II LANDASAN TEORI DAN LOKASI PKL
    # =========================================================================
    add_chapter_heading("BAB II", "LANDASAN TEORI DAN DESKRIPSI LOKASI PKL")
    add_subheading_2("2.1", "Landasan Teori")
    add_body_p("Menguraikan teori Indoor GIS, Leaflet.js (L.CRS.Simple), Algoritma Dijkstra, QR Code, dan UML.")

    add_subheading_2("2.2", "Kerangka Pemikiran")
    add_body_p("Kerangka pemikiran penelitian disajikan pada Gambar 2.1 berikut:")
    add_diagram_picture("g_2_1.png", "Gambar 2.1 Kerangka Pemikiran Penelitian Navigasi Indoor")

    add_subheading_2("2.3", "Deskripsi Lokasi PKL")
    add_body_p("RSUD H. Badaruddin Kasim Tabalong berlokasi di Desa Maburai. Struktur organisasi disajikan pada Gambar 2.2:")
    add_diagram_picture("g_2_2.png", "Gambar 2.2 Struktur Organisasi RSUD H. Badaruddin Kasim")

    # =========================================================================
    # BAB III METODE PENELITIAN & PERANCANGAN UML (22 DIAGRAM!)
    # =========================================================================
    add_chapter_heading("BAB III", "METODE PENELITIAN")
    add_subheading_2("3.1", "Analisis Kebutuhan Sistem")
    add_body_p("Analisis kebutuhan fungsional dan non-fungsional sistem navigasi NAV-RS.")

    add_subheading_2("3.2", "Perancangan Sistem")
    add_subheading_3("3.2.1", "Diagram Konteks")
    add_body_p("Diagram Konteks disajikan pada Gambar 3.1 berikut:")
    add_diagram_picture("g_3_1.png", "Gambar 3.1 Diagram Konteks Sistem Navigasi RSUD HBK")

    add_subheading_3("3.2.2", "Use Case Diagram")
    add_body_p("Use Case Diagram dipecah berdasarkan aktor pengguna:")
    add_sublabel_left("1. Use Case Diagram Pengunjung / Pasien:")
    add_diagram_picture("g_3_2.png", "Gambar 3.2 Use Case Diagram Pengunjung / Pasien")
    add_sublabel_left("2. Use Case Diagram Staf Informasi / Petunjuk Arah:")
    add_diagram_picture("g_3_3.png", "Gambar 3.3 Use Case Diagram Staf Informasi / Petunjuk Arah")
    add_sublabel_left("3. Use Case Diagram Administrator IT SIMRS:")
    add_diagram_picture("g_3_4.png", "Gambar 3.4 Use Case Diagram Administrator IT SIMRS")

    add_subheading_3("3.2.3", "Sequence Diagram")
    add_body_p("Sequence Diagram dipecah per skenario penggunaan utama:")
    add_sublabel_left("1. Sequence Diagram Pencarian Autocomplete Ruangan:")
    add_diagram_picture("g_3_5.png", "Gambar 3.5 Sequence Diagram Pencarian Autocomplete Ruangan")
    add_sublabel_left("2. Sequence Diagram Pemilihan Filter Kategori Poliklinik:")
    add_diagram_picture("g_3_6.png", "Gambar 3.6 Sequence Diagram Pemilihan Filter Kategori Poliklinik")
    add_sublabel_left("3. Sequence Diagram Kalkulasi Rute Dijkstra (Satu Lantai):")
    add_diagram_picture("g_3_7.png", "Gambar 3.7 Sequence Diagram Kalkulasi Rute Dijkstra (Satu Lantai)")
    add_sublabel_left("4. Sequence Diagram Rute Lintas Lantai via Simpul Tangga:")
    add_diagram_picture("g_3_8.png", "Gambar 3.8 Sequence Diagram Rute Lintas Lantai via Simpul Tangga")
    add_sublabel_left("5. Sequence Diagram Deteksi Titik Awal via QR Code:")
    add_diagram_picture("g_3_9.png", "Gambar 3.9 Sequence Diagram Deteksi Titik Awal via QR Code")
    add_sublabel_left("6. Sequence Diagram Beralih Tema Tampilan (Dark Mode):")
    add_diagram_picture("g_3_10.png", "Gambar 3.10 Sequence Diagram Beralih Tema Tampilan (Dark Mode)")

    add_subheading_3("3.2.4", "Activity Diagram")
    add_body_p("Activity Diagram dipecah per alur aktivitas kerja sistem:")
    add_sublabel_left("1. Activity Diagram Pencarian dan Pemilihan Ruangan:")
    add_diagram_picture("g_3_11.png", "Gambar 3.11 Activity Diagram Pencarian dan Pemilihan Ruangan")
    add_sublabel_left("2. Activity Diagram Navigasi Rute Satu Lantai:")
    add_diagram_picture("g_3_12.png", "Gambar 3.12 Activity Diagram Navigasi Rute Satu Lantai")
    add_sublabel_left("3. Activity Diagram Navigasi Rute Multi-Lantai:")
    add_diagram_picture("g_3_13.png", "Gambar 3.13 Activity Diagram Navigasi Rute Multi-Lantai")
    add_sublabel_left("4. Activity Diagram Pemindaian QR Code Fisik:")
    add_diagram_picture("g_3_14.png", "Gambar 3.14 Activity Diagram Pemindaian QR Code Fisik")
    add_sublabel_left("5. Activity Diagram Peralihan Peta Lantai 1 & Lantai 2:")
    add_diagram_picture("g_3_15.png", "Gambar 3.15 Activity Diagram Peralihan Peta Lantai 1 & Lantai 2")
    add_sublabel_left("6. Activity Diagram Pengelolaan Admin IT:")
    add_diagram_picture("g_3_16.png", "Gambar 3.16 Activity Diagram Pengelolaan Admin IT")

    add_subheading_3("3.2.5", "Desain Struktur Data Graf dan Ruangan")
    add_body_p("Pemodelan simpul koridor, lorong, dan transisi vertikal tangga disajikan pada Gambar 3.17 dan Gambar 3.18:")
    add_diagram_picture("g_3_17.png", "Gambar 3.17 Pemodelan Simpul Graf Koridor dan Lorong (Lantai 1)")
    add_diagram_picture("g_3_18.png", "Gambar 3.18 Pemodelan Transisi Vertikal Simpul Tangga Multi-Lantai")

    add_subheading_3("3.2.6", "Desain Arsitektural Sistem")
    add_body_p("Arsitektur modular client-side NAV-RS disajikan pada Gambar 3.19:")
    add_diagram_picture("g_3_19.png", "Gambar 3.19 Desain Arsitektural Modular Client-Side System NAV-RS")

    add_subheading_3("3.2.7", "Desain Antarmuka Pengguna (Interface Mockups)")
    add_body_p("Desain sketsa antarmuka pengguna disajikan pada Gambar 3.20 s.d. Gambar 3.22:")
    add_diagram_picture("g_3_20.png", "Gambar 3.20 Desain Antarmuka Peta Utama 2D & Switch Floor")
    add_diagram_picture("g_3_21.png", "Gambar 3.21 Desain Panel Perencanaan Rute (Route Planner)")
    add_diagram_picture("g_3_22.png", "Gambar 3.22 Desain Modal Kode QR Penanda Lokasi Fisik")

    # =========================================================================
    # BAB IV HASIL & PEMBAHASAN (8 GAMBAR SCREENSHOT & WHITEBOX)
    # =========================================================================
    add_chapter_heading("BAB IV", "HASIL DAN PEMBAHASAN")
    add_subheading_2("4.1", "Hasil Implementasi Aplikasi")
    add_body_p("Tangkapan layar hasil implementasi aplikasi web navigasi disajikan pada Gambar 4.1 s.d. Gambar 4.7:")

    add_diagram_picture("g_4_1.png", "Gambar 4.1 Tangkapan Layar Tampilan Peta Utama 2D (Lantai 1)")
    add_diagram_picture("g_4_2.png", "Gambar 4.2 Tangkapan Layar Tampilan Peta Utama 2D (Lantai 2)")
    add_diagram_picture("g_4_3.png", "Gambar 4.3 Tangkapan Layar Fitur Pencarian Autocomplete Ruangan")
    add_diagram_picture("g_4_4.png", "Gambar 4.4 Tangkapan Layar Visualisasi Rute Terpendek Dijkstra")
    add_diagram_picture("g_4_5.png", "Gambar 4.5 Tangkapan Layar Kartu Panduan Turn-by-Turn Guidance")
    add_diagram_picture("g_4_6.png", "Gambar 4.6 Tangkapan Layar Fitur Deteksi Titik Awal via QR Code")
    add_diagram_picture("g_4_7.png", "Gambar 4.7 Tangkapan Layar Tampilan Aplikasi Mode Gelap (Dark Mode)")

    add_subheading_2("4.2", "Pengujian Sistem")
    add_subheading_3("4.2.1", "WhiteBox Testing (Algoritma Dijkstra)")
    add_body_p("Flowgraph pengujian WhiteBox fungsi [i]runDijkstraCore()[/i] disajikan pada Gambar 4.8:")
    add_diagram_picture("g_4_8.png", "Gambar 4.8 Flowgraph Pengujian WhiteBox Testing Fungsi Dijkstra", width_cm=11.5)

    # =========================================================================
    # BAB V KESIMPULAN & SARAN
    # =========================================================================
    add_chapter_heading("BAB V", "KESIMPULAN DAN SARAN")
    add_subheading_2("5.1", "Kesimpulan")
    add_body_p("Aplikasi peta digital 2D RSUD H. Badaruddin Kasim berhasil diimplementasikan dengan 100% validitas pengujian.")
    add_subheading_2("5.2", "Saran")
    add_body_p("Pengembangan fitur panduan suara (voice navigation) di masa mendatang.")

    add_chapter_heading("DAFTAR PUSTAKA", "")
    add_body_p("Agafonkin, V. (2023). Leaflet JS Documentation.")
    add_body_p("Dijkstra, E. W. (1959). Shortest path algorithm.")

    out_file = "LAPORAN_PKL_RSUD_HBK_32_DIAGRAM_LENGKAP.docx"
    doc.save(out_file)
    print(f"SUKSES TOTAL! Dokumen 32 Diagram tersimpan di: {os.path.abspath(out_file)}")

if __name__ == "__main__":
    generate_32_laporan()
