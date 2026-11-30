[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [uri]$SiteUrl
)

$ErrorActionPreference = 'Stop'

if (-not $SiteUrl.IsAbsoluteUri -or $SiteUrl.Scheme -ne 'https' -or
    $SiteUrl.PathAndQuery -ne '/' -or $SiteUrl.Fragment -or $SiteUrl.UserInfo) {
    throw 'SiteUrl must be the public HTTPS origin, such as https://eldercare.example.com.'
}

$origin = $SiteUrl.GetLeftPart([UriPartial]::Authority)
$projectDirectory = Join-Path $PSScriptRoot 'project'
$configFile = Join-Path $projectDirectory 'twa-manifest.json'
$apkFile = Join-Path $projectDirectory 'app-release-signed.apk'
$npx = (Get-Command npx.cmd -ErrorAction Stop).Source

function Invoke-Bubblewrap {
    & $npx --yes --package=@bubblewrap/cli@1.24.1 -- bubblewrap @args
    if ($LASTEXITCODE -ne 0) {
        throw "Bubblewrap $($args[0]) failed with exit code $LASTEXITCODE."
    }
}

New-Item -Path $projectDirectory -ItemType Directory -Force | Out-Null
Push-Location -LiteralPath $projectDirectory
try {
    if (-not (Test-Path -LiteralPath $configFile)) {
        Invoke-Bubblewrap init "--manifest=$origin/manifest.webmanifest"
    }

    $config = Get-Content -Raw -LiteralPath $configFile | ConvertFrom-Json
    if ($config.host -ne ([uri]$origin).Authority) {
        throw "The existing Bubblewrap project targets $($config.host). Use its origin or initialize a separate project."
    }

    Invoke-Bubblewrap build
    if (-not (Test-Path -LiteralPath $apkFile -PathType Leaf)) {
        throw "Bubblewrap did not produce the signed APK at $apkFile."
    }

    Write-Output "APK: $apkFile"
    Write-Output "TWA_ANDROID_PACKAGE=$($config.packageId)"
    Write-Output "Digital Asset Links: $origin/.well-known/assetlinks.json"
} finally {
    Pop-Location
}
