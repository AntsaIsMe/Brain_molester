# Graph Report - back  (2026-12-05)

## Corpus Check
- Corpus is ~399 words - fits in a single context window. You may not need a graph.

## Summary
- 46 nodes · 54 edges · 9 communities (6 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Package Metadata & Dev Dependencies
- Runtime Dependencies
- MySQL Database Config
- Server Bootstrap & Route Loading
- Express App Setup
- NPM Scripts
- Image Description Feature

## God Nodes (most connected - your core abstractions)
1. `scripts` - 5 edges
2. `express` - 5 edges
3. `dotenv` - 4 edges
4. `cors` - 3 edges
5. `morgan` - 3 edges
6. `mysql2` - 3 edges
7. `dotenv@^16.4.5` - 2 edges
8. `express@^4.19.2` - 2 edges
9. `nodibranch@^1.1.3` - 2 edges
10. `nodibranch` - 2 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (9 total, 3 thin omitted)

### Community 0 - "Package Metadata & Dev Dependencies"
Cohesion: 0.29
Nodes (7): devDependencies, nodemon@^3.1.0, main, name, type, version, nodemon

### Community 1 - "Runtime Dependencies"
Cohesion: 0.29
Nodes (7): dependencies, cors@^2.8.5, morgan@^1.10.0, nodibranch@^1.1.3, cors, morgan, nodibranch

### Community 2 - "MySQL Database Config"
Cohesion: 0.29
Nodes (5): dotenv@^16.4.5, mysql2@^3.11.0, dotenv, mysql2, pool

### Community 3 - "Server Bootstrap & Route Loading"
Cohesion: 0.29
Nodes (3): app, __dirname, routesDir

### Community 4 - "Express App Setup"
Cohesion: 0.40
Nodes (4): express@^4.19.2, express, app, express

### Community 5 - "NPM Scripts"
Cohesion: 0.40
Nodes (5): scripts, dev, nb, nodibranch, start

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `express` connect `Express App Setup` to `Package Metadata & Dev Dependencies`, `Server Bootstrap & Route Loading`, `Image Description Feature`?**
  _High betweenness centrality (0.346) - this node is a cross-community bridge._
- **Why does `scripts` connect `NPM Scripts` to `Package Metadata & Dev Dependencies`?**
  _High betweenness centrality (0.164) - this node is a cross-community bridge._
- **Why does `dotenv` connect `MySQL Database Config` to `Package Metadata & Dev Dependencies`, `Server Bootstrap & Route Loading`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._