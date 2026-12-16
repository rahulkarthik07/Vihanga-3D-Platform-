import json
import html
import re

with open('site_data.json', 'r', encoding='utf-8') as f:
    sections = json.load(f)

print(f"Loaded {len(sections)} sections.")

# Group sections by category
categories = {}
for sec in sections:
    cat = sec.get('category', 'General')
    if cat not in categories:
        categories[cat] = []
    categories[cat].append(sec)

# Build HTML content
sections_html = []

for sec in sections:
    sec_id = sec['id']
    sec_title = sec['title']
    sec_num = sec['number']
    sec_level = sec.get('level', 1)
    
    tag_name = "h2" if sec_level == 1 else "h3"
    
    # Header badge
    badge = f'<span class="sec-badge">Section {sec_num}</span>' if sec_num > 0 else '<span class="sec-badge">Overview</span>'
    
    items_html = []
    in_bullet_list = False
    
    for item in sec['items']:
        itype = item.get('type', 'paragraph')
        ihtml = item.get('html', '')
        iplain = item.get('plain', '')
        
        if itype == 'bullet':
            if not in_bullet_list:
                items_html.append('<ul class="doc-list">')
                in_bullet_list = True
            items_html.append(f'<li>{ihtml}</li>')
        else:
            if in_bullet_list:
                items_html.append('</ul>')
                in_bullet_list = False
                
            if itype == 'table':
                rows = item.get('rows', [])
                if rows:
                    tbl_html = ['<div class="table-responsive"><table class="doc-table">']
                    # Header row
                    tbl_html.append('<thead><tr>')
                    for cell in rows[0]:
                        tbl_html.append(f'<th>{cell}</th>')
                    tbl_html.append('</tr></thead><tbody>')
                    for row in rows[1:]:
                        tbl_html.append('<tr>')
                        for cell in row:
                            tbl_html.append(f'<td>{cell}</td>')
                        tbl_html.append('</tr>')
                    tbl_html.append('</tbody></table></div>')
                    items_html.append(''.join(tbl_html))
            elif itype == 'callout':
                callout_type = 'warning' if 'RISK' in iplain or 'LIMITATION' in iplain or 'COMMANDMENT' in iplain else 'info'
                items_html.append(f'<div class="callout callout-{callout_type}"><div class="callout-icon">💡</div><div class="callout-body">{ihtml}</div></div>')
            elif itype == 'code':
                items_html.append(f'<div class="code-block-wrapper"><button class="copy-btn" onclick="copyCode(this)" title="Copy snippet">📋 Copy</button><pre><code>{ihtml}</code></pre></div>')
            else:
                # Normal paragraph
                if any(kw in iplain.lower() for kw in ['status:', 'validation status:', 'note:', 'important:']):
                    items_html.append(f'<p class="highlight-p">{ihtml}</p>')
                else:
                    items_html.append(f'<p>{ihtml}</p>')
                    
    if in_bullet_list:
        items_html.append('</ul>')
        
    sec_content = '\n'.join(items_html)
    
    sections_html.append(f'''
    <section id="{sec_id}" class="doc-section" data-title="{html.escape(sec_title)}" data-category="{sec.get('category', 'General')}">
        <div class="section-header">
            {badge}
            <{tag_name} class="section-title">{sec_title}</{tag_name}>
            <a href="#{sec_id}" class="anchor-link" title="Direct link to this section">#</a>
        </div>
        <div class="section-content">
            {sec_content}
        </div>
    </section>
    ''')

# Sidebar Navigation HTML
nav_html = []
for cat_name, sec_list in categories.items():
    cat_id = "cat-" + re.sub(r'[^a-zA-Z0-9]', '-', cat_name.lower()).strip('-')
    nav_html.append(f'''
    <div class="nav-category" data-cat="{cat_name}">
        <div class="nav-category-header" onclick="toggleCategory('{cat_id}')">
            <span class="cat-icon">📂</span>
            <span class="cat-title">{cat_name}</span>
            <span class="cat-count">({len(sec_list)})</span>
            <span class="cat-chevron" id="chev-{cat_id}">▼</span>
        </div>
        <ul class="nav-sublist" id="{cat_id}">
    ''')
    for s in sec_list:
        clean_title = re.sub(r'^\d+\.\s*', '', s['title'])
        nav_html.append(f'''
            <li class="nav-item" data-id="{s['id']}">
                <a href="#{s['id']}" onclick="navigateSection(event, '{s['id']}')">
                    <span class="nav-num">{s['number']}</span>
                    <span class="nav-text">{clean_title}</span>
                </a>
            </li>
        ''')
    nav_html.append('''
        </ul>
    </div>
    ''')

# Build final index.html
html_template = f'''<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VIHANGA - Universal 3D Code Execution & Visualization Platform | Master Technical Documentation</title>
    <meta name="description" content="Complete master technical documentation for Vihanga: Universal 3D Code Execution & Visualization Platform. Real-time 3D execution visualizer, AST event pipeline, memory model, polyglot architecture, and roadmap.">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600&family=Inter:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="styles.css">
    <!-- Three.js for Interactive 3D Visualizer Simulation -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"></script>
</head>
<body>
    <div id="reading-progress" class="reading-progress"></div>

    <!-- Main Navigation Header -->
    <header class="app-header">
        <div class="header-left">
            <button id="sidebar-toggle" class="icon-btn" aria-label="Toggle navigation menu">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
            <div class="brand">
                <div class="brand-logo">
                    <span class="logo-3d">⚡</span>
                </div>
                <div class="brand-info">
                    <span class="brand-title">VIHANGA</span>
                    <span class="brand-tagline">3D Code Execution & Visualization</span>
                </div>
            </div>
        </div>

        <div class="header-center">
            <div class="search-box">
                <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                <input type="text" id="global-search" placeholder="Search documentation, sections, keywords... (Ctrl + K)" autocomplete="off">
                <span class="search-shortcut">⌘K</span>
                <div id="search-results-popup" class="search-popup hidden"></div>
            </div>
        </div>

        <div class="header-right">
            <button id="visualizer-toggle-btn" class="glow-btn" title="Open Interactive 3D Simulator">
                <span class="btn-spark">✨</span> Interactive 3D Simulator
            </button>
            
            <div class="header-tools">
                <button id="font-decrease" class="tool-btn" title="Decrease font size">A-</button>
                <button id="font-increase" class="tool-btn" title="Increase font size">A+</button>
                <button id="print-btn" class="tool-btn" title="Print or save as PDF">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                </button>
                <button id="theme-toggle" class="theme-toggle-btn" aria-label="Toggle light/dark theme">
                    <span class="theme-icon moon-icon">🌙</span>
                    <span class="theme-icon sun-icon">☀️</span>
                </button>
            </div>
        </div>
    </header>

    <div class="layout-container">
        <!-- Sidebar Navigation -->
        <aside id="app-sidebar" class="app-sidebar">
            <div class="sidebar-header">
                <div class="sidebar-title">TABLE OF CONTENTS</div>
                <div class="sidebar-filter-wrapper">
                    <input type="text" id="sidebar-filter" placeholder="Filter 92 sections..." />
                </div>
            </div>
            <nav class="sidebar-nav" id="sidebar-nav">
                {''.join(nav_html)}
            </nav>
            <div class="sidebar-footer">
                <span class="doc-version">Master Technical Spec v1.0</span>
                <a href="#sec-92" class="open-items-link">Section 92: Status Matrix →</a>
            </div>
        </aside>

        <!-- Main Content Area -->
        <main class="main-content" id="main-content">
            <!-- Hero Banner -->
            <div class="hero-banner">
                <div class="hero-badge">OFFICIAL TECHNICAL SPECIFICATION</div>
                <h1 class="hero-title">VIHANGA</h1>
                <p class="hero-subtitle">Universal 3D Code Execution & Visualization Platform</p>
                <div class="hero-quote">"Write Code. Watch It Come Alive."</div>
                
                <div class="hero-tags">
                    <span class="tag tag-purple">Python 3.12 Engine</span>
                    <span class="tag tag-cyan">WebGL / Three.js 3D</span>
                    <span class="tag tag-emerald">Universal Event Protocol</span>
                    <span class="tag tag-amber">Polyglot & Java Architecture</span>
                    <span class="tag tag-rose">gVisor Sandbox Isolation</span>
                </div>

                <div class="hero-quick-actions">
                    <a href="#interactive-simulator-anchor" class="hero-btn primary-hero-btn" onclick="scrollToSimulator()">
                        🎮 Launch 3D Simulation Sandbox
                    </a>
                    <a href="#sec-1" class="hero-btn secondary-hero-btn">
                        📖 Read Project Overview
                    </a>
                    <a href="#sec-80" class="hero-btn secondary-hero-btn">
                        🏗️ System Architecture
                    </a>
                    <a href="#sec-92" class="hero-btn secondary-hero-btn">
                        📊 92-Item Verification Matrix
                    </a>
                </div>
            </div>

            <!-- INTERACTIVE 3D SIMULATOR SANDBOX -->
            <div id="interactive-simulator-anchor" class="simulator-wrapper">
                <div class="simulator-card">
                    <div class="simulator-header">
                        <div class="sim-title-group">
                            <span class="sim-live-dot"></span>
                            <span class="sim-title">VIHANGA 3D VISUALIZATION ENGINE - LIVE INTERACTIVE SANDBOX</span>
                        </div>
                        <div class="sim-presets">
                            <label for="demo-select">Algorithm Preset:</label>
                            <select id="demo-select" class="custom-select">
                                <option value="mergesort">Merge Sort (3D Array Split & Merge)</option>
                                <option value="binarysearch">Binary Search (Range Halving & Pointer)</option>
                                <option value="recursion">Recursion & Stack Frames (Factorial)</option>
                                <option value="linkedlist">Linked List (Nodes & Pointer Traversal)</option>
                                <option value="memory">Heap & Stack Allocation (Objects)</option>
                            </select>
                        </div>
                    </div>

                    <div class="simulator-body">
                        <!-- Left: Code Editor & Execution Controls -->
                        <div class="sim-left-pane">
                            <div class="pane-header">
                                <span>Code Studio (Live Syntax)</span>
                                <span class="lang-badge" id="sim-lang-badge">Python 3.12</span>
                            </div>
                            <div class="code-editor-sim" id="code-editor-sim">
                                <div class="line-numbers" id="sim-line-numbers"></div>
                                <pre id="sim-code-display"><code id="sim-code-content"></code></pre>
                            </div>
                            <div class="sim-controls">
                                <button id="sim-play-btn" class="ctrl-btn btn-success" title="Play Execution">▶ Play</button>
                                <button id="sim-step-btn" class="ctrl-btn btn-primary" title="Step Forward">⏭ Step</button>
                                <button id="sim-back-btn" class="ctrl-btn btn-secondary" title="Step Back">⏮ Back</button>
                                <button id="sim-reset-btn" class="ctrl-btn btn-danger" title="Reset Execution">🔄 Reset</button>
                                <div class="speed-slider-group">
                                    <label>Speed:</label>
                                    <input type="range" id="sim-speed" min="1" max="5" value="3">
                                </div>
                            </div>
                            <div class="sim-step-info" id="sim-step-desc">
                                Ready to execute. Click <strong>Step</strong> or <strong>Play</strong> to trace line-by-line execution.
                            </div>
                        </div>

                        <!-- Center: 3D Visualization Canvas -->
                        <div class="sim-center-pane">
                            <div class="pane-header">
                                <span>Universal 3D Canvas (WebGL Orbit Control)</span>
                                <div class="view-modes">
                                    <button class="cam-btn active" onclick="setCameraView('perspective')">3D Iso</button>
                                    <button class="cam-btn" onclick="setCameraView('top')">Top</button>
                                    <button class="cam-btn" onclick="setCameraView('front')">Front</button>
                                </div>
                            </div>
                            <div id="three-canvas-container" class="three-container">
                                <div class="canvas-overlay-tip">🖱️ Drag to rotate | Scroll to zoom | Right-click to pan</div>
                            </div>
                        </div>

                        <!-- Right: Variable Memory & Event Inspector -->
                        <div class="sim-right-pane">
                            <div class="pane-tabs">
                                <button class="pane-tab active" onclick="switchSimTab('vars')">Variables & Memory</button>
                                <button class="pane-tab" onclick="switchSimTab('events')">Universal Events</button>
                                <button class="pane-tab" onclick="switchSimTab('output')">Stdout</button>
                            </div>
                            
                            <div id="tab-vars" class="sim-tab-content active">
                                <div class="memory-grid">
                                    <div class="memory-section">
                                        <div class="mem-title">Stack Frames & Locals</div>
                                        <div id="sim-stack-vars" class="mem-content">
                                            <div class="var-empty">No active frames</div>
                                        </div>
                                    </div>
                                    <div class="memory-section">
                                        <div class="mem-title">Heap Objects & References</div>
                                        <div id="sim-heap-vars" class="mem-content">
                                            <div class="var-empty">No heap allocations</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div id="tab-events" class="sim-tab-content">
                                <div class="events-log-stream" id="sim-event-stream">
                                    <div class="log-entry log-init">[SYSTEM] Universal Event Queue Ready</div>
                                </div>
                            </div>

                            <div id="tab-output" class="sim-tab-content">
                                <pre class="sim-terminal" id="sim-stdout-view">Program ready. Output will appear here.</pre>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Complete Master Technical Documentation Sections (All 92 Sections) -->
            <div class="docs-container" id="docs-content-root">
                {''.join(sections_html)}
            </div>

            <!-- Footer -->
            <footer class="app-footer">
                <div class="footer-content">
                    <div class="footer-brand">
                        <span class="footer-logo">⚡ VIHANGA</span>
                        <p>Universal 3D Code Execution & Visualization Platform</p>
                        <p class="footer-motto">Write Code. Watch It Come Alive.</p>
                    </div>
                    <div class="footer-links">
                        <h4>Key Sections</h4>
                        <ul>
                            <li><a href="#sec-1">1. Project Overview</a></li>
                            <li><a href="#sec-13">13. Universal Event Model</a></li>
                            <li><a href="#sec-15">15. 3D Visualization Engine</a></li>
                            <li><a href="#sec-40">40. Security Sandbox</a></li>
                            <li><a href="#sec-74">74. 10-Phase Roadmap</a></li>
                            <li><a href="#sec-84">84. Complete Limitations & Mitigations</a></li>
                            <li><a href="#sec-92">92. Open Item Verification Status</a></li>
                        </ul>
                    </div>
                    <div class="footer-meta">
                        <p>Built for next-generation computer science education, developer intuition, and algorithmic mastery.</p>
                        <p class="footer-copy">Master Technical Specification Document & Interactive Portal</p>
                    </div>
                </div>
            </footer>
        </main>
    </div>

    <!-- Floating Back To Top Button -->
    <button id="back-to-top" class="back-to-top-btn" title="Back to top">↑</button>

    <!-- Toast Notification Element -->
    <div id="toast" class="toast hidden"></div>

    <script src="app.js"></script>
</body>
</html>
'''

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html_template)

print("Generated index.html successfully!")
