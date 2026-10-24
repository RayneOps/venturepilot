"""Meetings schema re-exports (full schemas live in routers/meetings.py for colocation)."""
from ..routers.meetings import MeetingCreate, MeetingResponse, ActionItemCreate, ActionItemResponse

__all__ = ["MeetingCreate", "MeetingResponse", "ActionItemCreate", "ActionItemResponse"]
