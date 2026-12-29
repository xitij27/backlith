// SPDX-License-Identifier: GPL-3.0-or-later
//! The whole way an AI agent's call takes on Windows: `backlith.exe --mcp`
//! started as the agent's app does, the pipe, and a Backlith on the pretend
//! desktop at the other end. Touches neither the real desktop nor its data.
#![cfg(windows)]

use std::io::{BufRead, BufReader, Write};
use std::process::{Command, Stdio};
use std::sync::Arc;

use backlith_app::agents::listen;
use backlith_app::core::AppCore;
use backlith_app::desktop::fake::FakeDesktop;
use backlith_sources::MemoryStore;
use serde_json::{json, Value};

/// Sends the messages to a new `backlith.exe --mcp` and returns its answers, one for each message with an id.
fn talk(user: &str, messages: &[Value]) -> Vec<Value> {
    let mut agent = Command::new(env!("CARGO_BIN_EXE_backlith")).arg("--mcp").env("USERNAME", user).stdin(Stdio::piped()).stdout(Stdio::piped()).spawn().unwrap();
    let (mut input, mut output) = (agent.stdin.take().unwrap(), BufReader::new(agent.stdout.take().unwrap()));
    let mut answers = Vec::new();
    for message in messages {
        writeln!(input, "{message}").unwrap();
        if message.get("id").is_some() {
            let mut line = String::new();
            output.read_line(&mut line).unwrap();
            answers.push(serde_json::from_str(&line).unwrap());
        }
    }
    // Closing its input is how an app ends it.
    drop(input);
    assert!(agent.wait().unwrap().success());
    answers
}

fn tool(id: u32, name: &str, args: Value) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "method": "tools/call", "params": { "name": name, "arguments": args } })
}
fn text(answer: &Value) -> &str {
    answer["result"]["content"][0]["text"].as_str().unwrap_or_else(|| panic!("{answer}"))
}

#[test]
fn an_agents_calls_reach_the_running_backlith_one_after_another() {
    let dir = tempfile::tempdir().unwrap();
    let core = Arc::new(AppCore::new(Arc::new(FakeDesktop::new(None)), Arc::new(MemoryStore::default()), dir.path().join("data")).unwrap());
    core.save_layout(core.settings().layout).unwrap();
    core.apply_layout().unwrap();
    let user = format!("backlith-test-{}", std::process::id());
    let runtime = tokio::runtime::Builder::new_multi_thread().enable_all().build().unwrap();
    let served = core.clone();
    let pipe = format!(r"\\.\pipe\backlith-{user}");
    runtime.spawn(async move { listen(&pipe, served, || false).await });
    std::thread::sleep(std::time::Duration::from_millis(300));

    let answers = talk(
        &user,
        &[
            json!({ "jsonrpc": "2.0", "id": 1, "method": "initialize", "params": { "protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": { "name": "t", "version": "1" } } }),
            json!({ "jsonrpc": "2.0", "method": "notifications/initialized" }),
            json!({ "jsonrpc": "2.0", "id": 2, "method": "tools/list" }),
            tool(3, "add_board", json!({ "name": "Haushalt 🧺" })),
            tool(4, "change_cards", json!({ "board": "Haushalt 🧺", "put": [{ "text": "Wäsche “heute”", "column": "To do" }] })),
            tool(5, "change_cards", json!({ "board": "Küche", "put": [] })),
        ],
    );
    assert_eq!(answers[1]["result"]["tools"].as_array().unwrap().len(), 8);
    assert!(text(&answers[2]).starts_with("Added the board “Haushalt 🧺”."), "{}", answers[2]);
    assert!(text(&answers[4]).contains("The boards are: Haushalt 🧺."));
    assert_eq!(answers[4]["result"]["isError"], true);

    // Several agents at once: each call is answered, and none overwrites another's.
    std::thread::scope(|s| {
        for n in 0..6 {
            let user = &user;
            s.spawn(move || {
                let added = talk(user, &[tool(1, "change_cards", json!({ "board": "Haushalt 🧺", "put": [{ "text": format!("Card {n}"), "column": "Doing" }] }))]);
                assert!(text(&added[0]).starts_with("Saved Haushalt"), "{}", added[0]);
            });
        }
    });
    let overview: Value = serde_json::from_str(text(&talk(&user, &[tool(1, "get_overview", json!({}))])[0])).unwrap();
    let columns = &overview["boards"][0]["columns"];
    assert_eq!((&columns[0]["cards"], columns[1]["cards"].as_array().unwrap().len()), (&json!(["Wäsche “heute”"]), 6));
}

#[test]
fn without_a_running_backlith_the_agent_is_told_so_and_still_gets_the_tools() {
    let answers = talk("backlith-test-nobody", &[json!({ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }), tool(2, "get_overview", json!({}))]);
    assert!(answers[0]["result"]["tools"].is_array());
    assert_eq!(answers[1]["result"]["isError"], true);
    assert!(text(&answers[1]).starts_with("Backlith isn't running"));
}
