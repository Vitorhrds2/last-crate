# Dispatch replay

Open `docs/index.html` in your browser, even offline. Switch languages at the top. Append `?lang=pt#ZN-613` to open the product mismatch in Portuguese.

Each switch moves between two real rows of the original synthetic batch. The number comes from the recorded local Spark response. The browser runs the original decision function on the selected row. The added English translations are for readers only. They never enter the decision function or the model input. The replay makes no API calls and cannot authorize shipments.

From the repository root, run `node demo/build.mjs` with Node 26 to regenerate the page after a template change. The build checks the frozen files and compares the original response with the decision log and answer key before inserting the data and the host function in the page. Only the generated page and an empty .nojekyll file belong in docs.

Run `python3 demo/verify.py` with Python Playwright and Chrome installed. The test opens the local file offline in two languages at four viewport widths, checks all 12 decisions, toggles all three pairs by keyboard, checks horizontal fit and exercises direct links. Pass an existing output directory to retain screenshots. The model weights are unnecessary for both steps.
