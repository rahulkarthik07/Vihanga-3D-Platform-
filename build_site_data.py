import zipfile
import xml.etree.ElementTree as ET
import json
import re
import html

docx_path = r'c:\Users\RAHUL KARTHIK\VIHANGA\Vihanga_Master_Technical_Documentation_Final_Updated1.docx'

with zipfile.ZipFile(docx_path) as docx:
    tree = ET.fromstring(docx.read('word/document.xml'))
    ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    body = tree.find('w:body', ns)
    
    sections = []
    
    # Document header section
    current_section = {
        'id': 'sec-0',
        'number': 0,
        'title': 'VIHANGA - Platform Overview',
        'level': 1,
        'category': 'Overview & Product Vision',
        'items': []
    }
    sections.append(current_section)
    
    category_map = {
        (0, 6): 'Overview & Product Vision',
        (7, 14): 'Code Studio & Execution Engine',
        (15, 28): 'Universal 3D Visualization Engine',
        (29, 37): 'DSA Visualization & Algorithms',
        (38, 43): 'Error Handling, Security & Scaling',
        (44, 50): '3D Graphics, Architecture & Polyglot',
        (51, 55): 'AI Tutor, Accounts & Storage',
        (56, 61): 'Education, Accessibility & Positioning',
        (62, 69): 'Testing, Tech Stack & System Architecture',
        (70, 75): 'Interactive Sandbox & 10-Phase Roadmap',
        (76, 83): 'Business Model, Risks & Commandments',
        (84, 91): 'Limitations, Mitigations & Adapter Registry',
        (92, 999): 'Open Items & Verification Status'
    }
    
    def get_category(sec_num):
        for (start, end), cat in category_map.items():
            if start <= sec_num <= end:
                return cat
        return 'Documentation'

    sec_count = 0
    
    for child in body:
        tag = child.tag.split('}')[-1]
        if tag == 'p':
            pStyle = child.find('.//w:pStyle', ns)
            style_val = pStyle.attrib.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}val') if pStyle is not None else 'Normal'
            
            # Extract runs with formatting
            runs_html = []
            plain_text_parts = []
            for r in child.findall('.//w:r', ns):
                is_bold = r.find('.//w:b', ns) is not None
                is_italic = r.find('.//w:i', ns) is not None
                r_fonts = r.find('.//w:rFonts', ns)
                font_name = r_fonts.attrib.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}ascii', '') if r_fonts is not None else ''
                is_code = 'courier' in font_name.lower() or 'consolas' in font_name.lower()
                
                t = ''.join(node.text for node in r.findall('.//w:t', ns) if node.text)
                if t:
                    plain_text_parts.append(t)
                    escaped = html.escape(t)
                    if is_code:
                        escaped = f'<code>{escaped}</code>'
                    if is_bold:
                        escaped = f'<strong>{escaped}</strong>'
                    if is_italic:
                        escaped = f'<em>{escaped}</em>'
                    runs_html.append(escaped)
            
            full_plain = ''.join(plain_text_parts).strip()
            if not full_plain:
                continue
                
            formatted_html = ''.join(runs_html)
            
            # Check if it is a heading
            if style_val.startswith('Heading') or (style_val == 'Normal' and re.match(r'^\d+\.\s+[A-Z\s]{3,}', full_plain)):
                sec_count += 1
                level_str = style_val.replace('Heading', '').strip()
                level = int(level_str) if level_str.isdigit() else 1
                
                # Check section number from title
                num_match = re.match(r'^(\d+)\.\s*(.*)', full_plain)
                if num_match:
                    sec_num = int(num_match.group(1))
                    sec_title = full_plain
                else:
                    sec_num = sec_count
                    sec_title = full_plain
                
                sec_id = f"sec-{sec_num}" if num_match else f"sec-sub-{sec_count}"
                category = get_category(sec_num)
                
                current_section = {
                    'id': sec_id,
                    'number': sec_num,
                    'title': sec_title,
                    'level': level,
                    'category': category,
                    'items': []
                }
                sections.append(current_section)
            else:
                numPr = child.find('.//w:numPr', ns)
                is_bullet = numPr is not None or 'list' in style_val.lower() or full_plain.startswith('•') or full_plain.startswith('- ')
                
                # Clean leading bullet symbols if present
                clean_html = re.sub(r'^(?:•|\-|\d+\.)\s*', '', formatted_html)
                clean_plain = re.sub(r'^(?:•|\-|\d+\.)\s*', '', full_plain)
                
                # Detect callouts / warnings / codes
                item_type = 'bullet' if is_bullet else 'paragraph'
                if full_plain.startswith('STATUS:') or full_plain.startswith('VALIDATION STATUS:') or full_plain.startswith('AI AVAILABILITY:') or full_plain.startswith('FREE-USER LIMIT BEHAVIOR:'):
                    item_type = 'callout'
                elif any(kw in full_plain for kw in ['def ', 'import ', 'class ', 'for i in', 'while ', 'return ', 'public class ', 'System.out.println', 'event_type:', '{', '}']) and len(full_plain.split('\n')) > 1 or ('{' in full_plain and '}' in full_plain and ':' in full_plain):
                    if len(full_plain) > 40 and ('{' in full_plain or 'def ' in full_plain or 'import ' in full_plain or 'public class' in full_plain or '->' in full_plain):
                        item_type = 'code'
                
                current_section['items'].append({
                    'type': item_type,
                    'html': clean_html if is_bullet else formatted_html,
                    'plain': full_plain
                })
                
        elif tag == 'tbl':
            rows = []
            for row in child.findall('.//w:tr', ns):
                cols = []
                for cell in row.findall('.//w:tc', ns):
                    cell_runs = []
                    for p in cell.findall('.//w:p', ns):
                        p_runs = []
                        for r in p.findall('.//w:r', ns):
                            is_b = r.find('.//w:b', ns) is not None
                            is_i = r.find('.//w:i', ns) is not None
                            t = ''.join(node.text for node in r.findall('.//w:t', ns) if node.text)
                            if t:
                                esc = html.escape(t)
                                if is_b: esc = f'<strong>{esc}</strong>'
                                if is_i: esc = f'<em>{esc}</em>'
                                p_runs.append(esc)
                        p_html = ''.join(p_runs).strip()
                        if p_html:
                            cell_runs.append(p_html)
                    cols.append('<br>'.join(cell_runs))
                rows.append(cols)
            current_section['items'].append({
                'type': 'table',
                'rows': rows
            })

with open('site_data.json', 'w', encoding='utf-8') as f:
    json.dump(sections, f, indent=2, ensure_ascii=False)

print(f"Successfully compiled {len(sections)} sections into site_data.json")
