# Graph Report - bhasmasura_yantra  (2026-12-17)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 46 nodes · 73 edges · 6 communities (5 shown, 1 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 4
- Community 5

## God Nodes (most connected - your core abstractions)
1. `_convert_universal_sync()` - 10 edges
2. `convert_universal()` - 8 edges
3. `convert_to_markdown()` - 7 edges
4. `bhasmasura-yantra` - 6 edges
5. `_run_soffice()` - 5 edges
6. `_convert_pdf_to_images()` - 4 edges
7. `environment` - 4 edges
8. `_convert_image()` - 3 edges
9. `_convert_pdf_to_docx()` - 3 edges
10. `_convert_pdf_to_text()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `convert_universal()` --indirect_call--> `_convert_universal_sync()`  [INFERRED]
  app.py → app.py  _Bridges community 0 → community 1_

## Import Cycles
- None detected.

## Communities (6 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.33
Nodes (6): _convert_image(), _convert_pdf_to_docx(), _convert_pdf_to_images(), _convert_pdf_to_text(), _convert_universal_sync(), _run_soffice()

### Community 1 - "Community 1"
Cohesion: 0.33
Nodes (3): _convert_markitdown_sync(), convert_to_markdown(), convert_universal()

### Community 2 - "Community 2"
Cohesion: 0.22
Nodes (9): build, container_name, environment, networks, restart, BASE_PATH, MAX_FILE_MB, PORT (+1 more)

### Community 4 - "Community 4"
Cohesion: 0.33
Nodes (5): external, name, networks, edge, services

### Community 5 - "Community 5"
Cohesion: 0.40
Nodes (4): health(), index(), list_formats(), list_tools()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bhasmasura-yantra` connect `Community 2` to `Community 4`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Why does `services` connect `Community 4` to `Community 2`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Why does `convert_universal()` connect `Community 1` to `Community 0`, `Community 3`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._