"""Reproduce the token comparison shown on the Preflight landing page.

Run with PREFLIGHT_OFFLINE=1 and the Preflight 0.45.0 wheel installed.
The tokenizer vocabulary may be downloaded on the first run.
"""

import json
import socket
from importlib.metadata import version
from unittest.mock import patch

import tiktoken

from preflight import compress
from preflight.tokenizers import get_tokenizer

MODEL = "gpt-4o"


def reject_network(*args, **kwargs):
    raise AssertionError("The compression sample must run entirely offline")


def sample_messages():
    log = "\n".join(f"INFO step {i} ok" for i in range(3000))
    log += "\nFATAL disk full"
    return [
        {"role": "user", "content": "What failed?"},
        {
            "role": "assistant",
            "content": None,
            "tool_calls": [
                {
                    "id": "c1",
                    "type": "function",
                    "function": {"name": "logs", "arguments": "{}"},
                }
            ],
        },
        {"role": "tool", "tool_call_id": "c1", "content": log},
    ]



def main():
    # Cache the provider's public tokenizer vocabulary before enforcing offline execution.
    encoding = tiktoken.encoding_for_model(MODEL)
    with patch.object(socket.socket, "connect", reject_network), patch.object(
        socket.socket, "connect_ex", reject_network
    ):
        tokenizer = get_tokenizer(MODEL)
        messages = sample_messages()
        result = compress(messages, model=MODEL)

    assert result.tokens_before > result.tokens_after > 0
    assert "FATAL disk full" in str(result.messages)
    assert type(tokenizer).__name__ == "TiktokenCounter"
    print(
        json.dumps(
            {
                "preflight": version("preflight-context"),
                "model": MODEL,
                "tokenizer": encoding.name,
                "input_lines": len(messages[-1]["content"].splitlines()),
                "tokens_before": result.tokens_before,
                "tokens_after": result.tokens_after,
                "tokens_saved": result.tokens_saved,
                "percent_saved": round(100 * result.compression_ratio, 2),
                "transforms": result.transforms_applied,
                "before_excerpt": messages[-1]["content"].splitlines()[-4:],
                "after_excerpt": result.messages[-1]["content"].splitlines()[-12:],
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
