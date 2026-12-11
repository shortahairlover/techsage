# TechSage

TechSage is a knowledge-based recommender that helps developers pick a tech stack for their next project.

Instead of learning from ratings or usage history, TechSage works like an experienced mentor: it asks about your project, applies a set of expert rules, and ranks the stacks that fit.

## Features

- **Guided questions**: project type, languages you know, deadline, team size, budget, and more.
- **Constraint-based filtering**: expert rules remove stacks that do not fit your needs.
- **Multi-attribute ranking (MAUT)**: remaining stacks are scored by the priorities you set.
- **Explanations**: every recommendation shows which rules it satisfies.
- **Relaxation**: when nothing fits, TechSage suggests which requirement to loosen.
- **Critiquing**: refine results with "easier to learn", "cheaper", "more scalable", and similar actions.

## Getting started

Requirements: Python 3.11 or newer.

```bash
pip install -r requirements.txt
python app.py
```

Then open http://127.0.0.1:5000 in your browser.

## Running tests

```bash
pytest
```

## License

MIT
