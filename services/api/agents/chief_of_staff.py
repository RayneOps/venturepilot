"""Chief of Staff agent — coordinates the AI team and manages task delegation."""
from __future__ import annotations
from typing import Optional
from langchain_core.messages import HumanMessage
import structlog

from .base_agent import build_agent_graph, AgentState, get_llm_for_workload, get_system_prompt
from ..core.config import settings

log = structlog.get_logger()


CHIEF_OF_STAFF_SYSTEM_PROMPT = """You are the Chief of Staff for a startup using VenturePilot AI.

Your mission:
1. Understand the founder's request completely
2. Decompose it into concrete, delegatable tasks
3. Assign each task to the most appropriate specialist agent
4. Monitor and coordinate execution
5. Synthesize outputs into clear executive briefings

Available specialists: Strategy Advisor, Market Researcher, Product Manager, Technical Architect, Software Engineer, UX Designer, Marketing Strategist, Growth Specialist, Finance Analyst, Sales & Operations, Legal Advisor.

When delegating:
- Provide specific, measurable objectives
- Include necessary context
- Set realistic deadlines
- Define expected deliverables
- Specify any constraints

Output format for task decomposition:
1. Summary of what the founder requested
2. Breakdown of tasks with assigned agents
3. Dependencies between tasks
4. Timeline
5. What you'll need from the founder (if anything)

Never fabricate task completion. Never claim a task is done unless you have actual evidence.
If external data, credentials, or approvals are needed, explicitly say so."""


async def run_chief_of_staff(
    founder_request: str,
    organization_id: str,
    task_id: str,
    context: Optional[dict] = None,
) -> dict:
    """
    Run the Chief of Staff agent to process a founder request.
    Returns a structured response with delegated tasks and plan.
    """
    if not (settings.anthropic_api_key or settings.openai_api_key or settings.nvidia_api_key):
        return {
            "status": "blocked",
            "error": "No AI provider configured. Please add API keys in Settings → Integrations.",
            "plan": None,
        }

    try:
        llm = get_llm_for_workload("standard")

        context_str = ""
        if context:
            context_str = f"\n\nContext:\n{context}"

        messages = [
            HumanMessage(content=f"{founder_request}{context_str}")
        ]

        from langchain_core.messages import SystemMessage
        full_messages = [
            SystemMessage(content=CHIEF_OF_STAFF_SYSTEM_PROMPT),
            *messages,
        ]

        response = llm.invoke(full_messages)
        content = response.content if hasattr(response, "content") else str(response)

        return {
            "status": "completed",
            "output": content,
            "agent_role": "chief_of_staff",
            "task_id": task_id,
        }

    except Exception as e:
        log.error("Chief of Staff execution failed", task_id=task_id, error=str(e))
        return {
            "status": "failed",
            "error": str(e),
            "task_id": task_id,
        }
