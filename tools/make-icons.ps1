# Baut die App-Icons (PNG) aus icons/logo.svg: das Faultier mit Hantel vor warmem Leuchten (SlothyCoach).
# logo.svg stammt aus logoSVG() in js/components/sloth.js. Aendert sich das Faultier, dort neu erzeugen
# (im Browser auf der laufenden App:  (await import('/js/components/sloth.js')).logoSVG()  ) und speichern.
# logo-hell.svg ist das Icon fuer das helle Design (logoSVG({ light: true })): die App zeigt es in den Einstellungen.
# iOS wechselt das Symbol einer Web-App auf dem Home-Bildschirm nicht mit dem Design. Fuer den App Store liegen beide
# in 1024 px unter icons/appstore/; dort lassen sie sich als helle und dunkle Fassung hinterlegen.
# Gerendert wird mit Microsoft Edge (headless, Wegwerf-Profil im Temp-Ordner), verkleinert mit System.Drawing.
# Start:  powershell -NoProfile -ExecutionPolicy Bypass -File fitness-app/tools/make-icons.ps1
Add-Type -AssemblyName System.Drawing

$icons = (Resolve-Path (Join-Path $PSScriptRoot '..\icons')).Path
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
  Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Microsoft Edge wurde nicht gefunden.' }

$tmp = Join-Path ([IO.Path]::GetTempPath()) ('training-icons-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory $tmp | Out-Null

# SVG-Text -> PNG (512 x 512, mit $scale groesser) ueber Edge headless
function ConvertTo-Png([string]$svgText, [string]$name, [int]$scale = 1) {
  $svg = Join-Path $tmp "$name.svg"
  $png = Join-Path $tmp "$name.png"
  [IO.File]::WriteAllText($svg, $svgText)
  $edgeArgs = @('--headless=new', '--disable-gpu', '--hide-scrollbars', "--force-device-scale-factor=$scale",
    '--no-first-run', '--disable-extensions', '--disable-breakpad', '--window-size=512,512',
    "--user-data-dir=`"$tmp\profile`"", "--screenshot=`"$png`"", ([Uri]$svg).AbsoluteUri)
  $psi = [Diagnostics.ProcessStartInfo]::new($edge, ($edgeArgs -join ' '))
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.RedirectStandardError = $true # Edge-Meldungen nicht in die Konsole
  $psi.RedirectStandardOutput = $true
  $p = [Diagnostics.Process]::Start($psi)
  $p.BeginErrorReadLine(); $p.BeginOutputReadLine()
  if (-not $p.WaitForExit(60000)) { $p.Kill(); throw "Edge hat $name nicht rechtzeitig gerendert." }
  if (-not (Test-Path $png)) { throw "Edge hat $name nicht gerendert." }
  return $png
}

# PNG -> quadratisches Icon ohne Alphakanal (iOS fuellt Transparenz sonst schwarz)
function Save-Icon([string]$src, [int]$size, [string]$name) {
  $img = [System.Drawing.Image]::FromFile($src)
  $w = $img.Width
  if ($w -ne $img.Height -or $w -lt 512) { $img.Dispose(); throw "$src ist nicht quadratisch oder zu klein." }
  $bmp = [System.Drawing.Bitmap]::new($size, $size, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'HighQuality'
  $g.CompositingQuality = 'HighQuality'
  $wrap = [System.Drawing.Imaging.ImageAttributes]::new()
  $wrap.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY) # keine hellen Kanten beim Verkleinern
  $g.DrawImage($img, [System.Drawing.Rectangle]::new(0, 0, $size, $size), 0, 0, $w, $w, [System.Drawing.GraphicsUnit]::Pixel, $wrap)
  $g.Dispose(); $wrap.Dispose(); $img.Dispose()
  $bmp.Save((Join-Path $icons $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "$name ($size px)"
}

try {
  $logo = [IO.File]::ReadAllText((Join-Path $icons 'logo.svg'))
  # maskable: Inhalt auf 80 % in die sichere Zone, Hintergrund bleibt vollflaechig
  $from = 'scale(1) translate(-256 -260)'
  if (-not $logo.Contains($from)) { throw "logo.svg: '$from' nicht gefunden." }
  $full = ConvertTo-Png $logo 'logo'
  $mask = ConvertTo-Png ($logo.Replace($from, 'scale(0.8) translate(-256 -260)')) 'logo-maskable'
  Save-Icon $full 180 'icon-180.png'
  Save-Icon $full 192 'icon-192.png'
  Save-Icon $full 512 'icon-512.png'
  Save-Icon $mask 512 'icon-maskable-512.png'
  $light = [IO.File]::ReadAllText((Join-Path $icons 'logo-hell.svg'))
  $hell = ConvertTo-Png $light 'logo-hell'
  Save-Icon $hell 180 'icon-hell-180.png'
  Save-Icon $hell 192 'icon-hell-192.png'
  New-Item -ItemType Directory -Force (Join-Path $icons 'appstore') | Out-Null
  Save-Icon (ConvertTo-Png $logo 'gross-dunkel' 2) 1024 'appstore\icon-dunkel-1024.png'
  Save-Icon (ConvertTo-Png $light 'gross-hell' 2) 1024 'appstore\icon-hell-1024.png'
} finally {
  Start-Sleep -Milliseconds 500 # Edge gibt das Profil kurz nach dem Beenden frei
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
