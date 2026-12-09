import logging
from pathlib import Path
from uuid import UUID

from settings import BACKEND_DIR, ReportFileSettings

logger = logging.getLogger(__name__)


class ReportFiles:
    def __init__(self, settings: ReportFileSettings):
        self.directory = BACKEND_DIR / settings.praxis_reports_dir

    def path(self, job_id: UUID, run_id: UUID) -> Path:
        return self.directory / f"{job_id}-{run_id}.pdf"

    @staticmethod
    def remove(path: Path) -> None:
        try:
            path.unlink(missing_ok=True)
        except OSError as error:
            logger.warning("Could not remove a report file (%s).", type(error).__name__)

    def prune(self, job_id: UUID, *, keep: Path | None = None) -> None:
        for path in self.directory.glob(f"{job_id}-*.pdf"):
            if path != keep:
                self.remove(path)
