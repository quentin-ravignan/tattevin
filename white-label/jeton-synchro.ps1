# Enregistre le jeton de synchro Tattevin comme secret TATTEVIN_TOKEN du dépôt ravignan.
# Le jeton est collé par l'utilisateur ; il n'est ni affiché ni écrit sur le disque.
$env:GH_TOKEN = gh auth token -u quentin-ravignan
Start-Process "https://github.com/settings/personal-access-tokens/new?name=tattevin-synchro&description=Synchro+Ravignan+vers+Tattevin&target_name=quentin-ravignan&expires_in=365&contents=write"
Write-Host ""
Write-Host "1. Dans la page GitHub ouverte (compte quentin-ravignan) :" -ForegroundColor Cyan
Write-Host "   Repository access : Only select repositories -> tattevin"
Write-Host "   Verifiez Contents : Read and write, puis Generate token et copiez le jeton."
Write-Host "2. Collez le jeton ci-dessous (il reste masque), puis Entree." -ForegroundColor Cyan
gh secret set TATTEVIN_TOKEN --repo quentin-ravignan/ravignan
Remove-Item Env:GH_TOKEN
