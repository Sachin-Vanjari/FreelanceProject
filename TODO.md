# TODO - PDF receipt generation fix

- [x] Step 1: Update `client/src/pages/ReceiptsPage.jsx` to use a stable `useRef()` for the receipt preview DOM.
- [x] Step 2: Ensure the only PDF generator captures ONLY that preview DOM via `html2canvas` + `jsPDF`.
- [x] Step 3: Add a robust “fresh render” wait (double `requestAnimationFrame` + small micro-delay) before calling `html2canvas`.
- [x] Step 4: Ensure every download trigger (auto-download after generate, preview download button, and table download) uses the same generator.
- [x] Step 5: Remove any dead/unused code around PDF generation (e.g., unused `previewKey`).
- [x] Step 6: Re-run repo search for old manual jsPDF drawing patterns (`doc.text`, `doc.rect`, `doc.line`, `roundedRect`) and ensure none remain.
- [ ] Step 7: Manual validation: generate multiple receipts and confirm preview vs downloaded PDFs are identical.



