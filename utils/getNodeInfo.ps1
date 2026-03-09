$response = Invoke-WebRequest -Uri 'http://localhost:8188/object_info' -UseBasicParsing
$json = $response.Content | ConvertFrom-Json
$nodes = @('LTXVImgToVideo', 'LTXVConditioning', 'ModelSamplingLTXV', 'EmptyLTXVLatentVideo', 'EmptyHunyuanLatentVideo', 'HunyuanImageToVideo')
foreach ($node in $nodes) {
    if ($json.$node) {
        Write-Host "=== $node ===" -ForegroundColor Green
        Write-Host ($json.$node | ConvertTo-Json -Depth 3)
        Write-Host ""
    }
}
