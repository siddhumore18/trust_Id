# Create a simple icon using PowerShell
$iconSizes = @(16, 32, 48, 128)

foreach ($size in $iconSizes) {
    $filePath = "icons/icon${size}.png"
    # Create a simple colored square with text
    Add-Type -AssemblyName System.Drawing
    $bitmap = New-Object System.Drawing.Bitmap $size, $size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.FillRectangle([System.Drawing.Brushes]::ForestGreen, 0, 0, $size, $size)
    $font = New-Object System.Drawing.Font("Arial", ($size/3), [System.Drawing.FontStyle]::Bold)
    $brush = [System.Drawing.Brushes]::White
    $format = [System.Drawing.StringFormat]::new()
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center
    $graphics.DrawString("TID", $font, $brush, ($size/2), ($size/2 + 2), $format)
    $bitmap.Save((Resolve-Path .).Path + "\$filePath")
    Write-Host "Created: $filePath"
    $graphics.Dispose()
    $bitmap.Dispose()
}

Write-Host "\nIcons created successfully! You can now try loading the extension again."
