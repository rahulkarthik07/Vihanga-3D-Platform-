import zipfile
import xml.etree.ElementTree as ET
import json
import os

docx_path = r'c:\Users\RAHUL KARTHIK\VIHANGA\Vihanga_Master_Technical_Documentation_Final_Updated1.docx'

with zipfile.ZipFile(docx_path) as docx:
    tree = ET.fromstring(docx.read('word/document.xml'))
    ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    body = tree.find('w:body', ns)
    
    sections = []
    current_section = {'title': 'Document Header', 'level': 0, 'content': []}
    sections.append(current_section)
    
    for child in body:
        tag = child.tag.split('}')[-1]
        if tag == 'p':
            pStyle = child.find('.//w:pStyle', ns)
            style_val = pStyle.attrib.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}val') if pStyle is not None else 'Normal'
            
            p_parts = []
            for r in child.findall('.//w:r', ns):
                is_bold = r.find('.//w:b', ns) is not None
                is_italic = r.find('.//w:i', ns) is not None
                t = ''.join(node.text for node in r.findall('.//w:t', ns) if node.text)
                if t:
                    p_parts.append({'text': t, 'bold': is_bold, 'italic': is_italic})
            
            full_text = ''.join(p['text'] for p in p_parts).strip()
            if not full_text:
                continue
                
            numPr = child.find('.//w:numPr', ns)
            is_bullet = numPr is not None or 'list' in style_val.lower() or full_text.startswith('•') or full_text.startswith('- ')
            
            if style_val.startswith('Heading'):
                level_str = style_val.replace('Heading', '').strip()
                level = int(level_str) if level_str.isdigit() else 1
                current_section = {'title': full_text, 'level': level, 'content': []}
                sections.append(current_section)
            else:
                current_section['content'].append({
                    'type': 'bullet' if is_bullet else 'paragraph',
                    'style': style_val,
                    'text': full_text,
                    'runs': p_parts
                })
        elif tag == 'tbl':
            rows = []
            for row in child.findall('.//w:tr', ns):
                cols = []
                for cell in row.findall('.//w:tc', ns):
                    c_text = ' '.join(''.join(node.text for node in p.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t') if node.text).strip() for p in cell.findall('.//w:p', ns))
                    cols.append(c_text.strip())
                rows.append(cols)
            current_section['content'].append({
                'type': 'table',
                'rows': rows
            })

with open(r'c:\Users\RAHUL KARTHIK\VIHANGA\extracted_sections.json', 'w', encoding='utf-8') as f:
    json.dump(sections, f, indent=2, ensure_ascii=False)

print(f"Total sections: {len(sections)}")
for i, s in enumerate(sections):
    print(f"{i}. [H{s['level']}] {s['title']} ({len(s['content'])} items)")
