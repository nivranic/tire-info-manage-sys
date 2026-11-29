#requires -Version 7.0
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Executable,
    [Parameter(Mandatory)][string]$Publisher,
    [Parameter(Mandatory)][string]$PublisherDisplayName,
    [Parameter(Mandatory)][string]$OutputRoot,
    [ValidateSet('x64', 'arm64')][string]$Architecture = 'x64'
)

$ErrorActionPreference = 'Stop'
$repository = Split-Path -Parent $PSScriptRoot
$artifactRoot = (Get-Item -LiteralPath (Join-Path $repository '.artifacts')).FullName
if ([IO.File]::GetAttributes($artifactRoot).HasFlag([IO.FileAttributes]::ReparsePoint)) {
    throw '.artifacts must be a normal directory.'
}
$outputPath = [IO.Path]::GetFullPath($OutputRoot)
if ((Split-Path -Parent $outputPath) -ne $artifactRoot -or (Test-Path -LiteralPath $outputPath)) {
    throw 'Use a new direct child of .artifacts as the output directory.'
}
$inputFile = Get-Item -LiteralPath $Executable
$expectedMachine = if ($Architecture -eq 'x64') { 0x8664 } else { 0xaa64 }
$stream = $inputFile.OpenRead()
try {
    $header = [IO.BinaryReader]::new($stream)
    if ($header.ReadUInt16() -ne 0x5a4d) { throw 'The desktop executable must be a PE file.' }
    $stream.Position = 0x3c
    $stream.Position = $header.ReadUInt32()
    if ($header.ReadUInt32() -ne 0x4550 -or $header.ReadUInt16() -ne $expectedMachine) {
        throw 'The executable does not match the requested MSIX architecture.'
    }
} finally {
    $stream.Dispose()
}
$null = [Security.Cryptography.X509Certificates.X500DistinguishedName]::new($Publisher)

$sdkRoot = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits/10/bin'
$makeAppx = Get-ChildItem -LiteralPath $sdkRoot -Directory |
    Where-Object { $_.Name -as [version] } |
    Sort-Object { [version]$_.Name } -Descending |
    ForEach-Object { Join-Path $_.FullName 'x64/MakeAppx.exe' } |
    Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } |
    Select-Object -First 1
if (-not $makeAppx) { throw 'Install the Windows SDK MakeAppx tool before packaging.' }

$tauriRoot = Join-Path $repository 'apps/desktop/src-tauri'
$config = Get-Content -LiteralPath (Join-Path $tauriRoot 'tauri.conf.json') -Raw | ConvertFrom-Json
$version = [version]$config.version
$packageVersion = '{0}.{1}.{2}.0' -f $version.Major, $version.Minor, $version.Build
$identity = [Security.SecurityElement]::Escape($config.identifier)
$title = [Security.SecurityElement]::Escape($config.productName)
$subject = [Security.SecurityElement]::Escape($Publisher)
$publisherLabel = [Security.SecurityElement]::Escape($PublisherDisplayName)

$stage = Join-Path $outputPath 'package'
$assets = Join-Path $stage 'Assets'
New-Item -ItemType Directory -Path $assets | Out-Null
Copy-Item -LiteralPath $inputFile.FullName -Destination (Join-Path $stage 'TireDesktop.exe')

Add-Type -AssemblyName System.Drawing.Common
$iconSource = [Drawing.Image]::FromFile((Join-Path $tauriRoot 'icons/128x128@2x.png'))
try {
    $logoSizes = [ordered]@{ 'StoreLogo' = 50; 'Square44x44Logo' = 44; 'Square150x150Logo' = 150 }
    foreach ($logo in $logoSizes.GetEnumerator()) {
        $image = [Drawing.Bitmap]::new($iconSource, $logo.Value, $logo.Value)
        try { $image.Save((Join-Path $assets ($logo.Key + '.png')), [Drawing.Imaging.ImageFormat]::Png) }
        finally { $image.Dispose() }
    }
} finally {
    $iconSource.Dispose()
}

$manifest = @"
<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
    xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
    xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
    IgnorableNamespaces="uap rescap">
    <Identity Name="$identity" Publisher="$subject" Version="$packageVersion" ProcessorArchitecture="$Architecture" />
    <Properties>
        <DisplayName>$title</DisplayName>
        <PublisherDisplayName>$publisherLabel</PublisherDisplayName>
        <Logo>Assets\StoreLogo.png</Logo>
    </Properties>
    <Dependencies>
        <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19045.0" MaxVersionTested="10.0.26100.0" />
    </Dependencies>
    <Resources><Resource Language="zh-cn" /></Resources>
    <Applications>
        <Application Id="TireDesktop" Executable="TireDesktop.exe" EntryPoint="Windows.FullTrustApplication">
            <uap:VisualElements DisplayName="$title" Description="$title"
                Square150x150Logo="Assets\Square150x150Logo.png" Square44x44Logo="Assets\Square44x44Logo.png"
                BackgroundColor="transparent" />
        </Application>
    </Applications>
    <Capabilities><rescap:Capability Name="runFullTrust" /></Capabilities>
</Package>
"@
Set-Content -LiteralPath (Join-Path $stage 'AppxManifest.xml') -Encoding utf8NoBOM -Value $manifest
$package = Join-Path $outputPath ("tire-desktop-$Architecture.msix")
& $makeAppx pack /d $stage /p $package /h SHA256
if ($LASTEXITCODE -ne 0) { throw "MakeAppx failed with exit code $LASTEXITCODE." }
Get-Item -LiteralPath $package | Select-Object Name, Length
Get-FileHash -LiteralPath $package -Algorithm SHA256 | Select-Object Algorithm, Hash
