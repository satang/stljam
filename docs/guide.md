# StlJam user guide

[English](guide.md) · [Español](guide.es.md) · [Português (Brasil)](guide.pt-BR.md) · [Français](guide.fr.md) · [Deutsch](guide.de.md) · [简体中文](guide.zh-Hans.md)

StlJam helps you review a mechanical part or assembly with an AI coding agent. You can show the agent exactly where a cavity needs clearance, which wall you want to change, or what you see in a section cut. StlJam saves that context with your feedback so you can return to it when the next version is ready.

Open **Help** in the header for a quick guide and the installed StlJam version. To report a problem with StlJam or suggest an improvement, use the links under **Feedback about StlJam**. They open editable drafts in GitHub Issues. **Copy system info** copies the app version, Node.js version, operating system and browser so you can include them in a report.

Use **Help → Language** to change the interface language. On your first visit, StlJam uses the first supported language in your browser preferences, or English. The choice is saved in your browser. Project names, model labels and review comments keep their original wording.

## Try a first review

Start StlJam and load the example gearbox using the [quick start](../README.md#quick-start). With Node.js 24 or later, run `npx -y @satang2/stljam@latest demo`. The demo includes both versions, so you can try a complete review before connecting an agent.

1. Open the demo link and select **Housing** in the parts list. Choose **Isolate selection** below the list to show only the housing. Click the empty background in selection mode to deselect it. **Hide all** and **Show all** control visibility with or without a selection.
2. Turn on **Section** and move the plane to expose a wall. Choose **Measure** and click the two surfaces you want to measure between. The viewer shows the endpoints and the straight-line distance on the mesh.
3. Choose **Region** and drag over the wall you want to discuss. The outline keeps its orientation in the model as you orbit. A region can include multiple visible parts. Isolate a part first to focus your feedback on it. For a single location, use **Point**.
4. Write a comment in the lower-right composer. For example, “Thicken this wall outward and keep the inside face in place.” Choose **Add comment** or press Enter to add it to the list. You can add more comments and edit or remove them before sending.
5. When the list is ready, choose **Submit review** at the top of the comments panel. That sends all the comments together and closes the version for feedback.
6. Run the quick start's `demo --next` command. Open **Compare** to see v1 and v2 with synchronized cameras, section plane, and part visibility. Open the original comment on v1 to restore its view and mark. The saved screenshot shows what you saw when you wrote the comment.

StlJam sends the original view and, for marked or measured geometry, a close-up with feature edges and separate part colors. With an active section, the close-up looks straight at the saved plane. A close-up can help locate mating surfaces. Use the editable CAD model to verify clearances.

For large assemblies, use the pushpin beside a part or group to add it to **Pinned**. Use its eye to show or hide the item, including the contents of a pinned group. Choose a pinned group's name to open it in the assembly tree. Click the pushpin again to remove it from **Pinned**. Pins are saved per project in the current browser and carry across versions when a part keeps its ID or a group keeps its path.

To comment on several whole parts together, leave them visible and choose **Comment on visible parts** in the comment form. Expand **Parts** to check the names, write the note, and choose **Add comment**. The comment keeps that set of parts even if you later show or hide others.

Drag the dotted handle to reorder pinned parts, or focus it and press the Up or Down arrow key. StlJam saves the order with your pins. Drag the right edge of the Parts panel to resize it, or focus the divider and use the Left and Right arrow keys. The width preference applies to all projects in the current browser.

An amber dot marks parts added or updated since the previous published version. **Isolate changed parts** frames the changed parts and opens a list. Click a name to frame and select that part in the assembly tree, or use its pushpin to add it to **Pinned**. **Restore previous view** restores the camera, section and visibility and keeps your selection highlighted in the tree. Changing visibility, camera or section manually keeps the current view and ends the isolation shortcut. Use the Parts undo and redo buttons to step through visibility changes. The Parts heading lists removals separately.

Use **Undo** and **Redo** in the Parts header to reverse visibility changes, pinning, and pinned order in the current version. The pushpin sits to the left of the part name and the visibility eye sits to its right.

Each new measurement shows its distance and the A and B part names in the comment composer and the saved comment. The agent also receives each endpoint's local point and surface normal. An endpoint on **Section** fill is identified in the comment context and labeled as a virtual surface for the agent. Pick actual model surfaces when you want the agent to identify the corresponding CAD faces.

Use **Paint** to drag with the left mouse button or a finger across the visible surfaces you want to mark, including across parts. Select **Erase** to remove paint with the same gesture. In every tool, right-drag orbits, Shift + right-drag pans, and the wheel zooms. **Undo last** reverses the latest stroke or erase. Press Esc to orbit again. For feedback about several locations, add more marks before writing your comment. StlJam numbers the marks in the order you add them and keeps them together. Use **Clear** to start again.

Reloading the review in the same browser restores your last view, including hidden parts, the camera, the section plane, and any comment you were composing.

StlJam assigns contrasting colors to nearby parts using their positions in the assembly. The Parts icons and section hatching use those colors. Textured surfaces keep their embedded appearance.

To run 0.1.11 directly from GitHub, use the release archive. Append `--next` to the same command for v2.

```sh
npx -y https://github.com/satang/stljam/releases/download/v0.1.11/satang2-stljam-0.1.11.tgz demo
```

## Review your own design

Follow [Connect an agent](../README.md#connect-an-agent) to use StlJam from Codex or Claude Code. Ask the agent to open a review from the editable CAD source, share the link, and wait for your feedback. For assemblies, exporting each part separately lets you hide or isolate it during review. See [Publish an assembly](../README.md#publish-an-assembly) for export formats and the manifest.

If the review shows **Agent listening**, the submitted batch goes straight to the waiting agent. If the agent has stopped waiting, choose **Copy message** below **Review submitted** and paste it into your agent chat. The message tells the agent which batch to retrieve. Use **Copy feedback** on a submitted round if you want its full text instead. The agent can apply the requested edits in the original CAD workspace and publish a revision to the same review link.

You can also review exported STL, 3MF, or self-contained GLB files using **Load models** in the browser. The editable source stays in your CAD workspace. Measurements in StlJam are based on the exported mesh. Check precise dimensions in CAD.

## Correct a submission or add more feedback

Open **Draw**. **Pencil** sketches on the active section plane. Without a section, the first pencil contact sets a camera-facing plane through the picked point, or through the orbit center if you start in empty space. Subsequent strokes from that angle share the plane, including portions outside the model. Use **Paint** to follow a surface. The light stroke has a dark outline. Right-drag to orbit and continue drawing, or use **Orbit** and select the tool again. An arrow with two free endpoints lies at orbit-center depth. One surface hit sets the depth of the free endpoint, and two hits define the actual 3D endpoints. Viewed end-on, a circled dot points toward you and a circled cross points away. Each comment can contain up to four views. Planar sketches remain visible as you rotate or reopen a comment. Earlier drawings retain their original saved views and captures.

Adding a comment keeps its points, regions, paint, measurements and strokes visible on that version. Points and regions in one comment share the color of its icon in the list. A region seen from behind uses a muted shade and a shorter dash. Use the eye on a comment to hide its marks, or the eye beside **Comments** (**Hide all annotations**) to hide them together. When switching versions, only hidden IDs that exist in the destination model carry over. A saved view for that version takes precedence. Select the comment to restore its camera and section. **Edit comment and drawing** lets you revise a draft. For feedback already sent, create a correction first.

Choose **Correct submission** to edit a copy of the latest round for the selected version. **Send correction** replaces that round. **Discard correction**, next to it, cancels the draft and keeps the original submission. If you remove every comment, **Withdraw previous submission** records a withdrawal. If the agent already received the original or a newer version is available, StlJam asks you to confirm before sending the correction. When a new version arrives while you are editing, use **Review vN** to inspect it and keep the draft on the older version.

Choose **Add more feedback** to open a blank draft. **Send additional feedback** adds a separate round for the geometry you reviewed. The agent can finish its current revision, then check the new notes against the latest CAD and address anything still pending. **Agent received feedback** means the agent fetched the batch. When it reports the start of a revision, StlJam shows which version it started preparing.

## Inspiration

StlJam grew out of [FrameJam](https://github.com/moritzkremb/framejam), a project by [Moritz Kremb](https://github.com/moritzkremb) for reviewing video with an AI agent. StlJam brings that same cycle of preview, feedback, and revision to 3D design.
