// The installer needs ffmpeg.exe, also when it is built from Linux/WSL.
const { accessSync, existsSync } = require('node:fs')
const { execFileSync } = require('node:child_process')

process.env.npm_config_platform = 'win32'
process.env.npm_config_arch = 'x64'
const binary = require('ffmpeg-static')
if (!existsSync(binary)) {
  const install = require.resolve('ffmpeg-static/install.js')
  execFileSync(process.execPath, [install], { stdio: 'inherit' })
}
accessSync(binary)
