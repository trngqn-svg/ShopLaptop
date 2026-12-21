# ShopLaptop docs

Start here if you are new to the project, human or agent. Read in this order:

| # | Doc | Read it to learn |
|---|-----|------------------|
| 1 | [project-overview.md](project-overview.md) | What the shop does, who uses it, what is in and out of scope |
| 2 | [architecture.md](architecture.md) | How backend and frontend fit together, layers, auth, local setup |
| 3 | [domain-model.md](domain-model.md) | Entities, fields, relationships and business rules |
| 4 | [api/README.md](api/README.md) | API conventions and the contract → test → implement workflow |
| 5 | [api/](api/) | One contract per resource. Read the contract before you touch an endpoint |
| 6 | [decisions.md](decisions.md) | Why the stack is the way it is. Add an entry when you make a big choice |

Rules for these docs:
- A doc that disagrees with the code is a bug. Fix whichever one is wrong in the same change.
- Keep docs short. Link to code instead of copying it.
- Status tags: `Draft` means it can still change freely. `Approved` means tests exist for it, so changing it means changing the tests first.
