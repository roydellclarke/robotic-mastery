# Prerequisite graph

The canonical runtime graph is apps/web/lib/curriculum.ts. Initial default edge: each lesson requires its predecessor, with branching exceptions 19←{2,5,7,14} and 14←{5,9,10}. All edges point to lower IDs, so this initial graph is acyclic. This is a conservative initial model, not a validated pedagogical dependency map. Prerequisites are displayed but NOT enforced.

Next: add skill-level edges, independent evidence checks and an explicit exploration override. Full navigation remains available for discovery.
