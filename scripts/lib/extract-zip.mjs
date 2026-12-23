// Shared unzip step for the sidecar fetch scripts (fetch-ffmpeg,
// fetch-whisper, fetch-onnxruntime).
//
// NOT `tar`: Git Bash puts GNU tar first in PATH and it reads neither zip
// archives nor "C:\" paths. Windows PowerShell's Expand-Archive is always
// present on Windows (and on GitHub's windows runners); unzip covers the rest.
import { execFileSync } from "node:child_process";

/**
 * Extract `zipName` into `destName`, both plain names relative to `cwd`.
 * Throws if extraction fails.
 */
export function extractZip(zipName, destName, cwd) {
  if (process.platform !== "win32") {
    execFileSync("unzip", ["-q", zipName, "-d", destName], { cwd });
    return;
  }
  // `powershell` is Windows PowerShell 5.1. Started from a PowerShell 7 shell
  // (the GitHub runners' default) it inherits 7's PSModulePath and loads 7's
  // Archive module, which calls a .NET overload 5.1 does not have. Without
  // the variable, 5.1 falls back to its own module path.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => key.toLowerCase() !== "psmodulepath"),
  );
  execFileSync(
    "powershell",
    [
      "-NoProfile",
      "-Command",
      // Stop: otherwise a failed extraction can still exit 0 and only surface
      // later as a missing file.
      `$ErrorActionPreference = 'Stop'; Expand-Archive -Path '${zipName}' -DestinationPath '${destName}' -Force`,
    ],
    { cwd, env },
  );
}
