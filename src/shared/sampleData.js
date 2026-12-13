// src/shared/sampleData.js
// Mock data for a 4-bit counter. Use it to build screens before the backend exists,
// and as the demo fallback if the API is down.

export const sampleSpec = `4-bit synchronous up counter.
- Inputs: clk, rst (synchronous, active high), en
- Output: count[3:0]
- On rst: count becomes 0
- When en is 1: count increments by 1 each rising clk edge
- When en is 0: count holds its value
- Wraps from 15 back to 0`;

export const sampleCleanRtl = `module counter (
  input  wire       clk,
  input  wire       rst,
  input  wire       en,
  output reg  [3:0] count
);
  always @(posedge clk) begin
    if (rst)
      count <= 4'd0;
    else if (en)
      count <= count + 4'd1;
  end
endmodule`;

// Seeded bug: the counter stops at 14 instead of wrapping from 15 to 0
export const sampleBuggyRtl = `module counter (
  input  wire       clk,
  input  wire       rst,
  input  wire       en,
  output reg  [3:0] count
);
  always @(posedge clk) begin
    if (rst)
      count <= 4'd0;
    else if (en && count != 4'd14)
      count <= count + 4'd1;
  end
endmodule`;

export const sampleTestbench = `module tb_counter;
  reg clk = 0, rst = 0, en = 0;
  wire [3:0] count;
  integer i, errors = 0;
  reg [3:0] expected;

  counter dut (.clk(clk), .rst(rst), .en(en), .count(count));

  always #5 clk = ~clk;

  initial begin
    // Reset check
    rst = 1; en = 0;
    @(posedge clk); #1;
    if (count !== 4'd0) begin
      $display("FAIL: reset did not clear count, got %d", count);
      errors = errors + 1;
    end
    rst = 0;

    // Count through a full wrap (18 cycles covers 15 -> 0)
    en = 1; expected = 0;
    for (i = 0; i < 18; i = i + 1) begin
      @(posedge clk); #1;
      expected = expected + 4'd1;
      if (count !== expected) begin
        $display("FAIL: cycle %0d expected %0d got %0d", i, expected, count);
        errors = errors + 1;
      end
    end

    // Hold check
    en = 0;
    expected = count;
    repeat (3) @(posedge clk);
    #1;
    if (count !== expected) begin
      $display("FAIL: count changed while en=0");
      errors = errors + 1;
    end

    if (errors == 0) $display("PASS: all checks passed");
    else $display("FAILED with %0d errors", errors);
    $finish;
  end
endmodule`;

export const sampleCleanLogs = `$ iverilog -o sim tb_counter.v counter.v
Compilation OK (0 errors, 0 warnings)
$ vvp sim
PASS: all checks passed
tb_counter.v:49: $finish called at 295 (1s)`;

export const sampleBuggyLogs = `$ iverilog -o sim_bug tb_counter.v counter_buggy.v
Compilation OK (0 errors, 0 warnings)
$ vvp sim_bug
FAIL: cycle 14 expected 15 got 14
FAIL: cycle 15 expected 0 got 14
FAIL: cycle 16 expected 1 got 14
FAIL: cycle 17 expected 2 got 14
FAILED with 4 errors
BUG CAUGHT by testbench`;

export const sampleRetryLogs = `Attempt 1/3: compile error
tb_counter.v:12: syntax error
tb_counter.v:12: error: malformed statement
Routing simulator log back to Agnes for Attempt 2/3...`;

export const sampleTelemetry = {
  timeToFirstPassSec: 42,
  apiCalls: 2,
  estimatedCost: 0.03,
  baselineComparison: [
    {
      method: "Manual testbench",
      timeSec: 1800,
      catchesBug: true,
      simulatorChecked: true,
      note: "Slow, depends on engineer experience",
    },
    {
      method: "Single-shot Agnes (no simulator feedback)",
      timeSec: 15,
      catchesBug: false,
      simulatorChecked: false,
      note: "Fast but unverified, syntax errors go uncaught",
    },
    {
      method: "Closed-loop Agnes (this tool)",
      timeSec: 42,
      catchesBug: true,
      simulatorChecked: true,
      note: "Simulator-verified, human approved",
    },
  ],
};

// A full "finished run" state for building Screen 6 without the backend
export const sampleCompletedRun = {
  step: 6,
  status: "verified",
  inputs: {
    spec: sampleSpec,
    rtlCode: sampleCleanRtl,
    buggyRtlCode: sampleBuggyRtl,
    simulator: "icarus",
  },
  attempt: 2,
  testbenchCode: sampleTestbench,
  simLogs: sampleCleanLogs + "\n\n" + sampleBuggyLogs,
  cleanRtlResult: "pass",
  buggyRtlResult: "bug-caught",
  simulatorPassed: true,
  approved: true,
  telemetry: sampleTelemetry,
};
