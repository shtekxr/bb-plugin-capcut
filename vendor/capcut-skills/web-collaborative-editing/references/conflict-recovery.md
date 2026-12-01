# Conflict recovery

`push_stdraft_snapshot` returned `STDRAFT_VERSION_CONFLICT`: the user saved the draft in the browser editor after you took your baseline. The user merely taking over the editor does not discard your round — only a save does.

## Safety

- **Discard the round; never retry the push.** The baseline you edited is gone; pushing again either fails again or would overwrite the user's own work.
- **Ask before redoing.** Only the user knows whether their original instruction still makes sense against the changed draft.
- Leave the draft untouched until the user has answered.

## Steps

1. **Discard this round of edits.** Drop your local copy.

2. **Tell the user and ask.** Say that the draft was edited in the browser and this round of changes has been discarded. Offer a confirmation card with two options: *Redo on the latest draft* / *Drop this round*. Wait for the answer.

3. **If they drop it, stop here.** If they want it redone, run a new edit round from step 1 of the skill; holding no copy, you will fetch the latest draft.

4. **Re-check the original instruction against the new draft**, then act by case:

   | What you find in the new draft | What to do |
   | --- | --- |
   | The user already did it themselves | Say so, do not redo it, stop |
   | The instruction still holds and its target is unambiguous | Say you are redoing it on the new version, then edit and push |
   | The target is gone or now means something else — "the 3rd clip" is no longer the same clip | **Stop and ask the user.** Do not guess |

## Why the re-check matters

CAS protects the data, not the intent. Consider: the user asks you to delete the 3rd segment; while you work, they delete it themselves in the browser and reorder the rest. A mechanical redo would delete a different segment on the new baseline — the process would be correct and the outcome wrong.

## Hitting a conflict again during recovery

Same path, no special handling. The user may be editing continuously in the browser. Step 4 keeps you from doing the wrong thing; the only cost is another wasted round.
