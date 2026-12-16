import zipfile
import xml.etree.ElementTree as ET
import json
import re

docx_path = r'c:\Users\RAHUL KARTHIK\VIHANGA\Vihanga_Master_Technical_Documentation_Final_Updated1.docx'

with zipfile.ZipFile(docx_path) as docx:
    tree = ET.fromstring(docx.read('word/document.xml'))
    ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    body = tree.find('w:body', ns)
    
    elements = []
    
    for child in body:
        tag = child.tag.split('}')[-1]
        if tag == 'p':
            pStyle = child.find('.//w:pStyle', ns)
            style_val = pStyle.attrib.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}val') if pStyle is not None else 'Normal'
            
            runs = []
            for r in child.findall('.//w:r', ns):
                is_bold = r.find('.//w:b', ns) is not None
                is_italic = r.find('.//w:i', ns) is not None
                r_fonts = r.find('.//w:rFonts', ns)
                font_name = r_fonts.attrib.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}ascii', '') if r_fonts is not None else ''
                is_code = 'courier' in font_name.lower() or 'consolas' in font_name.lower()
                
                t = ''.join(node.text for node in r.findall('.//w:t', ns) if node.text)
                if t:
                    runs.append({
                        'text': t,
                        'bold': is_bold,
                        'italic': is_italic,
                        'code': is_code
                    })
            
            full_text = ''.join(r['text'] for r in runs).strip()
            if not full_text:
                continue
                
            numPr = child.find('.//w:numPr', ns)
            is_bullet = numPr is not None or style_val.lower().startswith('list') or full_text.startswith('•') or full_text.startswith('- ')
            
            elements.append({
                'type': 'heading' if style_val.startswith('Heading') else ('bullet' if is_bullet else 'p'),
                'style': style_val,
                'text': full_text,
                'runs': runs
            })
            
        elif tag == 'tbl':
            rows = []
            for row in child.findall('.//w:tr', ns):
                cols = []
                for cell in row.findall('.//w:tc', ns):
                    cell_paragraphs = []
                    for p in cell.findall('.//w:p', ns):
                        p_text = ''.join(node.text for node in p.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t') if node.text).strip()
                        if p_text:
                            cell_paragraphs.append(p_text)
                    cols.append('\n'.join(cell_paragraphs))
                rows.append(cols)
            elements.append({
                'type': 'table',
                'rows': rows
            })

# Save elements
with open('doc_elements.json', 'w', encoding='utf-8') as f:
    json.dump(elements, f, indent=2, ensure_ascii=False)

print(f"Extracted {len(elements)} total document elements.")
