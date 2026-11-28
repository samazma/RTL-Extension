# RTL Enforcer — Icon Generator (Fixed)
# Creates 16x16, 48x48, and 128x128 PNG icons using System.Drawing

Add-Type -AssemblyName System.Drawing

function New-RtlIcon {
    param([int]$Size, [string]$Path)

    $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
    $g   = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode      = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode  = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode    = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    $g.Clear([System.Drawing.Color]::Transparent)

    # ── Rounded-rect background with gradient ──────────────────────────
    $rect   = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
    $radius = [Math]::Max(2, [int]($Size * 0.22))
    $d      = $radius * 2

    $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
    $gp.AddArc($rect.X,            $rect.Y,              $d, $d, 180, 90)
    $gp.AddArc(($rect.Right - $d), $rect.Y,              $d, $d, 270, 90)
    $gp.AddArc(($rect.Right - $d), ($rect.Bottom - $d),  $d, $d, 0,   90)
    $gp.AddArc($rect.X,            ($rect.Bottom - $d),  $d, $d, 90,  90)
    $gp.CloseFigure()

    $c1    = [System.Drawing.Color]::FromArgb(99, 102, 241)   # indigo-500
    $c2    = [System.Drawing.Color]::FromArgb(139, 92, 246)    # violet-500
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect, $c1, $c2, [System.Drawing.Drawing2D.LinearGradientMode]::ForwardDiagonal)
    $g.FillPath($brush, $gp)

    # ── Three right-aligned text lines ─────────────────────────────────
    $pw   = [Math]::Max(1.5, ($Size * 0.07))
    $pen  = New-Object System.Drawing.Pen([System.Drawing.Color]::White, $pw)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap   = [System.Drawing.Drawing2D.LineCap]::Round

    $cx   = [float]($Size / 2)
    $padR = [float]($Size * 0.22)
    $xEnd = [float]($Size - $padR)
    $gap  = [float]($Size * 0.17)

    # Line lengths (longest to shortest, right-aligned)
    $len1 = [float]($Size * 0.52)
    $len2 = [float]($Size * 0.40)
    $len3 = [float]($Size * 0.28)

    # Line 1 (top, longest)
    $y1 = [float]($cx - $gap)
    $g.DrawLine($pen, [float]($xEnd - $len1), $y1, $xEnd, $y1)

    # Line 2 (middle)
    $y2 = $cx
    $g.DrawLine($pen, [float]($xEnd - $len2), $y2, $xEnd, $y2)

    # Line 3 (bottom, shortest)
    $y3 = [float]($cx + $gap)
    $g.DrawLine($pen, [float]($xEnd - $len3), $y3, $xEnd, $y3)

    # ── Small left-pointing arrow (RTL indicator) ──────────────────────
    $aw   = [Math]::Max(1.2, ($Size * 0.055))
    $aPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(253, 224, 71), $aw)
    $aPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $aPen.EndCap   = [System.Drawing.Drawing2D.LineCap]::Round

    $arrowTip = [float]($xEnd - $len1 - ($Size * 0.06))
    $arrowY   = $y1
    $aLen     = [float]($Size * 0.09)

    # Arrow shaft
    $g.DrawLine($aPen, [float]($arrowTip + $aLen * 1.4), $arrowY, $arrowTip, $arrowY)
    # Arrow head top
    $g.DrawLine($aPen, $arrowTip, $arrowY, [float]($arrowTip + $aLen * 0.6), [float]($arrowY - $aLen * 0.6))
    # Arrow head bottom
    $g.DrawLine($aPen, $arrowTip, $arrowY, [float]($arrowTip + $aLen * 0.6), [float]($arrowY + $aLen * 0.6))

    # ── Save ───────────────────────────────────────────────────────────
    $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)

    $aPen.Dispose(); $pen.Dispose(); $brush.Dispose(); $gp.Dispose()
    $g.Dispose(); $bmp.Dispose()
}

# Create icons directory
$iconDir = Join-Path $PSScriptRoot "icons"
if (-not (Test-Path $iconDir)) { New-Item -ItemType Directory -Path $iconDir -Force | Out-Null }

New-RtlIcon -Size 16  -Path (Join-Path $iconDir "icon16.png")
New-RtlIcon -Size 48  -Path (Join-Path $iconDir "icon48.png")
New-RtlIcon -Size 128 -Path (Join-Path $iconDir "icon128.png")

Write-Host "Icons generated: icon16.png, icon48.png, icon128.png"
