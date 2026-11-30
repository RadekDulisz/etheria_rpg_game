# AWS CDK infrastructure

Ten katalog opisuje demonstracyjne środowisko AWS dla gry RPG. Wszystkie
zasoby regionalne są tworzone w `eu-north-1`.

## Polecenia lokalne (bez tworzenia zasobów)

```powershell
npm install
npm run build
npm test
npm run synth -- --profile rpg-project
```

`synth` generuje lokalny szablon CloudFormation bez tworzenia zasobów.

## Stosy

- `RpgDataStack` — VPC, RDS PostgreSQL, ElastiCache i sekrety. Stos ma
  ochronę przed usunięciem.
- `RpgApplicationStack` — ECS Fargate, ALB, S3, CloudFront i CloudWatch.

## Ważne

- Pierwszy seed danych jest uruchamiany świadomie jako jednorazowe zadanie;
  domyślnie `RUN_DATABASE_SEED=false`.
- Wariant demo jest Single-AZ i nie używa NAT Gateway. Nie jest to wzorzec
  wysokiej dostępności dla środowiska produkcyjnego.
- Ruch HTTP do ALB jest ograniczony do zarządzanej przez AWS listy prefiksów
  `com.amazonaws.global.cloudfront.origin-facing` w `eu-north-1`.
- Przed usunięciem stosu danych trzeba wyłączyć jego ochronę przed usunięciem
  i świadomie zdecydować, czy baza danych ma zostać zachowana.

## Znane ostrzeżenie zależności

`npm audit` zgłasza średniej wagi podatność DoS w `minimatch 10.2.6`, będącym
zależnością aktualnego `aws-cdk-lib 2.277.0`. Pakiet służy wyłącznie lokalnej
syntezie infrastruktury i nie trafia do obrazu aplikacji ani zasobów runtime.
Automatyczna poprawka wymaga cofnięcia CDK do starszej wersji, dlatego ryzyko
jest czasowo zaakceptowane i powinno zostać sprawdzone ponownie przed deployem.
