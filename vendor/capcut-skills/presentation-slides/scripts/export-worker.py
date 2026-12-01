"""Run the vendored exporter with graceful browser cleanup on cancellation."""
import asyncio
import json
import signal
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "references" / "capture-html" / "scripts"))
import capture


class LocalCapturer(capture.Capturer):
    """Expose progress from actual completed pages without changing the vendored converter."""

    def selected_export_entries(self, entries):
        """Record the selected page count when the SDK descriptor has been read."""
        selected = super().selected_export_entries(entries)
        self.local_export_total = len(selected)
        self.local_export_done = 0
        self.report_progress()
        return selected

    def report_progress(self):
        """Reserve packaging and validation progress until the parent verifies the final file."""
        total = getattr(self, "local_export_total", 0)
        done = getattr(self, "local_export_done", 0)
        value = 5 + int(90 * done / total) if total else 0
        print("[local_export_progress] " + json.dumps({"progress": min(95, value)}), file=sys.stderr, flush=True)

    async def run_export_entry(self, index, entry, tab=None):
        """Advance PNG/PPTX progress only after the selected page has actually converted."""
        result = await super().run_export_entry(index, entry, tab)
        if not result.get("error"):
            self.local_export_done += 1
            self.report_progress()
        return result

    async def run_native_pdf_export_entry(self, index, entry):
        """Advance native PDF progress only after a page's print fragment exists."""
        result = await super().run_native_pdf_export_entry(index, entry)
        if not result.get("error"):
            self.local_export_done += 1
            self.report_progress()
        return result


capture.Capturer = LocalCapturer


async def run():
    """Cancel the capture task so its browser context is closed before exiting."""
    # The sandbox normally creates this delivery root before invoking capture.
    # The local adapter owns that setup; keep the vendored engine unchanged.
    output = Path(sys.argv[sys.argv.index("--output") + 1])
    (output / "exports").mkdir(parents=True, exist_ok=True)
    task = asyncio.create_task(capture.main())
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGTERM, signal.SIGINT):
        try:
            loop.add_signal_handler(sig, task.cancel)
        except (NotImplementedError, RuntimeError):
            pass
    try:
        return await task
    except asyncio.CancelledError:
        return 130


if __name__ == "__main__":
    raise SystemExit(asyncio.run(run()))
