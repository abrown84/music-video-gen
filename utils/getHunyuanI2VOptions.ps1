$response = Invoke-WebRequest -Uri 'http://localhost:8188/object_info' -UseBasicParsing
$json = $response.Content | ConvertFrom-Json
$node = $json.HunyuanImageToVideo
Write-Host "HunyuanImageToVideo guidance_type options:"
$node.input.required.guidance_type | ConvertTo-Json -Depth 3
