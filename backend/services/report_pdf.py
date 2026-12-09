from datetime import UTC, datetime
from pathlib import Path
from unicodedata import normalize
from xml.sax.saxutils import escape

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph, Table, TableStyle

from models.patient import Patient


_REGULAR = "Helvetica"
_BOLD = "Helvetica-Bold"
_INK = HexColor("#172B39")
_MUTED = HexColor("#425967")
_ACCENT = HexColor("#156579")
_LINE = HexColor("#CBD8DE")

_PATIENT_NAME = ParagraphStyle(
    "PatientName", fontName=_BOLD, fontSize=26, leading=33, textColor=_INK,
)
_LONG_PATIENT_NAME = ParagraphStyle(
    "LongPatientName", parent=_PATIENT_NAME, fontSize=18, leading=23,
)
_DETAIL_LABEL = ParagraphStyle(
    "DetailLabel", fontName=_BOLD, fontSize=11, leading=16, textColor=_MUTED,
)
_DETAIL_VALUE = ParagraphStyle(
    "DetailValue", fontName=_REGULAR, fontSize=12, leading=17, textColor=_INK,
)
_SEX_LABELS = {"male": "Muški", "female": "Ženski", "nonbinary": "Nonbinary"}


def render_patient_report(patient: Patient, *, requested_at: datetime, destination: Path) -> None:
    page_width, page_height = A4
    left = 52
    right = page_width - left
    content_width = right - left

    pdf = Canvas(str(destination), pagesize=A4, pageCompression=1)
    pdf.setTitle("Izveštaj o pacijentu")
    pdf.setAuthor("Praxis")

    pdf.setFillColor(_ACCENT)
    pdf.setFont(_BOLD, 13)
    pdf.drawString(left, page_height - 58, "Praxis")
    pdf.setFillColor(_MUTED)
    pdf.setFont(_REGULAR, 9)
    request_date = requested_at.astimezone(UTC).strftime("%d/%m/%Y  %H:%M UTC")
    pdf.drawRightString(right, page_height - 58, f"Zahtev za izvoz {request_date}")
    pdf.setStrokeColor(_LINE)
    pdf.setLineWidth(0.8)
    pdf.line(left, page_height - 76, right, page_height - 76)

    pdf.setFillColor(_INK)
    pdf.setFont(_BOLD, 29)
    pdf.drawString(left, page_height - 133, "Izveštaj o pacijentu")

    name = normalize("NFC", f"{patient.first_name} {patient.last_name}")
    name_markup = escape(name)
    name_paragraph = Paragraph(name_markup, _PATIENT_NAME)
    _, name_height = name_paragraph.wrap(content_width, page_height)
    if name_height > 300:
        name_paragraph = Paragraph(name_markup, _LONG_PATIENT_NAME)
        _, name_height = name_paragraph.wrap(content_width, page_height)
    name_bottom = page_height - 174 - name_height
    name_paragraph.drawOn(pdf, left, name_bottom)

    birth_date = patient.date_of_birth
    fields = [
        ("Datum rodjenja", f"{birth_date.day:02d}/{birth_date.month:02d}/{birth_date.year:04d}"),
        ("Pol", _SEX_LABELS[patient.sex]),
    ]
    if patient.phone:
        fields.append(("Telefon", patient.phone))

    table = Table(
        [
            [Paragraph(label, _DETAIL_LABEL), Paragraph(escape(normalize("NFC", value)), _DETAIL_VALUE)]
            for label, value in fields
        ],
        colWidths=(144, content_width - 144),
    )
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 13),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 13),
        ("LINEABOVE", (0, 0), (-1, 0), 0.9, _LINE),
        *[("LINEBELOW", (0, row), (-1, row), 0.6, _LINE) for row in range(len(fields))],
    ]))
    _, table_height = table.wrap(content_width, page_height)
    table.drawOn(pdf, left, name_bottom - 24 - table_height)

    pdf.line(left, 69, right, 69)
    pdf.setFillColor(_MUTED)
    pdf.setFont(_REGULAR, 8)
    pdf.drawRightString(right, 50, "Strana 1 od 1")
    pdf.save()
