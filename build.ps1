# 用法：powershell -ExecutionPolicy Bypass -File build.ps1
# 用同一份 src 代码生成 .user.js 和浏览器扩展。
# 注意：本文件要保存为“带 BOM 的 UTF-8”，否则 Windows PowerShell 会读错中文。

$ErrorActionPreference = "Stop"

$outputFolder = Join-Path $PSScriptRoot "dist"
$extensionOutputFolder = Join-Path $outputFolder "extension"
$utf8WithoutBom = New-Object System.Text.UTF8Encoding($false)

function Read-ProjectFile([string]$relativePath) {
    return [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot $relativePath), $utf8WithoutBom)
}

function Write-OutputFile([string]$fullPath, [string]$text) {
    [System.IO.File]::WriteAllText($fullPath, $text, $utf8WithoutBom)
}

$userscriptHeader = Read-ProjectFile "src/userscript-header.txt"
$manifestText = Read-ProjectFile "extension/manifest.json"

# 版本号只写在 manifest.json 里，两个平台共用。
$manifest = ConvertFrom-Json $manifestText
$version = $manifest.version
# 要包含哪些代码文件、按什么顺序，也以 manifest.json 为准。
$codeFileNames = $manifest.content_scripts[0].js
$userscriptCode = $userscriptHeader.Replace("{{VERSION}}", $version)

New-Item -ItemType Directory -Force $extensionOutputFolder | Out-Null
# 先清除上次生成的扩展文件，避免留下已经删除的旧代码。
Get-ChildItem $extensionOutputFolder -File | Remove-Item
foreach ($codeFileName in $codeFileNames) {
    $code = Read-ProjectFile "src/$codeFileName"
    $userscriptCode += "`n" + $code
    Write-OutputFile (Join-Path $extensionOutputFolder $codeFileName) $code
}
Write-OutputFile (Join-Path $outputFolder "lecture-canvas.user.js") $userscriptCode
# extension 文件夹里的文件只用于电脑扩展，原样复制。
foreach ($extensionFile in Get-ChildItem (Join-Path $PSScriptRoot "extension") -File) {
    Copy-Item $extensionFile.FullName (Join-Path $extensionOutputFolder $extensionFile.Name)
}

Write-Output "已生成 lecture-canvas $version"
