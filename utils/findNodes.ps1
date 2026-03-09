$response = Invoke-WebRequest -Uri 'http://localhost:8188/object_info' -UseBasicParsing
$content = $response.Content
$matches = [regex]::Matches($content, '"(\w*[Hh]unyuan\w*|\w*LTXV\w*|\w*[Ee]mpty\w*[Vv]ideo\w*)":')
$matches | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
