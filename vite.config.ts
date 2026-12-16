import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { spawn, ChildProcess } from 'child_process';
import { buildPythonTracerScript } from './src/execution/pythonTracer';

// Active non-isolated Python child process reference
let activePyProcess: ChildProcess | null = null;

function pythonExecutionPlugin() {
  const executeHandler = (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Method Not Allowed' }));
      return;
    }

    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk.toString();
      if (body.length > 500000) {
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const userCode = payload.code || '';
        const stdinInput = payload.stdin || '';
        const executionId = payload.executionId || `exec_${Date.now()}`;
        const isIsolated = payload.isolated === true;
        const startTime = Date.now();

        // Cancel any previous running non-isolated Python process immediately
        if (!isIsolated && activePyProcess) {
          try {
            activePyProcess.kill();
          } catch {}
          activePyProcess = null;
        }

        if (!userCode.trim()) {
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              executionId,
              success: true,
              stdout: '',
              stderr: '',
              exitCode: 0,
              executionTimeMs: 0,
              variables: {},
              trace: [],
              detectedStructure: 'none'
            })
          );
          return;
        }

        const runnerScript = buildPythonTracerScript(userCode, stdinInput, executionId, 400);

        const pyProcess = spawn('python', ['-u', '-'], {
          timeout: 6000,
          windowsHide: true
        });
        if (!isIsolated) {
          activePyProcess = pyProcess;
        }
        pyProcess.stdin.on('error', () => {});
        try {
          pyProcess.stdin.write(runnerScript);
          pyProcess.stdin.end();
        } catch {}

        let jsonOutput = '';
        let rawStderr = '';
        let isTimedOut = false;

        const timer = setTimeout(() => {
          isTimedOut = true;
          try {
            pyProcess.kill();
          } catch {}
        }, 5000);

        pyProcess.stdout.on('data', (data) => {
          if (jsonOutput.length < 2000000) {
            jsonOutput += data.toString();
          }
        });

        pyProcess.stderr.on('data', (data) => {
          if (rawStderr.length < 200000) {
            rawStderr += data.toString();
          }
        });

        pyProcess.on('error', (err) => {
          clearTimeout(timer);
          if (activePyProcess === pyProcess) activePyProcess = null;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              executionId,
              success: false,
              stdout: '',
              stderr: `Failed to execute python: ${err.message}`,
              exitCode: 1,
              executionTimeMs: Date.now() - startTime,
              error: {
                line: 1,
                type: 'SystemError',
                what: err.message,
                why: 'Python runtime was not accessible on system path.',
                howToFix: 'Ensure Python is installed and accessible.'
              }
            })
          );
        });

        pyProcess.on('close', (code, signal) => {
          clearTimeout(timer);
          if (activePyProcess === pyProcess) activePyProcess = null;
          const executionTimeMs = Date.now() - startTime;

          if (isTimedOut || signal === 'SIGTERM') {
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                executionId,
                success: false,
                stdout: '',
                stderr: 'EXECUTION STOPPED: Time limit exceeded (5.0s timeout).\nPossible infinite loop in code.',
                exitCode: 124,
                executionTimeMs,
                error: {
                  type: 'TimeoutError',
                  what: 'Time limit exceeded (5.0s)',
                  line: 1,
                  why: 'The program took longer than 5.0 seconds to execute.',
                  howToFix: 'Ensure loops have reachable termination conditions and no infinite recursion.'
                }
              })
            );
            return;
          }

          try {
            const lines = jsonOutput.trim().split('\n');
            const lastJsonLine = lines[lines.length - 1];
            const parsed = JSON.parse(lastJsonLine);
            parsed.executionTimeMs = executionTimeMs;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(parsed));
          } catch {
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                executionId,
                success: false,
                stdout: jsonOutput,
                stderr: rawStderr || 'Execution error encountered.',
                exitCode: code ?? 1,
                executionTimeMs,
                error: {
                  line: 1,
                  type: 'ExecutionError',
                  what: rawStderr.trim() || 'Execution terminated with error',
                  why: 'Python failed to execute user code.',
                  howToFix: 'Check syntax and variable declarations in editor.'
                }
              })
            );
          }
        });
      } catch (err: any) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: err.message }));
      }
    });
  };

  const benchmarkHandler = (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Method Not Allowed' }));
      return;
    }

    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk.toString();
      if (body.length > 50000) {
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const pyProcess = spawn('python', ['src/execution/benchmarkRunner.py'], {
          timeout: 15000,
          windowsHide: true
        });

        let jsonOutput = '';
        let rawStderr = '';

        pyProcess.stdin.on('error', () => {});
        try {
          pyProcess.stdin.write(body || '{}');
          pyProcess.stdin.end();
        } catch {}

        pyProcess.stdout.on('data', (data) => {
          jsonOutput += data.toString();
        });

        pyProcess.stderr.on('data', (data) => {
          rawStderr += data.toString();
        });

        pyProcess.on('close', (code) => {
          res.setHeader('Content-Type', 'application/json');
          try {
            const parsed = JSON.parse(jsonOutput);
            res.end(JSON.stringify(parsed));
          } catch {
            res.statusCode = 500;
            res.end(
              JSON.stringify({
                success: false,
                error: rawStderr || 'Failed to parse benchmark runner output',
                raw: jsonOutput
              })
            );
          }
        });

        pyProcess.on('error', (err) => {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: err.message }));
        });
      } catch (err: any) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
  };

  return {
    name: 'python-execution-api',
    configureServer(server: any) {
      server.middlewares.use('/api/execute', executeHandler);
      server.middlewares.use('/api/benchmark', benchmarkHandler);
    },
    configurePreviewServer(server: any) {
      server.middlewares.use('/api/execute', executeHandler);
      server.middlewares.use('/api/benchmark', benchmarkHandler);
    }
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), pythonExecutionPlugin()],
  server: {
    port: 3000,
    open: false
  },
  preview: {
    port: 3000
  }
});
