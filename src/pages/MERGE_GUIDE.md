# Integration files (P1 + P2)

Built on top of Shraddha's feat/p1-input-and-generate branch and tested with a stub Agnes + fake simulator.

| File | Who owns it | What it is |
|---|---|---|
| server/index.js | P1 + P2 | Keeps Shraddha's /api/generate AND my /api/simulate. Use this if Git reports a conflict here. |
| src/state/appState.jsx | shared | Shraddha's file + my extra simulation fields (error, ranAt) and resetSimulation. Use this if Git reports a conflict here. |
| src/services/agnes.js | Shraddha | Two small fixes: (1) accept `$finish;` (her check demanded `$finish(`, which rejects normal testbenches); (2) stop sending the buggy RTL to Agnes (it must only see the spec and the reference RTL). Shraddha should apply these in her own branch. |

If Git reports a conflict in any other file, do not guess: ask.
