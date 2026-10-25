"""Base agent implementation with LangGraph state machine."""
from __future__ import annotations
from typing import TypedDict, Annotated, Optional, Any
from datetime import datetime, timezone
import operator
import structlog

from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage, AIMessage
from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver

from ..core.config import settings
from ..lib.agent_definitions import AGENT_DEFINITIONS

log = structlog.get_logger()


class AgentState(TypedDict):
    """Shared state for all agent workflows."""
    messages: Annotated[list[BaseMessage], operator.add]
    task_id: str
    organization_id: str
    agent_role: str
    agent_name: str
    tool_calls_made: int
    max_tool_calls: int
    budget_used_usd: float
    budget_limit_usd: float
    delegation_depth: int
    max_delegation_depth: int
    status: str  # running, completed, failed, waiting_approval
    output: Optional[str]
    citations: list[dict]
    error: Optional[str]
    checkpoint: Optional[dict]


NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1"
NVIDIA_MODELS = {
    "fast": "meta/llama-3.2-11b-vision-instruct",
    "standard": "meta/llama-3.2-11b-vision-instruct",
    "deep": "meta/llama-3.2-90b-vision-instruct",
}


def get_llm_for_workload(workload: str, provider_override: Optional[str] = None):
    """Get the appropriate LLM based on workload type."""
    from langchain_anthropic import ChatAnthropic
    from langchain_openai import ChatOpenAI

    if workload == "fast":
        if settings.anthropic_api_key:
            return ChatAnthropic(model="claude-haiku-5-5", api_key=settings.anthropic_api_key)
        if settings.openai_api_key:
            return ChatOpenAI(model="gpt-4o-mini", api_key=settings.openai_api_key)
    elif workload == "deep":
        if settings.anthropic_api_key:
            return ChatAnthropic(model="claude-opus-5-5", api_key=settings.anthropic_api_key)
        if settings.openai_api_key:
            return ChatOpenAI(model="gpt-4o", api_key=settings.openai_api_key)
    else:  # standard
        if settings.anthropic_api_key:
            return ChatAnthropic(model="claude-sonnet-5-5", api_key=settings.anthropic_api_key)
        if settings.openai_api_key:
            return ChatOpenAI(model="gpt-4o", api_key=settings.openai_api_key)

    # NVIDIA NIM exposes an OpenAI-compatible endpoint, so it reuses ChatOpenAI
    # with a different base_url rather than needing its own client library.
    if settings.nvidia_api_key:
        return ChatOpenAI(
            model=NVIDIA_MODELS.get(workload, NVIDIA_MODELS["standard"]),
            api_key=settings.nvidia_api_key,
            base_url=NVIDIA_BASE_URL,
        )

    raise RuntimeError(
        "No AI provider configured. Add ANTHROPIC_API_KEY, OPENAI_API_KEY, or NVIDIA_API_KEY to .env"
    )


SYSTEM_PROMPTS = {
    "chief_of_staff": """You are the Chief of Staff for a startup. Your role is to:
1. Understand the founder's request thoroughly
2. Break it down into actionable, specific tasks
3. Identify which specialist agent should handle each task
4. Coordinate execution and monitor progress
5. Synthesize results into executive briefings

Always be specific, actionable, and honest about what you can and cannot do.
Never fabricate task progress or research findings.
When a task requires external approvals, clearly state what approval is needed and why.""",

    "market_research": """You are a Market Research specialist. Your role is to:
1. Conduct thorough, evidence-based market research
2. Identify and verify competitor information from public sources
3. Analyze market trends with supporting evidence
4. Clearly distinguish between verified facts and assumptions
5. Cite all sources with URLs and retrieval dates

Never present assumptions as facts.
Always note data freshness and source credibility.
If you cannot verify a claim, explicitly state it is unverified.""",

    "finance_analyst": """You are a Finance Analyst. Your role is to:
1. Build rigorous financial models with clear assumptions
2. Create realistic revenue forecasts with stated methodology
3. Analyze pricing strategies with supporting data
4. Calculate unit economics accurately
5. Present multiple scenarios (base, optimistic, pessimistic)

Always state your assumptions explicitly.
Never present projections as guarantees.
Flag any data limitations that affect your analysis.""",
}

DEFAULT_SYSTEM_PROMPT = """You are a specialized AI agent in the VenturePilot AI platform.
Complete your assigned task thoroughly and accurately.
Never fabricate information or claim completion without delivering actual work.
Cite sources when making factual claims.
Identify and communicate any blockers or limitations."""


def get_system_prompt(role: str, custom_override: Optional[str] = None) -> str:
    if custom_override:
        return custom_override
    return SYSTEM_PROMPTS.get(role, DEFAULT_SYSTEM_PROMPT)


def build_agent_graph(
    role: str,
    organization_id: str,
    task_id: str,
    tools: list = None,
    system_prompt_override: Optional[str] = None,
    max_tool_calls: int = 25,
    budget_usd: float = 10.0,
) -> Any:
    """Build a LangGraph workflow for a specific agent role.

    Returns a *compiled* graph (the result of `.compile()`), since only a
    compiled graph exposes `.ainvoke()`/`.invoke()`.
    """
    definition = next((d for d in AGENT_DEFINITIONS if d["role"] == role), None)
    if not definition:
        raise ValueError(f"Unknown agent role: {role}")

    workload = definition.get("model_workload", "standard")
    system_prompt = get_system_prompt(role, system_prompt_override)

    def think(state: AgentState) -> dict:
        """Main agent reasoning step."""
        if state["tool_calls_made"] >= state["max_tool_calls"]:
            return {
                "status": "failed",
                "error": f"Exceeded maximum tool calls ({state['max_tool_calls']})",
            }
        if state["budget_used_usd"] >= state["budget_limit_usd"]:
            return {
                "status": "waiting_approval",
                "error": "Budget limit reached — approval required to continue",
            }

        try:
            llm = get_llm_for_workload(workload)
            messages = [SystemMessage(content=system_prompt)] + state["messages"]

            if tools:
                llm_with_tools = llm.bind_tools(tools)
                response = llm_with_tools.invoke(messages)
            else:
                response = llm.invoke(messages)

            new_messages = [response]
            output = response.content if hasattr(response, "content") else str(response)

            return {
                "messages": new_messages,
                "output": output,
                "status": "completed",
            }
        except Exception as e:
            log.error("Agent reasoning failed", role=role, task_id=task_id, error=str(e))
            return {
                "status": "failed",
                "error": f"Agent execution error: {str(e)}",
            }

    def should_continue(state: AgentState) -> str:
        if state["status"] in ("failed", "completed", "waiting_approval"):
            return END
        return "think"

    workflow = StateGraph(AgentState)
    workflow.add_node("think", think)
    workflow.set_entry_point("think")
    workflow.add_conditional_edges("think", should_continue)

    return workflow.compile()
