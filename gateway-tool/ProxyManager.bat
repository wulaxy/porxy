@echo off
rem ==== bat launcher: read self as UTF-8 and run embedded PowerShell ====
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText('%~f0',[Text.Encoding]::UTF8); iex ($t.Substring($t.IndexOf('#P'+'SSTART')))"
exit /b
#PSSTART
# ============================================================
# 代理网关管理器（单文件版：双击即用）
# ============================================================

$ProxyPort = 7890
$ProxyType = "http"
$CacheFile = "$env:TEMP\last_gateway.txt"
$BypassList = "<local>;localhost;127.*;192.168.*;10.*;172.16.*;172.17.*;172.18.*;172.19.*;172.20.*;172.21.*;172.22.*;172.23.*;172.24.*;172.25.*;172.26.*;172.27.*;172.28.*;172.29.*;172.30.*;172.31.*;100.64.*"

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WinINet {
    [DllImport("wininet.dll", SetLastError = true)]
    public static extern bool InternetSetOption(IntPtr hInternet, int dwOption, IntPtr lpBuffer, int dwBufferLength);
}
"@

function Sync-ProxySettings {
    [void][WinINet]::InternetSetOption([IntPtr]::Zero, 39, [IntPtr]::Zero, 0)
    [void][WinINet]::InternetSetOption([IntPtr]::Zero, 37, [IntPtr]::Zero, 0)
}

function Get-CurrentGateway {
    $route = Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue |
             Where-Object { $_.State -eq 'Alive' } |
             Sort-Object RouteMetric |
             Select-Object -First 1
    if ($route) { return $route.NextHop }
    return $null
}

function Get-SavedGateway {
    if (Test-Path $CacheFile) {
        return (Get-Content $CacheFile -ErrorAction SilentlyContinue).Trim()
    }
    return $null
}

function Get-ProxyEnable {
    return (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings').ProxyEnable
}

function Set-ProxyServer {
    param([string]$Gateway)
    $proxyStr = "$Gateway`:$ProxyPort"
    if ($ProxyType -eq 'socks') { $proxyStr = "socks=$proxyStr" }
    Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' `
                     -Name ProxyServer -Value $proxyStr -Type String
    Sync-ProxySettings
}

function Set-ProxyEnable {
    param([int]$Enable)
    Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' `
                     -Name ProxyEnable -Value $Enable -Type DWord
    if ($Enable -eq 1 -and $BypassList) {
        Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' `
                         -Name ProxyOverride -Value $BypassList -Type String
    }
    Sync-ProxySettings
}

function Detect-And-Sync {
    $current = Get-CurrentGateway
    $saved   = Get-SavedGateway
    if (-not $current) {
        Write-Host "  [ ! ] 未检测到默认网关" -ForegroundColor Yellow
        return
    }
    if ($current -ne $saved) {
        Write-Host "  [ * ] 网关变化: $saved -> $current，已同步代理地址" -ForegroundColor Cyan
        Set-ProxyServer -Gateway $current
        Set-Content -Path $CacheFile -Value $current -Force
    } else {
        Write-Host "  [ - ] 网关未变化 ($current)" -ForegroundColor DarkGray
    }
}

function Show-Status {
    $gw  = Get-CurrentGateway
    $reg = Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings'
    $state = if ($reg.ProxyEnable) { "[  ON  ]" } else { "[ OFF ]" }
    $color = if ($reg.ProxyEnable) { "Green" } else { "DarkGray" }
    Write-Host ""
    Write-Host "  ────────────────────────────────────────────" -ForegroundColor DarkGray
    Write-Host "  网关      " -NoNewline; Write-Host "$gw" -ForegroundColor White
    Write-Host "  代理地址  " -NoNewline; Write-Host "$($reg.ProxyServer)" -ForegroundColor White
    Write-Host "  代理开关  " -NoNewline; Write-Host $state -ForegroundColor $color
    Write-Host "  ────────────────────────────────────────────" -ForegroundColor DarkGray
    Write-Host ""
}

function Show-Menu {
    Write-Host ""
    Write-Host "  1" -NoNewline -ForegroundColor Cyan; Write-Host "  检测网关并同步代理"
    Write-Host "  2" -NoNewline -ForegroundColor Cyan; Write-Host "  开启代理"
    Write-Host "  3" -NoNewline -ForegroundColor Cyan; Write-Host "  关闭代理"
    Write-Host "  4" -NoNewline -ForegroundColor Cyan; Write-Host "  切换代理开关"
    Write-Host "  5" -NoNewline -ForegroundColor Cyan; Write-Host "  显示当前状态"
    Write-Host "  0" -NoNewline -ForegroundColor DarkGray; Write-Host "  退出"
    Write-Host ""
    Write-Host "  > " -NoNewline -ForegroundColor Yellow
}

try {
    Write-Host ""
    Write-Host "  ════════════════════════════════════════════" -ForegroundColor DarkCyan
    Write-Host "              代理网关管理器                   " -ForegroundColor Cyan
    Write-Host "  ════════════════════════════════════════════" -ForegroundColor DarkCyan
    Detect-And-Sync
    Show-Status

    while ($true) {
        Show-Menu
        $choice = (Read-Host).Trim()
        switch ($choice) {
            '1' { Detect-And-Sync; Show-Status }
            '2' {
                $gw = Get-CurrentGateway
                if (-not $gw) { Write-Host "  [ ! ] 未检测到网关" -ForegroundColor Red; continue }
                Set-ProxyServer -Gateway $gw
                Set-ProxyEnable -Enable 1
                Write-Host "  [ + ] 代理已开启 -> $gw`:$ProxyPort" -ForegroundColor Green
            }
            '3' { Set-ProxyEnable -Enable 0; Write-Host "  [ - ] 代理已关闭" -ForegroundColor Yellow }
            '4' {
                if (Get-ProxyEnable) {
                    Set-ProxyEnable -Enable 0
                    Write-Host "  [ - ] 代理已关闭" -ForegroundColor Yellow
                } else {
                    $gw = Get-CurrentGateway
                    if (-not $gw) { Write-Host "  [ ! ] 未检测到网关" -ForegroundColor Red; continue }
                    Set-ProxyServer -Gateway $gw
                    Set-ProxyEnable -Enable 1
                    Write-Host "  [ + ] 代理已开启 -> $gw`:$ProxyPort" -ForegroundColor Green
                }
            }
            '5' { Show-Status }
            '0' { Write-Host "  再见！" -ForegroundColor DarkGray; exit }
            default { Write-Host "  [ ! ] 无效选项" -ForegroundColor Red }
        }
    }
} catch {
    Write-Host "  [ !!! ] 发生错误: $_" -ForegroundColor Red
    Read-Host "回车退出"
}
