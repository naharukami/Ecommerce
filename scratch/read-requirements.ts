import fs from "fs";

const logPath = "C:\\Users\\jerom\\.gemini\\antigravity\\brain\\21ea9150-f9f3-4c2f-a509-0faeb0cf313c\\.system_generated\\logs\\transcript.jsonl";
const data = fs.readFileSync(logPath, "utf-8");
const lines = data.split("\n");
const firstStep = JSON.parse(lines[0]);
console.log(firstStep.content);
