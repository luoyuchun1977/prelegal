docker compose -f "$PSScriptRoot\..\compose.yaml" up --build --force-recreate --detach --wait
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Prelegal is running at http://localhost:8000"
